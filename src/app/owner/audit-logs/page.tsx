import type { Metadata } from "next";
import { AuditLogsClient } from "./AuditLogsClient";

export const metadata: Metadata = { title: "İşlem Kayıtları" };

export default function AuditLogsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-base-content">İşlem Kayıtları</h2>
        <p className="text-sm text-base-content/60 mt-1">
          Sistemdeki tüm kullanıcı işlemleri
        </p>
      </div>
      <AuditLogsClient />
    </div>
  );
}
