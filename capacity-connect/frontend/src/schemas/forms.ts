import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('common_invalidEmail'),
  password: z.string().min(1, 'common_required'),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  full_name: z.string().min(2, 'common_required'),
  email: z.string().email('common_invalidEmail'),
  phone: z.string().max(40).optional(),
  password: z.string().min(8, 'passwordHint').regex(/[A-Za-z]/).regex(/[0-9]/),
  confirm: z.string().min(1),
}).refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'passwordMismatch' });
export type RegisterValues = z.infer<typeof registerSchema>;

export const forgotSchema = z.object({ email: z.string().email('common_invalidEmail') });
export const resetSchema = z.object({
  token: z.string().min(1, 'common_required'),
  password: z.string().min(8, 'passwordHint').regex(/[A-Za-z]/).regex(/[0-9]/),
});
export const contactSchema = z.object({
  name: z.string().min(2, 'common_required'),
  email: z.string().email('common_invalidEmail'),
  message: z.string().min(5, 'common_required'),
});
