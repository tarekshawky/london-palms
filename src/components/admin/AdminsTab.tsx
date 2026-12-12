"use client";

import { Fragment, useState } from "react";
import { addAdmin, changePassword, deleteAdmin, resetAdminPassword, setAdminActive, updateAdmin } from "@/app/admin/actions";
import { Icon } from "@/components/Icon";
import { PERMS, ROLES, ROLE_PERMS, type Admin, type Perm, type Role } from "@/lib/types";
import { Field, SectionHead, useDash } from "./shared";
import { permNames, roleNames } from "./strings";

export function AdminsTab({ me, admins }: { me: Admin; admins: Admin[] }) {
  const { t, lang, can, run, busy } = useDash();
  const [adding, setAdding] = useState(false);
  const [role, setRole] = useState<Role>("Content Editor");
  const [perms, setPerms] = useState<Perm[]>(ROLE_PERMS["Content Editor"]);
  const [editing, setEditing] = useState<number | null>(null);
  const [secret, setSecret] = useState<{ email: string; password: string } | null>(null);

  if (!can("admins")) return <MyPassword />;

  return (
    <>
      <SectionHead title={t.adminsTitle} sub={t.adminsSub}>
        <button type="button" onClick={() => setAdding(!adding)} aria-expanded={adding} className="btn btn-gold"><Icon name="person_add" className="text-[16px]" />{t.addAdmin}</button>
      </SectionHead>

      {secret && (
        <div role="status" className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-base border border-gold bg-gold-soft p-4 text-on-gold-soft">
          <p className="w-full text-label-lg">{t.pwOnce}</p>
          <code dir="ltr" className="font-mono">{secret.email}</code>
          <code dir="ltr" className="font-mono font-bold select-all">{secret.password}</code>
          <button type="button" className="ms-auto" onClick={() => setSecret(null)} aria-label={t.close}><Icon name="close" /></button>
        </div>
      )}

      {adding && (
        <form className="card rise grid gap-4 border-gold p-4 md:grid-cols-3 md:p-8"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const res = await run(() => addAdmin({ name: String(f.get("name")), email: String(f.get("email")), role, perms }));
            if (res) { setSecret(res); setAdding(false); }
          }}>
          <Field label={t.name}><input name="name" required className="field" /></Field>
          <Field label={t.email}><input name="email" type="email" required dir="ltr" className="field" /></Field>
          <Field label={t.role}>
            <select className="field" value={role} onChange={(e) => { const r = e.target.value as Role; setRole(r); setPerms(ROLE_PERMS[r]); }}>
              {ROLES.map((r) => <option key={r} value={r}>{roleNames[lang][r]}</option>)}
            </select>
          </Field>
          <PermsPicker perms={perms} onChange={setPerms} />
          <div className="flex justify-end md:col-span-3"><button disabled={busy} className="btn btn-dark">{t.createAdmin}</button></div>
        </form>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full min-w-3xl text-start">
          <thead>
            <tr className="border-b border-line bg-surface-low">
              {[t.admin, t.role, t.perms, t.status, t.actions].map((h) => <th key={h} className="p-4 text-start text-label-sm uppercase tracking-wider text-muted">{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {admins.map((a) => (
              <Fragment key={a.id}>
              <tr>
                <td className="p-4">
                  <span className="block text-title-md">{a.name} {a.id === me.id && <span className="text-label-sm text-muted">({t.you})</span>}</span>
                  <bdi dir="ltr" className="font-mono text-mono-sm text-muted">{a.email}</bdi>
                </td>
                <td className="p-4 text-body-sm">{roleNames[lang][a.role]}</td>
                <td className="p-4">
                  <div className="flex flex-wrap gap-1">{a.perms.map((p) => <span key={p} className="rounded-base bg-surface-high px-2 py-0.5 text-label-sm">{permNames[lang][p]}</span>)}</div>
                </td>
                <td className="p-4"><span className={`rounded-full px-2.5 py-1 text-label-sm ${a.active ? "bg-gold-soft text-on-gold-soft" : "bg-surface-high text-muted"}`}>{a.active ? t.active : t.suspended}</span></td>
                <td className="p-4">
                  {a.id !== me.id && (
                    <div className="flex flex-col items-start gap-1 text-label-sm">
                      <button type="button" disabled={busy} aria-expanded={editing === a.id} className="font-bold text-gold-text hover:underline" onClick={() => setEditing(editing === a.id ? null : a.id)}>{t.edit}</button>
                      <button type="button" disabled={busy} className="hover:underline" onClick={() => run(() => setAdminActive(a.id, !a.active), t.done)}>{a.active ? t.suspend : t.activate}</button>
                      <button type="button" disabled={busy} className="text-start hover:underline" onClick={async () => { const r = await run(() => resetAdminPassword(a.id)); if (r) setSecret(r); }}>{t.resetPw}</button>
                      <button type="button" disabled={busy} className="text-error hover:underline" onClick={() => { if (confirm(`${a.name}\n${t.confirmDelete}`)) run(() => deleteAdmin(a.id), t.done); }}>{t.remove}</button>
                    </div>
                  )}
                </td>
              </tr>
              {editing === a.id && (
                <tr><td colSpan={5} className="bg-surface-low p-4"><EditAdmin admin={a} onDone={() => setEditing(null)} /></td></tr>
              )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <MyPassword />
    </>
  );
}

function PermsPicker({ perms, onChange }: { perms: Perm[]; onChange: (p: Perm[]) => void }) {
  const { t, lang } = useDash();
  return (
    <fieldset className="flex flex-wrap gap-x-6 gap-y-2 md:col-span-3">
      <legend className="label mb-2">{t.perms}</legend>
      {PERMS.map((p) => (
        <label key={p} className="flex items-center gap-2 text-body-sm">
          <input type="checkbox" className="size-4 accent-navy" checked={perms.includes(p)}
            onChange={(e) => onChange(e.target.checked ? [...perms, p] : perms.filter((x) => x !== p))} />
          {permNames[lang][p]}
        </label>
      ))}
    </fieldset>
  );
}

function EditAdmin({ admin, onDone }: { admin: Admin; onDone: () => void }) {
  const { t, lang, run, busy } = useDash();
  const [name, setName] = useState(admin.name);
  const [role, setRole] = useState<Role>(admin.role);
  const [perms, setPerms] = useState<Perm[]>(admin.perms);
  return (
    <form className="rise grid gap-4 md:grid-cols-3" aria-label={`${t.edit}: ${admin.name}`}
      onSubmit={async (e) => { e.preventDefault(); if (await run(() => updateAdmin(admin.id, { name, role, perms }), t.adminSaved)) onDone(); }}>
      <Field label={t.name}><input required className="field" value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <Field label={t.role}>
        <select className="field" value={role} onChange={(e) => { const r = e.target.value as Role; setRole(r); setPerms(ROLE_PERMS[r]); }}>
          {ROLES.map((r) => <option key={r} value={r}>{roleNames[lang][r]}</option>)}
        </select>
      </Field>
      <div />
      <PermsPicker perms={perms} onChange={setPerms} />
      <div className="flex justify-end gap-2 md:col-span-3">
        <button type="button" onClick={onDone} className="btn btn-line">{t.cancel}</button>
        <button disabled={busy} className="btn btn-dark"><Icon name="save" className="text-[16px]" />{t.saveAdmin}</button>
      </div>
    </form>
  );
}

function MyPassword() {
  const { t, run, busy } = useDash();
  return (
    <form className="card grid max-w-3xl gap-4 p-4 sm:grid-cols-2 md:p-8"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        if (await run(() => changePassword(String(f.get("current")), String(f.get("next"))), t.pwSaved)) form.reset();
      }}>
      <h3 className="text-title-lg sm:col-span-2">{t.myPw}</h3>
      <Field label={t.currentPw}><input name="current" type="password" required autoComplete="current-password" dir="ltr" className="field" /></Field>
      <Field label={t.newPw}><input name="next" type="password" required minLength={10} autoComplete="new-password" dir="ltr" className="field" /></Field>
      <div className="flex justify-end sm:col-span-2"><button disabled={busy} className="btn btn-dark"><Icon name="lock_reset" className="text-[16px]" />{t.myPw}</button></div>
    </form>
  );
}
