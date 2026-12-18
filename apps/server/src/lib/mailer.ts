import nodemailer from 'nodemailer';

/*
 * Email (HU-91, HU-92). Any SMTP server works; the team uses a Gmail account of Numis with an
 * app password (docs/04 › Correo). Without SMTP_* variables nothing is sent: the app keeps
 * working and the server only logs that an email was skipped.
 */

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface Mailer {
  /** False when the SMTP variables are missing. */
  readonly configured: boolean;
  send(message: MailMessage): Promise<void>;
}

export function mailerFromEnv(env: Record<string, string | undefined> = process.env): Mailer {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM } = env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return {
      configured: false,
      async send(message) {
        console.info(`[correo] sin SMTP configurado; no se envió "${message.subject}"`);
      },
    };
  }
  const port = Number(SMTP_PORT ?? 465);
  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  return {
    configured: true,
    async send(message) {
      await transport.sendMail({ from: MAIL_FROM ?? `Numis <${SMTP_USER}>`, ...message });
    },
  };
}

let shared: Mailer | undefined;
export const mailer = (): Mailer => (shared ??= mailerFromEnv());
