import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { notFound } from "next/navigation";
import { EmployeeTasksClient } from "./EmployeeTasksClient";

export const metadata: Metadata = { title: "Görevlerim" };

export default async function EmployeeTasksPage() {
  const user = await getCurrentUser();
  if (!user) notFound();
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-base-content">Görevlerim</h2>
        <p className="text-sm text-base-content/60 mt-1">
          Size atanan görevleri takip edin
        </p>
      </div>
      <EmployeeTasksClient userId={user.id} />
    </div>
  );
}
