import { avatarDownloadUrl, avatarUploadUrl, removeAllAvatars } from '@/features/profile/avatar';
import { supabaseAvatarBackend } from '@/features/profile/supabase-backend';
import { requireUser } from '@/lib/auth';
import { withErrors } from '@/lib/http';

/** POST /api/v1/me/avatar (RF-SET-02): signed URL to upload a new profile photo. */
export const POST = withErrors(async (request: Request) => {
  const user = await requireUser(request);
  return Response.json(await avatarUploadUrl(user.id, supabaseAvatarBackend));
});

/** GET /api/v1/me/avatar?path=… (RF-SET-02): signed URL to download the profile photo. */
export const GET = withErrors(async (request: Request) => {
  const user = await requireUser(request);
  const path = new URL(request.url).searchParams.get('path');
  return Response.json(await avatarDownloadUrl(user.id, path, supabaseAvatarBackend));
});

/** DELETE /api/v1/me/avatar (RF-SET-02): the user removed their photo; nothing is kept. */
export const DELETE = withErrors(async (request: Request) => {
  const user = await requireUser(request);
  await removeAllAvatars(user.id, supabaseAvatarBackend);
  return new Response(null, { status: 204 });
});
