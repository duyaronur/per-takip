import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { TaskDetailClient } from "./TaskDetailClient";

export const metadata: Metadata = { title: "Görev Detayı" };

export default async function TaskDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const user = await getCurrentUser();
  if (!user) notFound();

  return <TaskDetailClient taskId={params.id} currentUser={user} />;
}
