import { z } from "zod";

/**
 * Environment validation. Validation is lazy (called where a value is needed) so that
 * `next build` and the public marketing pages work before Supabase is configured; every
 * feature that needs a service fails gracefully with a clear message instead of crashing.
 * Error messages list variable NAMES only, never values.
 */

const blankToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20),
  NEXT_PUBLIC_SITE_URL: z.preprocess(blankToUndefined, z.string().url().default("http://localhost:3000")),
});

const serverSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  RESEND_API_KEY: z.preprocess(blankToUndefined, z.string().min(10).optional()),
  EMAIL_FROM: z.preprocess(blankToUndefined, z.string().min(3).optional()),
  CRON_SECRET: z.preprocess(blankToUndefined, z.string().min(16).optional()),
 });

export class EnvError extends Error {
  constructor(public readonly missing: string[]) {
    super(`Missing or invalid environment variables: ${missing.join(", ")}`);
    this.name = "EnvError";
  }
}

// NEXT_PUBLIC_* must be referenced literally so Next.js can inline them into the browser bundle.
function readPublic() {
  return {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  };
}

export function getPublicEnv() {
  const parsed = publicSchema.safeParse(readPublic());
  if (!parsed.success) {
    throw new EnvError(parsed.error.issues.map((i) => String(i.path[0])));
  }
  return parsed.data;
}

export function getServerEnv() {
  const parsed = serverSchema.safeParse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    CRON_SECRET: process.env.CRON_SECRET,
   });
  if (!parsed.success) {
    throw new EnvError(parsed.error.issues.map((i) => String(i.path[0])));
  }
  return parsed.data;
}

export function isSupabaseConfigured(): boolean {
  return publicSchema.safeParse(readPublic()).success;
}

export function isServiceRoleConfigured(): boolean {
  return isSupabaseConfigured() && serverSchema.safeParse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  }).success;
}

const PLACEHOLDER_SENDER = /your-verified-domain|your-domain|@(?:[\w-]+\.)*example\.(?:com|org|net)\b/i;
const ADDRESS = /^[^\s@<>,]+@[^\s@<>,]+\.[^\s@<>,]+$/;

/** A bare address or `Name <address>`, and not a copied example value. */
export function isValidSender(value: string | null | undefined): boolean {
  const sender = value?.trim() ?? "";
  const address = /^[^<>]*<([^<>]+)>$/.exec(sender)?.[1] ?? sender;
  return ADDRESS.test(address) && !PLACEHOLDER_SENDER.test(sender);
}

/** The single rule used by both the sender and the health check. */
export function isEmailConfigured(): boolean {
  return (process.env.RESEND_API_KEY?.trim().length ?? 0) >= 10 && isValidSender(process.env.EMAIL_FROM);
}

/** True for a public https origin (not localhost). */
export function isProductionSiteUrl(value: string | null | undefined): boolean {
  try {
    const url = new URL(value?.trim() ?? "");
    return url.protocol === "https:" && !["localhost", "127.0.0.1", "[::1]", "0.0.0.0"].includes(url.hostname);
  } catch {
    return false;
  }
}

/**
 * The public origin. A Vercel production deployment must set it explicitly, so a build fails
 * instead of sending localhost links to members. Elsewhere it falls back for development.
 */
export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (process.env.VERCEL_ENV === "production" && !isProductionSiteUrl(raw)) {
    throw new EnvError(["NEXT_PUBLIC_SITE_URL"]);
  }
  return (raw || "http://localhost:3000").replace(/\/+$/, "");
}
