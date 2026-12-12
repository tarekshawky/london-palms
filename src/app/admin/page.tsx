import { redirect } from "next/navigation";
import { Dashboard } from "@/components/admin/Dashboard";
import { currentAdmin } from "@/lib/auth";
import { getDashLang } from "@/lib/dash-lang";
import { getSettings, listAdmins, listInquiries, listMedia, listPages } from "@/lib/db";

export default async function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { tab, page, edit, block } = await searchParams;
  const me = await currentAdmin();
  if (!me) redirect("/admin/login");
  return (
    <Dashboard
      me={me}
      initialLang={await getDashLang()}
      initialTab={typeof tab === "string" ? tab : undefined}
      initialPage={typeof page === "string" ? page : undefined}
      initialBlock={typeof block === "string" ? block : undefined}
      initialEdit={edit === "ar" || edit === "en" ? edit : undefined}
      pages={listPages()}
      settings={getSettings()}
      media={listMedia()}
      inquiries={me.perms.includes("inquiries") ? listInquiries() : []}
      admins={me.perms.includes("admins") ? listAdmins() : []}
    />
  );
}
