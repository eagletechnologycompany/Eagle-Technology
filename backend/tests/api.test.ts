import { describe, expect, it, beforeEach } from "vitest";
import request from "supertest";
import type { DatabaseSync } from "node:sqlite";
import { createApp } from "../src/app";
import { openDatabase } from "../src/repositories/db";
import { UserRepository } from "../src/repositories/user.repository";
import { hashPassword } from "../src/utils/crypto";

function createTestContext() {
  const db: DatabaseSync = openDatabase(":memory:");
  const userRepo = new UserRepository(db);
  const ceo = userRepo.create({
    username: "ceo",
    roleId: "ceo",
    displayLabel: "Founder & CEO",
    passwordHash: hashPassword("CeoPass123!"),
  });
  const frontend = userRepo.create({
    username: "frontend",
    roleId: "frontend",
    displayLabel: "Frontend Developer",
    passwordHash: hashPassword("FrontPass123!"),
  });
  const app = createApp(db, {
    nodeEnv: "test",
    port: 4000,
    dbPath: ":memory:",
    sessionSecret: "test-secret",
    corsOrigins: ["http://localhost:3000"],
    sessionTtlMs: 3600 * 1000,
  });
  return { db, app, ceo, frontend };
}

describe("Eagle Technology Express API", () => {
  let ctx: ReturnType<typeof createTestContext>;

  beforeEach(() => {
    ctx = createTestContext();
  });

  it("returns health and readiness checks", async () => {
    const h = await request(ctx.app).get("/health");
    expect(h.status).toBe(200);
    expect(h.body.success).toBe(true);

    const r = await request(ctx.app).get("/ready");
    expect(r.status).toBe(200);
    expect(r.body.data.database).toBe("connected");
  });

  it("public signup creates only client accounts and blocks internal dashboards", async () => {
    const signup = await request(ctx.app).post("/api/auth/signup").send({
      fullName: "Abebe Bikila",
      organization: "Addis Corp",
      email: "abebe@addis.example",
      password: "Password123!",
      confirmPassword: "Password123!",
      roleId: "ceo", // malicious attempt to inject internal role
    });
    expect(signup.status).toBe(201);
    expect(signup.body.data.user.roleId).toBe("client");

    const token = signup.body.data.token as string;
    const teamAttempt = await request(ctx.app)
      .get("/api/team/projects")
      .set("Authorization", `Bearer ${token}`);
    expect(teamAttempt.status).toBe(403);

    const adminAttempt = await request(ctx.app)
      .get("/api/team-members")
      .set("Authorization", `Bearer ${token}`);
    expect(adminAttempt.status).toBe(403);
  });

  it("enforces generic signin error without user enumeration", async () => {
    const res = await request(ctx.app).post("/api/auth/signin").send({
      email: "nonexistent@eagle.example",
      password: "wrong",
    });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe("Invalid email or password.");
  });

  it("supports CEO-controlled staff invitations with single-use and revocation", async () => {
    const ceoLogin = await request(ctx.app).post("/api/auth/signin").send({
      email: "ceo",
      password: "CeoPass123!",
    });
    const ceoToken = ceoLogin.body.data.token as string;

    const inv = await request(ctx.app)
      .post("/api/invitations/staff")
      .set("Authorization", `Bearer ${ceoToken}`)
      .send({
        email: "newdev@eagle.et",
        roleId: "fullstack",
        displayLabel: "Full-Stack Dev",
      });
    expect(inv.status).toBe(201);
    const inviteToken = inv.body.data.inviteToken as string;

    const accept = await request(ctx.app).post("/api/invitations/accept").send({
      token: inviteToken,
      password: "StrongDevPassword123!",
    });
    expect(accept.status).toBe(201);
    expect(accept.body.data.user.roleId).toBe("fullstack");

    // Reuse must fail
    const reuse = await request(ctx.app).post("/api/invitations/accept").send({
      token: inviteToken,
      password: "StrongDevPassword123!",
    });
    expect(reuse.status).toBe(400);

    // Revoked invitation cannot be accepted
    const inv2 = await request(ctx.app)
      .post("/api/invitations/staff")
      .set("Authorization", `Bearer ${ceoToken}`)
      .send({
        email: "revoked@eagle.et",
        roleId: "design",
      });
    const revokeRes = await request(ctx.app)
      .post(`/api/invitations/${inv2.body.data.invitation.id}/revoke`)
      .set("Authorization", `Bearer ${ceoToken}`);
    expect(revokeRes.status).toBe(200);

    const acceptRevoked = await request(ctx.app).post("/api/invitations/accept").send({
      token: inv2.body.data.inviteToken,
      password: "Password123!",
    });
    expect(acceptRevoked.status).toBe(400);
  });

  it("enforces project CRUD, publication permissions, public visibility, and audit logging", async () => {
    const ceoLogin = await request(ctx.app).post("/api/auth/signin").send({
      email: "ceo",
      password: "CeoPass123!",
    });
    const ceoToken = ceoLogin.body.data.token as string;

    const feLogin = await request(ctx.app).post("/api/auth/signin").send({
      email: "frontend",
      password: "FrontPass123!",
    });
    const feToken = feLogin.body.data.token as string;

    // Frontend dev cannot create or publish by default
    const feCreate = await request(ctx.app)
      .post("/api/team/projects")
      .set("Authorization", `Bearer ${feToken}`)
      .send({
        title: "Unauthorized Project",
        category: "Web Development",
        summary: "Summary text for testing.",
        problem: "Problem text for testing.",
        solution: "Solution text for testing.",
      });
    expect(feCreate.status).toBe(403);

    // CEO creates a draft project -> must remain private
    const created = await request(ctx.app)
      .post("/api/team/projects")
      .set("Authorization", `Bearer ${ceoToken}`)
      .send({
        title: "Addis Logistics Portal",
        category: "Web Development",
        summary: "Fleet and shipment visibility portal for regional logistics.",
        problem: "Manual dispatch spreadsheets caused delays and missed deliveries.",
        solution: "Built a unified real-time web platform with role-based dispatch workflows.",
        impact: "Centralized dispatch tracking across regional hubs.",
        technologies: ["Next.js", "TypeScript", "SQLite"],
      });
    expect(created.status).toBe(201);
    const projectId = created.body.data.project.id as string;
    const slug = created.body.data.project.slug as string;

    const pubBefore = await request(ctx.app).get("/api/public/projects");
    expect(pubBefore.body.data.projects).toHaveLength(0);

    // Frontend cannot publish
    const fePub = await request(ctx.app)
      .post(`/api/team/projects/${projectId}/publish`)
      .set("Authorization", `Bearer ${feToken}`);
    expect(fePub.status).toBe(403);

    // CEO publishes -> visible publicly
    const ceoPub = await request(ctx.app)
      .post(`/api/team/projects/${projectId}/publish`)
      .set("Authorization", `Bearer ${ceoToken}`)
      .send({ isFeatured: true });
    expect(ceoPub.status).toBe(200);

    const pubAfter = await request(ctx.app).get("/api/public/projects");
    expect(pubAfter.body.data.projects).toHaveLength(1);
    expect(pubAfter.body.data.projects[0].slug).toBe(slug);

    // Unpublish removes from public
    await request(ctx.app)
      .post(`/api/team/projects/${projectId}/unpublish`)
      .set("Authorization", `Bearer ${ceoToken}`);
    const pubAfterUnpub = await request(ctx.app).get("/api/public/projects");
    expect(pubAfterUnpub.body.data.projects).toHaveLength(0);

    // Audit logs recorded
    const logs = await request(ctx.app)
      .get("/api/team/audit-logs")
      .set("Authorization", `Bearer ${ceoToken}`);
    expect(logs.status).toBe(200);
    expect(logs.body.data.logs.some((l: { action: string }) => l.action === "project.published")).toBe(true);
  });
});
