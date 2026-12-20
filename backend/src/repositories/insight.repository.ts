import type { DatabaseSync } from "node:sqlite";
import type { InsightRecord } from "../models/types";

interface RawInsightRow {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  publication_status: InsightRecord["publicationStatus"];
  published_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

function mapInsight(row: RawInsightRow): InsightRecord {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    summary: row.summary,
    content: row.content,
    publicationStatus: row.publication_status,
    publishedAt: row.published_at,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export class InsightRepository {
  constructor(private readonly db: DatabaseSync) {}

  listPublished(): InsightRecord[] {
    const rows = this.db
      .prepare(
        "SELECT * FROM insights WHERE publication_status = 'published' AND deleted_at IS NULL ORDER BY published_at DESC"
      )
      .all() as unknown as RawInsightRow[];
    return rows.map(mapInsight);
  }

  findPublishedBySlug(slug: string): InsightRecord | null {
    const row = this.db
      .prepare(
        "SELECT * FROM insights WHERE slug = ? AND publication_status = 'published' AND deleted_at IS NULL"
      )
      .get(slug) as RawInsightRow | undefined;
    return row ? mapInsight(row) : null;
  }
}
