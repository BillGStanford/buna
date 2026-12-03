import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  rpc: vi.fn(),
  categoriesError: null as unknown,
  updateError: null as unknown,
  removeError: null as unknown,
  remove: vi.fn(),
  send: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("resend", () => ({ Resend: class { emails = { send: db.send }; } }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ rpc: db.rpc, from: () => ({ select: async () => ({ error: db.categoriesError }) }) }),
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: () => ({ update: () => ({ eq: async () => ({ error: db.updateError }) }) }),
    storage: { from: () => ({ remove: async (p: string[]) => { db.remove(p); return { error: db.removeError }; } }) },
  }),
}));
vi.mock("@/lib/auth/session", () => ({
  requireActiveProfile: async () => ({ id: "u1", avatar_url: "https://abc.supabase.co/storage/v1/object/public/avatars/u1/a.png" }),
}));

import { GET as health } from "@/app/api/health/route";
import { GET as cron } from "@/app/api/cron/daily/route";
import { removeAvatarAction } from "@/app/dashboard/profile/actions";
import { sendEmail } from "@/lib/email/resend";
import { idleState } from "@/lib/types";
import { NextRequest } from "next/server";

const SECRET = "test-cron-secret-0123456789";
const message = { to: "a@buna.et", subject: "s", html: "h", text: "t" };

beforeEach(() => {
  vi.clearAllMocks();
  db.categoriesError = db.updateError = db.removeError = null;
  Object.assign(process.env, {
    NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "a".repeat(30),
    SUPABASE_SERVICE_ROLE_KEY: "s".repeat(30),
    NEXT_PUBLIC_SITE_URL: "https://buna.et",
    RESEND_API_KEY: "re_1234567890",
    EMAIL_FROM: "Buna <hello@buna.et>",
    CRON_SECRET: SECRET,
  });
  db.rpc.mockResolvedValue({ data: null, error: null });
  db.send.mockResolvedValue({ data: { id: "1" }, error: null });
});

describe("health", () => {
  const read = async () => { const r = await health(); return { code: r.status, ...(await r.json()) }; };
  it("is ok when everything is set", async () => expect(await read()).toMatchObject({ code: 200, status: "ok" }));
  it("is unconfigured without a database", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    expect(await read()).toMatchObject({ code: 503, status: "unconfigured" });
  });
  it("is degraded when the database fails", async () => {
    db.categoriesError = { message: "down" };
    expect(await read()).toMatchObject({ code: 503, status: "degraded" });
  });
  it("is degraded with a placeholder sender", async () => {
    process.env.EMAIL_FROM = "x@example.com";
    expect(await read()).toMatchObject({ code: 200, status: "degraded" });
  });
});

describe("sendEmail", () => {
  it("does not call Resend with an invalid sender", async () => {
    process.env.EMAIL_FROM = "Buna";
    expect(await sendEmail(message)).toEqual({ status: "not_configured" });
    expect(db.send).not.toHaveBeenCalled();
  });
  it("reports a rejected message", async () => {
    db.send.mockResolvedValue({ data: null, error: { message: "rejected" } });
    expect(await sendEmail(message)).toEqual({ status: "failed", error: "rejected" });
  });
});

describe("daily cron", () => {
  const run = async () => {
    const r = await cron(new NextRequest("https://buna.et/api/cron/daily", { headers: { authorization: `Bearer ${SECRET}` } }));
    return { code: r.status, body: await r.json() };
  };
  it("succeeds when nothing fails", async () => expect(await run()).toMatchObject({ code: 200, body: { ok: true } }));
  it("reports a failed notification email", async () => {
    db.rpc.mockImplementation(async (name: string) =>
      name === "claim_notification_emails" ? { data: [{ id: "n1", email: "a@buna.et", title: "t", body: null, url: null }], error: null } : { data: null, error: null });
    db.send.mockResolvedValue({ data: null, error: { message: "rejected" } });
    expect(await run()).toMatchObject({ code: 500, body: { ok: false, emails: { claimed: 1, sent: 0, failed: 1 } } });
    expect(db.rpc).toHaveBeenCalledWith("finish_notification_email", { p_id: "n1", p_status: "failed", p_error: "rejected" });
  });
  it("reports a failed inquiry queue lookup", async () => {
    db.rpc.mockImplementation(async (name: string) => ({ data: null, error: name === "pending_inquiry_emails" ? { message: "x" } : null }));
    expect(await run()).toMatchObject({ code: 500, body: { ok: false, inquiryEmailRetries: { errors: 1 } } });
  });
});

describe("avatar removal", () => {
  const remove = () => removeAvatarAction(idleState, new FormData());
  it("keeps the file when the profile update fails", async () => {
    db.updateError = { message: "no" };
    expect((await remove()).status).toBe("error");
    expect(db.remove).not.toHaveBeenCalled();
  });
  it("reports success once the profile is updated, even if file cleanup fails", async () => {
    db.removeError = { message: "no" };
    expect((await remove()).status).toBe("success");
    expect(db.remove).toHaveBeenCalledWith(["u1/a.png"]);
  });
});
