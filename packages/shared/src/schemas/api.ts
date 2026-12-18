import { z } from 'zod';
import { id } from './entities';
import { PRIVACY_POLICY_VERSION } from '../legal/privacyPolicy';

/** Error body returned by every endpoint (docs/07 › Convenciones). */
export const apiErrorCode = z.enum([
  'VALIDATION_ERROR',
  'UNAUTHORIZED',
  'INVALID_CREDENTIALS',
  'FORBIDDEN',
  'NOT_FOUND',
  'USERNAME_TAKEN',
  'EMAIL_TAKEN',
  'RATE_LIMITED',
  'CODE_INVALID',
  'CODE_EXPIRED',
  'EMAIL_UNAVAILABLE',
  'INTERNAL',
]);
export type ApiErrorCode = z.infer<typeof apiErrorCode>;

export const apiErrorSchema = z.object({
  error: z.object({
    code: apiErrorCode,
    message: z.string(),
    details: z.record(z.string(), z.unknown()).optional(),
  }),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

export const healthResponseSchema = z.object({ ok: z.literal(true), version: z.string() });
export type HealthResponse = z.infer<typeof healthResponseSchema>;

// ── Auth (RF-AUTH-01..05) ────────────────────────────────────────────────

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._]{3,20}$/, 'De 3 a 20 caracteres: letras, números, punto o guion bajo');

export const passwordSchema = z
  .string()
  .min(8, 'Mínimo 8 caracteres')
  .regex(/[A-Za-z]/, 'Debe tener al menos una letra')
  .regex(/\d/, 'Debe tener al menos un número');

export const signupRequestSchema = z.object({
  email: z.email(),
  username: usernameSchema,
  password: passwordSchema,
  displayName: z.string().trim().min(1).max(40),
  // RNF-18: the person ticked the box for the policy in force; an older version is refused.
  acceptedPolicyVersion: z.literal(PRIVACY_POLICY_VERSION, {
    error: 'Debes aceptar la política de privacidad vigente',
  }),
});
export type SignupRequest = z.infer<typeof signupRequestSchema>;

export const loginRequestSchema = z.object({
  identifier: z.string().trim().min(1),
  password: z.string().min(1),
});
export type LoginRequest = z.infer<typeof loginRequestSchema>;

export const recoverRequestSchema = z.object({ email: z.email() });

// ── Cuenta (RF-SET-03, RF-AUTH-09) ───────────────────────────────────────

/** POST /me/password: the current one is checked again before changing it. */
export const changePasswordRequestSchema = z
  .object({ currentPassword: z.string().min(1), newPassword: passwordSchema })
  .refine((v) => v.currentPassword !== v.newPassword, {
    path: ['newPassword'],
    message: 'La nueva contraseña debe ser distinta de la actual',
  });
export type ChangePasswordRequest = z.infer<typeof changePasswordRequestSchema>;

/** DELETE /me: the user types their username to confirm. */
export const deleteAccountRequestSchema = z.object({
  confirmUsername: z.string().trim().toLowerCase().min(1),
});
export type DeleteAccountRequest = z.infer<typeof deleteAccountRequestSchema>;

export const sessionSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  expires_at: z.int(),
});
export type Session = z.infer<typeof sessionSchema>;

/** Row of `profiles` (docs/05). `id` is the Supabase Auth user id. */
export const profileSchema = z.object({
  id: z.uuid(),
  username: usernameSchema,
  display_name: z.string().min(1).max(40),
  avatar_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  prefs: z.record(z.string(), z.unknown()),
  created_at: z.string(),
  updated_at: z.string(),
  server_version: z.int(),
});
export type Profile = z.infer<typeof profileSchema>;

/** Response of signup and login (docs/07 › Autenticación). */
export const authResponseSchema = z.object({ session: sessionSchema, profile: profileSchema });
export type AuthResponse = z.infer<typeof authResponseSchema>;

export const usernameAvailableResponseSchema = z.object({ available: z.boolean() });
export type UsernameAvailableResponse = z.infer<typeof usernameAvailableResponseSchema>;

// ── Sync (docs/06) ───────────────────────────────────────────────────────

/** Push/pull order respects foreign keys. */
export const SYNC_TABLES = [
  'profiles',
  'pockets',
  'categories',
  'goals',
  'recurring_rules',
  'quick_templates',
  'budgets',
  'transactions',
] as const;
export const syncTable = z.enum(SYNC_TABLES);
export type SyncTable = z.infer<typeof syncTable>;

export const MAX_PUSH_CHANGES = 200;
export const MAX_PULL_LIMIT = 500;

/** Rows are validated per table on the server; here we only check the envelope. */
export const syncChangeSchema = z.object({
  table: syncTable,
  row: z.record(z.string(), z.unknown()).and(z.object({ id })),
});
export type SyncChange = z.infer<typeof syncChangeSchema>;

export const pushRequestSchema = z.object({
  deviceId: id,
  changes: z.array(syncChangeSchema).max(MAX_PUSH_CHANGES),
});
export type PushRequest = z.infer<typeof pushRequestSchema>;

export const pushResultSchema = z.discriminatedUnion('status', [
  z.object({ id, status: z.literal('accepted'), serverVersion: z.int() }),
  z.object({ id, status: z.literal('conflict'), serverRow: z.record(z.string(), z.unknown()) }),
  z.object({ id, status: z.literal('invalid'), reason: z.string() }),
]);
export type PushResult = z.infer<typeof pushResultSchema>;

export const pushResponseSchema = z.object({ results: z.array(pushResultSchema) });

export const pullQuerySchema = z.object({
  cursor: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(MAX_PULL_LIMIT).default(MAX_PULL_LIMIT),
});

export const pullResponseSchema = z.object({
  changes: z.array(syncChangeSchema),
  nextCursor: z.int(),
  hasMore: z.boolean(),
});
export type PullResponse = z.infer<typeof pullResponseSchema>;

// ── Foto de perfil (RF-SET-02) ───────────────────────────────────────────

/** Storage path of a profile photo: "<user_id>/<uuid>.jpg", always in the owner's folder. */
export const avatarPathSchema = z
  .string()
  .regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/, 'Ruta de foto inválida');

/** `profiles.prefs.avatar`: travels with the sync so every phone knows which photo to show. */
export const avatarPrefSchema = z.object({ path: avatarPathSchema });
export type AvatarPref = z.infer<typeof avatarPrefSchema>;

/** POST /me/avatar: where to upload the new photo (signed URL, valid 2 h). */
export const avatarUploadResponseSchema = z.object({ path: avatarPathSchema, uploadUrl: z.url() });
export type AvatarUploadResponse = z.infer<typeof avatarUploadResponseSchema>;

/** GET /me/avatar?path=…: signed URL to download it (valid 1 h). */
export const avatarDownloadResponseSchema = z.object({ url: z.url() });
export type AvatarDownloadResponse = z.infer<typeof avatarDownloadResponseSchema>;

/** Reads `prefs.avatar.path` from a profile's prefs, ignoring anything malformed. */
export function avatarPathFromPrefs(prefs: unknown): string | null {
  const parsed = avatarPrefSchema.safeParse((prefs as { avatar?: unknown } | null)?.avatar);
  return parsed.success ? parsed.data.path : null;
}
