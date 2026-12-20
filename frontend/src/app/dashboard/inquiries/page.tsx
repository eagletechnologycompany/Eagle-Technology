import React from "react";
import { requireFounderPage } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { SqliteInquiryRepository } from "@/server/repositories/inquiry-repository";
import { InquiriesClient } from "@/components/dashboard/InquiriesClient";

export default async function DashboardInquiriesPage() {
  const founder = await requireFounderPage("inquiry.view");
  const inquiries = new SqliteInquiryRepository(getDb()).listAll();

  return (
    <InquiriesClient
      initialInquiries={inquiries}
      canManage={founder.permissions.includes("inquiry.manage")}
    />
  );
}
