/**
 * GET /app — where the "Descargar app" QR points (HU-93). Sends you to the current Android APK,
 * set in Vercel as APP_DOWNLOAD_URL (https only), so changing it needs no new deploy.
 * Without it, to /descargar ("llega pronto").
 */
export function GET(request: Request): Response {
  const raw = process.env.APP_DOWNLOAD_URL?.trim() ?? '';
  let target = new URL('/descargar', request.url).toString();
  try {
    if (raw && new URL(raw).protocol === 'https:') target = raw;
  } catch {
    // Not a valid link: show "llega pronto".
  }
  return Response.redirect(target, 307);
}
