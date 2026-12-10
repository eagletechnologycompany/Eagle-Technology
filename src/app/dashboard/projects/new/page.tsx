import React from "react";
import { requireFounderPage } from "@/server/auth/session";
import { ProjectsListClient } from "@/components/dashboard/ProjectsListClient";

export default async function NewProjectPage() {
  const founder = await requireFounderPage("project.create");
  return <ProjectsListClient permissions={founder.permissions} initialNewOpen={true} />;
}
