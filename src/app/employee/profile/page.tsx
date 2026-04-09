import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { notFound } from "next/navigation";
import { ProfileClient } from "./ProfileClient";

export const metadata: Metadata = { title: "Profilim" };

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) notFound();
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-base-content">Profilim</h2>
        <p className="text-sm text-base-content/60 mt-1">Hesap bilgilerinizi görüntüleyin ve şifrenizi değiştirin</p>
      </div>
      <ProfileClient user={user} />
    </div>
  );
}
