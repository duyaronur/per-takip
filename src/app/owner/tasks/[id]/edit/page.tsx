import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { EditTaskForm } from "./EditTaskForm";

export const metadata: Metadata = { title: "Görevi Düzenle" };

export default async function EditTaskPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "owner") notFound();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-base-content">Görevi Düzenle</h2>
        <p className="text-sm text-base-content/60 mt-1">Görev bilgilerini güncelleyin</p>
      </div>
      <div className="card bg-base-100 border border-base-300">
        <div className="card-body">
          <EditTaskForm taskId={params.id} />
        </div>
      </div>
    </div>
  );
}
