"use client";

import { useActionState } from "react";
import { submitInquiry } from "@/app/actions";
import { SERVICES, SERVICE_LABELS, type Lang } from "@/lib/types";

const copy = {
  en: {
    name: "Full Name", email: "Email Address", phone: "Phone / WhatsApp", service: "Service", notes: "Property Details",
    notesHint: "e.g., W1K apartment, monthly inspection & maintenance oversight", send: "Send Consultation Request", sending: "Sending…",
    done: "Thank you. Our London team will reply shortly.", invalid: "Please check your name and email address, then send again.",
    rate: "You have sent several requests. Please call us, or try again in a few minutes.",
  },
  ar: {
    name: "الاسم الكامل", email: "البريد الإلكتروني", phone: "الهاتف / واتساب", service: "الخدمة", notes: "تفاصيل العقار",
    notesHint: "مثال: شقة في W1K، زيارات تفقدية شهرية ومتابعة الصيانة", send: "إرسال طلب الاستشارة", sending: "جارٍ الإرسال…",
    done: "شكراً لكم. سيرد عليكم فريقنا في لندن قريباً.", invalid: "يرجى التأكد من الاسم والبريد الإلكتروني ثم إعادة الإرسال.",
    rate: "لقد أرسلتم عدة طلبات. يرجى الاتصال بنا أو المحاولة بعد بضع دقائق.",
  },
};

export function ContactForm({ lang, submitLabel }: { lang: Lang; submitLabel: string }) {
  const [state, action, pending] = useActionState(submitInquiry, null);
  const t = copy[lang];
  if (state?.ok) return <p role="status" className="rise rounded-base bg-gold-soft p-4 text-title-md text-on-gold-soft">{t.done}</p>;

  // React resets the form after an action; a failed send gives the values back.
  const v = state && !state.ok ? state.values : undefined;
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="lang" value={lang} />
      <div className="hidden" aria-hidden="true">
        <label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <label className="flex flex-col gap-1">
        <span className="label">{t.name}</span>
        <input name="name" required maxLength={120} autoComplete="name" defaultValue={v?.name} className="field" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="label">{t.email}</span>
        <input name="email" type="email" required maxLength={200} autoComplete="email" dir="ltr" defaultValue={v?.email} placeholder="name@domain.com" className="field rtl:text-end" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="label">{t.phone}</span>
        <input name="phone" type="tel" maxLength={40} autoComplete="tel" dir="ltr" defaultValue={v?.phone} placeholder="+44 7700 900077" className="field rtl:text-end" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="label">{t.service}</span>
        <select key={v?.service} name="service" defaultValue={v?.service} className="field">
          {SERVICES.map((s) => <option key={s} value={s}>{SERVICE_LABELS[s][lang]}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1 sm:col-span-2">
        <span className="label">{t.notes}</span>
        <textarea name="message" rows={4} maxLength={3000} defaultValue={v?.message} placeholder={t.notesHint} className="field" />
      </label>
      <div className="flex flex-wrap items-center gap-4 pt-2 sm:col-span-2">
        <button disabled={pending} className="btn btn-dark">{pending ? t.sending : submitLabel || t.send}</button>
        {state && !state.ok && <p role="alert" className="text-body-sm text-error">{state.error === "rate" ? t.rate : t.invalid}</p>}
      </div>
    </form>
  );
}
