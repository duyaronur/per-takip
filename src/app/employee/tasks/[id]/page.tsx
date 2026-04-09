import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { notFound } from "next/navigation";
import { EmployeeTaskDetailClient } from "./EmployeeTaskDetailClient";

export const metadata: Metadata = { title: "Görev Detayı" };

export default async function EmployeeTaskDetailPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) notFound();
  return <EmployeeTaskDetailClient taskId={params.id} currentUser={user} />;
}
