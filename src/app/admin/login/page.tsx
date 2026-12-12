import Image from "next/image";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { currentAdmin } from "@/lib/auth";
import { getDashLang } from "@/lib/dash-lang";
import { getSettings } from "@/lib/db";

export default async function LoginPage() {
  if (await currentAdmin()) redirect("/admin");
  return (
    <main className="flex min-h-dvh items-center justify-center bg-navy p-4">
      <div className="card flex w-full max-w-md flex-col gap-6 p-8">
        <Image src={(await getSettings()).logo} alt="London Palms" width={180} height={92} className="h-20 w-auto self-center rounded-base bg-navy object-contain p-2" />
        <LoginForm lang={await getDashLang()} />
      </div>
    </main>
  );
}
