import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import ts from "typescript";

function load(file: string, dependencies: Record<string, unknown>) {
  const source = readFileSync(new URL(file, import.meta.url), "utf8")
    .replace(/^import .*;$/gm, "")
    .replace(/await import\("@\/integrations\/supabase\/client.server"\)/g, "adminModule")
    .replace(/await import\("@\/lib\/caller.server"\)/g, "callerModule");
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const createServerFn = () => {
    let validator = (value: any) => value;
    const chain: any = {
      middleware: () => chain,
      inputValidator: (fn: (value: any) => any) => { validator = fn; return chain; },
      handler: (fn: (input: any) => any) => (input: any = {}) => fn({ ...input, data: validator(input.data) }),
    };
    return chain;
  };
  const exported: Record<string, (input?: any) => Promise<any>> = {};
  const values = { createServerFn, requireSupabaseAuth: {}, ...dependencies };
  new Function("exports", ...Object.keys(values), compiled)(exported, ...Object.values(values));
  return exported;
}

function login(profile: unknown, tokenError: string) {
  const writes: unknown[] = [];
  const adminModule = { supabaseAdmin: { from: (table: string) => {
    const query: any = {
      select: () => query, eq: () => query, ilike: () => query,
      gte: async () => ({ count: 0, error: null }),
      maybeSingle: async () => ({ data: profile, error: null }),
      insert: async (value: unknown) => { writes.push(value); return { error: null }; },
    };
    return query;
  } } };
  return { writes, functions: load("../login.functions.ts", {
    adminModule, getRequestHeader: () => "127.0.0.1",
    fetch: vi.fn(async () => ({ ok: false, json: async () => ({ error_code: tokenError }) })),
    process: { env: { SUPABASE_URL: "https://example.invalid", SUPABASE_PUBLISHABLE_KEY: "test" } },
  }) };
}

describe("selected sign-in privacy finding", () => {
  it("returns the same failure for missing, inactive, wrong-password and unconfirmed accounts", async () => {
    const results = [];
    for (const [profile, error] of [[null, "invalid_credentials"], [{ id: "member", active: false }, "invalid_credentials"], [{ id: "member", active: true }, "invalid_credentials"], [{ id: "member", active: true }, "email_not_confirmed"]] as const) {
      const app = login(profile, error);
      const signIn = app.functions["secureSignIn"];
      if (!signIn) throw new Error("Missing sign-in function");
      results.push(await signIn({ data: { email: "member@example.org", password: "wrong" } }));
      expect(app.writes).toHaveLength(1);
    }
    expect(results).toEqual(Array.from({ length: 4 }, () => ({ ok: false, message: "Invalid email or password." })));
  });
});

describe("selected public email and booking findings", () => {
  it("refuses anonymous routing before reading or assigning a booking", async () => {
    const from = vi.fn(() => { throw new Error("Unauthorized database access"); });
    const functions = load("../email.functions.ts", {
      adminModule: { supabaseAdmin: { from } },
      callerModule: { getCaller: async () => ({ userId: null, staff: false }) },
    });
    const notify = functions["notifyBookingSubmitted"];
    if (!notify) throw new Error("Missing booking notifier");
    await expect(notify({ data: { bookingId: "123e4567-e89b-12d3-a456-426614174000" } }))
      .resolves.toEqual({ ok: false, reason: "forbidden" });
    expect(from).not.toHaveBeenCalled();
  });

  it("refuses ordinary members routing fresh bookings", async () => {
    const from = vi.fn(() => { throw new Error("Unauthorized database access"); });
    const functions = load("../email.functions.ts", {
      adminModule: { supabaseAdmin: { from } },
      callerModule: { getCaller: async () => ({ userId: "member", staff: false }) },
    });
    const notify = functions["notifyBookingSubmitted"];
    if (!notify) throw new Error("Missing booking notifier");
    await expect(notify({ data: { bookingId: "123e4567-e89b-12d3-a456-426614174000" } }))
      .resolves.toMatchObject({ reason: "forbidden" });
    expect(from).not.toHaveBeenCalled();
  });

  it("contact notifications neither send email nor reveal the stored address", async () => {
    const select = vi.fn();
    const query: any = {
      select: (columns: string) => { select(columns); return query; }, eq: () => query,
      maybeSingle: async () => ({ data: { id: "contact", created_at: new Date().toISOString() }, error: null }),
    };
    const functions = load("../email.functions.ts", {
      adminModule: { supabaseAdmin: { from: () => query } },
      callerModule: { getCaller: async () => ({ userId: null, staff: false }), isFresh: () => true },
    });
    const notify = functions["notifyContactMessage"];
    if (!notify) throw new Error("Missing contact notifier");
    await expect(notify({ data: { messageId: "123e4567-e89b-12d3-a456-426614174000" } }))
      .resolves.toEqual({ ok: true, delivery: "portal_only" });
    expect(select).toHaveBeenCalledWith("id,created_at");
  });
});

describe("selected rankings privacy finding", () => {
  it("uses caller-scoped rows rather than privileged reads", async () => {
    const rows: Record<string, unknown[]> = {
      profiles: [{ id: "self", full_name: "Member", photo_url: null, primary_division: null }],
      points_log: [{ user_id: "self", points: 4 }], user_roles: [{ user_id: "self", role: "member" }],
    };
    const from = vi.fn((table: string) => ({ select: async () => ({ data: rows[table] ?? [], error: null }) }));
    const functions = load("../rankings.functions.ts", {
      adminModule: { get supabaseAdmin() { throw new Error("Privileged rankings read"); } },
    });
    const rankings = functions["getMemberRankings"];
    if (!rankings) throw new Error("Missing rankings function");
    await expect(rankings({ context: { userId: "self", supabase: { from } } }))
      .resolves.toEqual([{ id: "self", full_name: "Member", photo_url: null, primary_division: null, points: 4 }]);
    expect(from.mock.calls.map(([table]) => table)).toEqual(["profiles", "points_log", "user_roles"]);
  });
});
