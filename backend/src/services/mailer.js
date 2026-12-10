import nodemailer from "nodemailer";

let transporter = null;
let usingFallback = false;

const buildTransport = () => {
  if (transporter) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    usingFallback = true;
    console.warn("📧 SMTP not configured — emails will only be logged to console");
    return null;
  }
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  return transporter;
};

export const sendMatchEmail = async ({ to, itemTitle, itemLocation, itemHolder }) => {
  const subject = `Possible match for your lost item: ${itemTitle}`;
  const text = `
Hello,

Good news — a found item has been reported that may match your lost "${itemTitle}".

Location: ${itemLocation || "Unknown"}
Holder / Office: ${itemHolder || "Margaret Konia's Office"}

Log in to view details and claim it:
${process.env.APP_URL || "http://localhost:5173"}

— KSG Lost & Found
  `.trim();

  const t = buildTransport();
  if (!t) {
    console.log(`📧 [FALLBACK] Would send to ${to}: ${subject}`);
    return { ok: true, fallback: true };
  }

  try {
    const info = await t.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject,
      text,
    });
    console.log(`📧 Sent match email to ${to} (${info.messageId})`);
    return { ok: true, messageId: info.messageId };
  } catch (err) {
    console.error(`📧 Failed to send to ${to}:`, err?.message || err);
    return { ok: false, error: err?.message };
  }
};

export const mailerStatus = () => ({
  configured: !usingFallback && !!transporter,
  host: process.env.SMTP_HOST || null,
  from: process.env.SMTP_FROM || process.env.SMTP_USER || null,
});