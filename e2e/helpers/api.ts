import { request, type APIRequestContext, type APIResponse } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { LoadRequest, LoginResponse, Location, Pallet, Role, User } from '../../src/api/types';
import { API_URL, UI_URL, type Credentials } from '../env';

export const TOKEN_KEY = 'wms.token';

/** Where global-setup saves the signed-in browser state of a role. */
export const authFile = (role: Role) => `playwright/.auth/${role.toLowerCase()}.json`;

/** The browser state of a signed-in user: the token in the UI's localStorage. */
export function storageState(token: string) {
  const localStorage = [{ name: TOKEN_KEY, value: token }];
  return { cookies: [], origins: [{ origin: new URL(UI_URL).origin, localStorage }] };
}

export function savedToken(role: Role): string {
  const state = JSON.parse(readFileSync(authFile(role), 'utf8')) as ReturnType<typeof storageState>;
  return state.origins[0]!.localStorage[0]!.value;
}

let counter = 0;

/** A pallet nobody else has. Barcodes cannot contain the hyphens of the pallet number. */
export function newPallet(location_code: string): LoadRequest {
  counter += 1;
  const pallet_number = `E2E-${Date.now()}-${counter}`;
  return {
    pallet_number,
    barcode: pallet_number.replaceAll('-', ''),
    product_name: 'E2E test product',
    quantity: 25,
    location_code,
  };
}

/** Direct access to the API, with the token of one role or without any. */
export class Api {
  private constructor(private readonly context: APIRequestContext) {}

  static async create(token?: string) {
    const extraHTTPHeaders = token ? { Authorization: `Token ${token}` } : undefined;
    return new Api(await request.newContext({ extraHTTPHeaders }));
  }

  static as(role: Role) {
    return Api.create(savedToken(role));
  }

  dispose() {
    return this.context.dispose();
  }

  // --- Plain requests: the caller checks the status ------------------------------

  get(path: string) {
    return this.context.get(API_URL + path);
  }

  post(path: string, data: object = {}) {
    return this.context.post(API_URL + path, { data });
  }

  patch(path: string, data: object) {
    return this.context.patch(API_URL + path, { data });
  }

  login(credentials: Credentials) {
    return this.post('/api/auth/login/', credentials);
  }

  load(pallet: LoadRequest) {
    return this.post('/api/operations/load/', pallet);
  }

  unload(pallet: { location_code: string; pallet_number: string }) {
    return this.post('/api/operations/unload/', pallet);
  }

  // --- Requests that must succeed -------------------------------------------------

  async read<T>(path: string): Promise<T> {
    return json<T>(await this.get(path));
  }

  locations() {
    return this.read<Location[]>('/api/locations/');
  }

  async location(code: string) {
    return this.read<Location>(`/api/locations/${code}/`);
  }

  stored(search = '') {
    return this.read<Pallet[]>(
      `/api/pallets/?status=STORED&search=${encodeURIComponent(search)}`,
    );
  }

  async token(credentials: Credentials) {
    return (await json<LoginResponse>(await this.login(credentials))).token;
  }

  users() {
    return this.read<User[]>('/api/users/');
  }

  /**
   * A free storage location. In a full warehouse, the oldest pallet left over from an earlier
   * test run makes room. Other pallets, such as DEMO-0001, are never touched.
   */
  async freeCode(): Promise<string> {
    const isFree = (location: Location) => location.kind === 'STORAGE' && !location.pallet;
    const free = (await this.locations()).find(isFree);
    if (free) return free.code;

    // The API lists the newest first.
    const oldest = (await this.stored('E2E-')).filter(isTestPallet).at(-1);
    if (!oldest?.location) throw new Error('The warehouse is full, and no pallet is from a test.');
    await json(
      await this.unload({ location_code: oldest.location, pallet_number: oldest.pallet_number }),
    );
    return oldest.location;
  }

  /** Load a new pallet and return it as the API stored it. */
  async loadNew(code?: string): Promise<Pallet> {
    return json<Pallet>(await this.load(newPallet(code ?? (await this.freeCode()))));
  }
}

export const isTestPallet = (pallet: Pallet) => pallet.pallet_number.startsWith('E2E-');

/** The body of a successful answer. Anything else fails with what the API said. */
export async function json<T>(response: APIResponse): Promise<T> {
  if (!response.ok()) {
    throw new Error(`${response.status()} from ${response.url()}: ${await response.text()}`);
  }
  return (await response.json()) as T;
}

/** The code of an error answer, such as LOCATION_OCCUPIED. */
export async function errorCode(response: APIResponse): Promise<string> {
  const body = (await response.json()) as { error: { code: string } };
  return body.error.code;
}
