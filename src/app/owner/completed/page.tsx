import type { Metadata } from "next";
import { CompletedTasksClient } from "./CompletedTasksClient";

export const metadata: Metadata = { title: "Tamamlanan Görevler" };

export default function CompletedTasksPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-base-content">Tamamlanan Görevler</h2>
        <p className="text-sm text-base-content/60 mt-1">
          Teslim edilen, onaylanan ve reddedilen görevler
        </p>
      </div>
      <CompletedTasksClient />
    </div>
  );
}
