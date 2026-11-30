import { z } from 'zod';
import type { LoadRequest } from '../../api/types';

export const MAX_QUANTITY = 100000;
const QUANTITY_MESSAGE = `Enter a whole number from 1 to ${MAX_QUANTITY}.`;

/**
 * The same rules as LoadSerializer in the API, so most mistakes are shown without a request.
 * The API checks everything again, and also what only it can know (duplicates, free cells).
 */
export const loadSchema = z.object({
  // Checked before it is upper-cased: "ß" would become "SS" and look valid.
  pallet_number: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9-]{3,32}$/, 'Use 3 to 32 letters, digits or hyphens.')
    .toUpperCase(),
  barcode: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9]{4,64}$/, 'Use 4 to 64 letters or digits.')
    .toUpperCase(),
  product_name: z
    .string()
    .trim()
    .min(1, 'Enter the product name.')
    .max(120, 'Use at most 120 characters.'),
  quantity: z
    .string()
    .trim()
    .regex(/^\d+$/, QUANTITY_MESSAGE)
    .transform(Number)
    .pipe(z.number().min(1, QUANTITY_MESSAGE).max(MAX_QUANTITY, QUANTITY_MESSAGE)),
  location_code: z.string().min(1, 'Choose a destination.'),
}) satisfies z.ZodType<LoadRequest, Record<keyof LoadRequest, string>>;

/** What is typed into the form: every input holds text. */
export type LoadForm = z.input<typeof loadSchema>;
