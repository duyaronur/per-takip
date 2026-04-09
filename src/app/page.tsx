import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { redirect } from "next/navigation";

export default async function RootPage() {
  const user = await getCurrentUser();
  if (user) {
    if (user.role === "owner") redirect("/owner/dashboard");
    else redirect("/employee/tasks");
  }
  redirect("/login");
}
