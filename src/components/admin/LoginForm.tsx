"use client";

import { useActionState } from "react";
import { login } from "@/app/admin/actions";
import type { Lang } from "@/lib/types";
import { errors } from "./strings";

export function LoginForm({ lang }: { lang: Lang }) {
  const [error, action, pending] = useActionState(login, null);
  const ar = lang === "ar";
  return (
    <form action={action} className="flex flex-col gap-4">
      <h1 className="text-center font-display text-headline-md">{ar ? "لوحة تحكم لندن بالمز" : "London Palms CMS"}</h1>
      <label className="flex flex-col gap-1">
        <span className="label">{ar ? "البريد الإلكتروني" : "Email Address"}</span>
        <input name="email" type="email" required autoComplete="username" dir="ltr" className="field" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="label">{ar ? "كلمة المرور" : "Password"}</span>
        <input name="password" type="password" required autoComplete="current-password" dir="ltr" className="field" />
      </label>
      {error && <p role="alert" className="text-body-sm text-error">{errors[lang][error]}</p>}
      <button disabled={pending} className="btn btn-dark">{ar ? "تسجيل الدخول" : "Sign In"}</button>
    </form>
  );
}
