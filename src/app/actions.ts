"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { after } from "next/server";
import { db } from "@/lib/db";
import { sendInquiryMail } from "@/lib/mail";
import { allow } from "@/lib/rate-limit";
import { SERVICES, type Lang } from "@/lib/types";

type Values = { name: string; email: string; phone: string; service: string; message: string };
type State = { ok: true } | { ok: false; error: "invalid" | "rate"; values: Values } | null;

export async function submitInquiry(_prev: State, form: FormData): Promise<State> {
  const get = (k: string, max: number) => String(form.get(k) ?? "").trim().slice(0, max);
  if (get("website", 100)) return { ok: true }; // honeypot: let bots think it worked

  const values: Values = {
    name: get("name", 120), email: get("email", 200), phone: get("phone", 40), service: get("service", 40), message: get("message", 3000),
  };
  const service = SERVICES.find((s) => s === values.service);
  if (!values.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email) || !service)
    return { ok: false, error: "invalid", values };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!allow(`inq:${ip}`, 5, 10 * 60_000) || !allow("inq:all", 200, 60 * 60_000)) return { ok: false, error: "rate", values };

  const lang: Lang = get("lang", 2) === "ar" ? "ar" : "en";
  db()
    .prepare("INSERT INTO inquiries (lang, name, email, phone, service, message, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(lang, values.name, values.email, values.phone, values.service, values.message, new Date().toISOString());
  // Sent once the visitor has their reply; the inquiry is already saved, so a mail failure loses nothing.
  after(() => sendInquiryMail({ ...values, lang, service }).catch((e) => console.error("Inquiry email failed:", e)));
  revalidatePath("/admin");
  return { ok: true };
}
