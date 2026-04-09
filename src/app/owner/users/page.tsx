import type { Metadata } from "next";
import { UsersTableClient } from "./UsersTableClient";

export const metadata: Metadata = { title: "Kullanıcı Yönetimi" };

export default function UsersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-base-content">Kullanıcı Yönetimi</h2>
        <p className="text-sm text-base-content/60 mt-1">
          Personel hesaplarını yönetin
        </p>
      </div>
      <UsersTableClient />
    </div>
  );
}
