import type { Metadata } from "next";
import { TasksTableClient } from "./TasksTableClient";

export const metadata: Metadata = { title: "Yapılacak Görevler" };

export default function OwnerTasksPage() {
  return <TasksTableClient />;
}
