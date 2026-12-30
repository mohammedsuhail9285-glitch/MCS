import nodemailer, { Transporter } from "nodemailer";
import { emailEnabled, env } from "../../config/env";
import { logger } from "../../logger";

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!emailEnabled) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.EMAIL_HOST,
      port: env.EMAIL_PORT,
      secure: env.EMAIL_SECURE,
      auth: { user: env.EMAIL_USER, pass: env.EMAIL_PASSWORD },
    });
  }
  return transporter;
}

export interface MailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendMail(options: MailOptions): Promise<boolean> {
  const client = getTransporter();
  if (!client) {
    logger.info(
      { to: options.to, subject: options.subject },
      "EMAIL (not configured — content logged instead of sent)",
    );
    logger.debug({ html: options.html }, "email body");
    return false;
  }
  try {
    await client.sendMail({
      from: env.EMAIL_FROM,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text ?? options.html.replace(/<[^>]+>/g, " "),
    });
    return true;
  } catch (err) {
    logger.error({ err, to: options.to }, "Failed to send email");
    return false;
  }
}

function layout(title: string, body: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f6f4ee;font-family:Arial,sans-serif;color:#0b0f0e">
  <div style="max-width:560px;margin:0 auto;padding:32px 20px">
    <div style="font-weight:800;font-size:20px;letter-spacing:2px;margin-bottom:24px">MAHARAJA CYCLE STORES<span style="color:#d61f33">.</span></div>
    <div style="background:#ffffff;border-radius:16px;padding:28px">
      <h1 style="font-size:22px;margin:0 0 16px">${title}</h1>
      ${body}
    </div>
    <p style="font-size:12px;color:#6e7f79;margin-top:20px">Maharaja Cycle Stores · Pollachi · This is a transactional email. Please do not reply.</p>
  </div></body></html>`;
}

export const emailTemplates = {
  welcome: (name: string) =>
    layout(
      `Welcome to Maharaja Cycle Stores, ${name}!`,
      `<p>Your account is ready. Explore mountain, road, hybrid, city, kids' and electric bicycles built for every kind of ride.</p>
       <p style="margin-top:20px"><a href="${env.FRONTEND_URL}/products" style="background:#0b0f0e;color:#ffffff;padding:12px 20px;border-radius:999px;text-decoration:none">Shop bicycles</a></p>`,
    ),
  resetPassword: (name: string, url: string) =>
    layout(
      "Reset your password",
      `<p>Hi ${name}, we received a request to reset your password. This link expires in one hour.</p>
       <p style="margin-top:20px"><a href="${url}" style="background:#0b0f0e;color:#ffffff;padding:12px 20px;border-radius:999px;text-decoration:none">Reset password</a></p>
       <p style="font-size:13px;color:#6e7f79">If you did not request this, you can safely ignore this email.</p>`,
    ),
  orderConfirmation: (name: string, orderNumber: string, total: string) =>
    layout(
      "Your order is confirmed",
      `<p>Hi ${name}, thanks for your order.</p>
       <p>Order <strong>${orderNumber}</strong> · Total <strong>${total}</strong></p>
       <p style="margin-top:20px"><a href="${env.FRONTEND_URL}/account/orders" style="background:#0b0f0e;color:#ffffff;padding:12px 20px;border-radius:999px;text-decoration:none">View order</a></p>`,
    ),
  orderShipped: (name: string, orderNumber: string, tracking?: string | null) =>
    layout(
      "Your order is on its way",
      `<p>Hi ${name}, order <strong>${orderNumber}</strong> has shipped.</p>
       ${tracking ? `<p>Tracking number: <strong>${tracking}</strong></p>` : ""}`,
    ),
};
