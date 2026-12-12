import "server-only";
import nodemailer from "nodemailer";
import { getSettings } from "./db";
import { SERVICE_LABELS, type Lang, type ServiceKey } from "./types";

type Message = { lang: Lang; name: string; email: string; phone: string; service: ServiceKey; message: string };

/** Emails a website inquiry to the contact address in the dashboard settings. Does nothing until SMTP is set up. */
export async function sendInquiryMail(q: Message) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASSWORD) {
    console.warn("Inquiry saved but not emailed: SMTP_HOST, SMTP_USER and SMTP_PASSWORD are not all set.");
    return;
  }
  const port = Number(SMTP_PORT) || 465;
  const transport = nodemailer.createTransport({
    host: SMTP_HOST, port, secure: port === 465, requireTLS: port !== 465, auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
    connectionTimeout: 15_000, greetingTimeout: 15_000, socketTimeout: 30_000,
  });
  const name = q.name.replace(/\s+/g, " ");
  await transport.sendMail({
    from: { name: "London Palms Website", address: SMTP_USER },
    to: (await getSettings()).email,
    replyTo: { name, address: q.email },
    subject: `New website inquiry: ${name}`,
    text: [
      `Name: ${name}`,
      `Email: ${q.email}`,
      `Phone: ${q.phone || "-"}`,
      `Service: ${SERVICE_LABELS[q.service].en}`,
      `Website language: ${q.lang === "ar" ? "Arabic" : "English"}`,
      "",
      q.message || "(no message)",
      "",
      "--",
      "Reply to this email to answer the client directly.",
    ].join("\n"),
  });
}
