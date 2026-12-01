import { test as base } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import type { Role, User } from '../../src/api/types';
import type { Credentials } from '../env';
import { Api, json } from './api';

export interface TempUser extends Credentials {
  id: number;
}

interface Fixtures {
  /** Each role's access to the API. */
  admin: Api;
  auditor: Api;
  technician: Api;
  /** Access to the API without a token. */
  anonymous: Api;
  /** Creates a user for this test only. Afterwards it is deactivated (users are never deleted). */
  createUser: (role: 'AUDITOR' | 'TECHNICIAN') => Promise<TempUser>;
  /** Unloads every pallet that was loaded during the test, in whatever way, pass or fail. */
  cleanUpPallets: void;
}

const apiFixture =
  (role: Role) =>
  async ({}, provide: (api: Api) => Promise<void>) => {
    const api = await Api.as(role);
    await provide(api);
    await api.dispose();
  };

export const test = base.extend<Fixtures>({
  admin: apiFixture('ADMIN'),
  auditor: apiFixture('AUDITOR'),
  technician: apiFixture('TECHNICIAN'),

  anonymous: async ({}, provide) => {
    const api = await Api.create();
    await provide(api);
    await api.dispose();
  },

  createUser: async ({ admin }, provide) => {
    const created: number[] = [];
    await provide(async (role) => {
      const credentials = {
        username: `e2e_${role.toLowerCase()}_${Date.now()}_${created.length}`,
        password: newPassword(),
      };
      const user = await json<User>(await admin.post('/api/users/', { ...credentials, role }));
      created.push(user.id);
      return { ...credentials, id: user.id };
    });
    for (const id of created) await json(await admin.patch(`/api/users/${id}/`, { is_active: false }));
  },

  // "auto" runs it for every test, without having to ask for it.
  cleanUpPallets: [
    async ({ technician }, provide) => {
      const before = new Set((await technician.stored('E2E-')).map((pallet) => pallet.id));
      await provide();
      for (const pallet of await technician.stored('E2E-')) {
        if (before.has(pallet.id) || !pallet.location) continue;
        const { location: location_code, pallet_number } = pallet;
        await json(await technician.unload({ location_code, pallet_number }));
      }
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';

/** A random password, so none is written in the code. */
export const newPassword = () => randomBytes(15).toString('base64url');
