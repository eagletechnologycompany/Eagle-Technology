import { redirect } from "next/navigation";
import { requireFounderPage } from "@/server/auth/session";

export default async function TeamMembersPage() {
  await requireFounderPage("team.view");
  redirect("/dashboard/team");
}
