import { z } from 'zod';
import { ROLE_LABELS } from '../../auth/roles';

/** ADMIN is missing on purpose: the API does not allow assigning it. */
export const ASSIGNABLE_ROLES = ['AUDITOR', 'TECHNICIAN'] as const;
export const ROLE_OPTIONS = ASSIGNABLE_ROLES.map((value) => ({ value, label: ROLE_LABELS[value] }));

/**
 * The simple part of the API's password rules. The API also refuses common passwords, only
 * digits, and passwords similar to the username.
 */
const password = z
  .string()
  .min(12, 'Use at least 12 characters.')
  .max(128, 'Use at most 128 characters.');

const role = z.enum(ASSIGNABLE_ROLES, { error: 'Choose a role.' });

export const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, 'Enter a username.')
    .max(150, 'Use at most 150 characters.')
    .regex(/^[A-Za-z0-9_.@+-]*$/, 'Use letters, digits and @ . + - _ only.'),
  password,
  role,
});
export const passwordSchema = z.object({ password });
export const roleSchema = z.object({ role });
