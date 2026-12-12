import { z } from 'zod';

/** bcrypt only uses the first 72 bytes of a password, so longer ones are refused. */
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 72;

/** Emails are compared and stored trimmed and in lower case, so case never creates a second account. */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Email must be a valid email address'));

/** Rules for choosing a new password (registration and the admin seed). */
export const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN, `Password must be at least ${PASSWORD_MIN} characters`)
  .max(PASSWORD_MAX, `Password must be at most ${PASSWORD_MAX} characters`);

export const nameSchema = z.string().trim().min(1, 'Name is required').max(100, 'Name is too long');

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: newPasswordSchema,
});

export type RegisterBody = z.infer<typeof registerSchema>;

/** Login only checks presence: password rules are for creating passwords, not checking them. */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

export type LoginBody = z.infer<typeof loginSchema>;
