import type { Metadata } from "next";
import { NewTaskForm } from "./NewTaskForm";

export const metadata: Metadata = { title: "Yeni Görev Oluştur" };

export default function NewTaskPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-base-content">Yeni Görev Oluştur</h2>
        <p className="text-sm text-base-content/60 mt-1">
          Personele yeni bir görev atayın
        </p>
      </div>
      <div className="card bg-base-100 border border-base-300">
        <div className="card-body">
          <NewTaskForm />
        </div>
      </div>
    </div>
  );
}
