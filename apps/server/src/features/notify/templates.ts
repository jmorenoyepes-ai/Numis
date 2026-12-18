import type { MailMessage } from '@/lib/mailer';

/*
 * Email texts (HU-91, HU-92), in Colombian Spanish with the Terracota colors. Everything the
 * user typed (names, notes) is escaped. Amounts arrive already formatted with formatCOP.
 */

const escape = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

interface Layout {
  to: string;
  subject: string;
  title: string;
  /** Plain lines; the first one is the main message. */
  lines: string[];
  /** A big highlighted value (an amount or a code). */
  highlight?: string;
  footer?: string;
}

const FOOTER = 'Recibes este correo porque tienes activados los avisos por correo. Puedes apagarlos en Numis › Ajustes › Notificaciones.';

export function layout({ to, subject, title, lines, highlight, footer = FOOTER }: Layout): MailMessage {
  const html = `<!doctype html><html lang="es"><body style="margin:0;background:#F6EFE6;font-family:Helvetica,Arial,sans-serif;color:#2A1F1A">
<div style="max-width:480px;margin:0 auto;padding:32px 20px">
  <p style="margin:0 0 20px;font-size:22px;font-weight:700;color:#B5562F">Numis</p>
  <div style="background:#FFFDF9;border-radius:20px;padding:28px 24px">
    <h1 style="margin:0 0 12px;font-size:20px">${escape(title)}</h1>
    ${highlight ? `<p style="margin:8px 0 16px;font-size:30px;font-weight:700;letter-spacing:1px;color:#B5562F">${escape(highlight)}</p>` : ''}
    ${lines.map((l) => `<p style="margin:0 0 10px;font-size:15px;line-height:1.5">${escape(l)}</p>`).join('\n    ')}
  </div>
  <p style="margin:20px 4px 0;font-size:12px;line-height:1.5;color:#7A6A60">${escape(footer)}</p>
</div></body></html>`;
  const text = [title, highlight, ...lines, '', footer].filter((l) => l !== undefined).join('\n');
  return { to, subject, html, text };
}
