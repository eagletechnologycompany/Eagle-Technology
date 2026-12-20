import { NextResponse } from "next/server";
import { getDb } from "@/server/db/client";
import { requireFounderApiAuth } from "@/server/auth/session";
import { SqliteInquiryRepository } from "@/server/repositories/inquiry-repository";

export async function GET() {
  const auth = await requireFounderApiAuth("inquiry.view");
  if (!auth.ok) return auth.response;

  const repo = new SqliteInquiryRepository(getDb());
  const inquiries = repo.listAll();
  return NextResponse.json({ ok: true, inquiries });
}
