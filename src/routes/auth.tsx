import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { LogoMark } from "@/components/site/Logo";
import { friendlyAuthError } from "@/lib/auth-errors";
import { secureSignIn } from "@/lib/login.functions";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Member Sign In — SCCMU" },
      { name: "description", content: "SCCMU member portal sign-in." },
      { property: "og:title", content: "Member Sign In — SCCMU" },
      { property: "og:description", content: "SCCMU member portal sign-in." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Auth,
});

function Auth() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    let alive = true;
    supabase.auth
      .getUser()
      .then(({ data, error: sessionError }) => {
        if (!alive) return;
        if (data.user) navigate({ to: "/portal" });
        else {
          const raw = (sessionError?.message ?? "").toLowerCase();
          const expired = raw.includes("refresh token") || raw.includes("expired") || raw.includes("jwt");
          if (expired) {
            setNotice("Your session expired. Sign in again to continue.");
          }
          setChecking(false);
        }
      })
      .catch(() => alive && setChecking(false));
    return () => { alive = false; };
  }, [navigate]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Enter both your email and password.");
      return;
    }
    setLoading(true);
    let msg: string | null = null;
    try {
      const res = await secureSignIn({ data: { email: email.trim().toLowerCase(), password } });
      if (!res.ok) msg = res.message;
      else {
        const { error: err } = await supabase.auth.setSession({ access_token: res.access_token, refresh_token: res.refresh_token });
        if (err) msg = friendlyAuthError(err);
      }
    } catch {
      msg = "Something went wrong. Our team has been notified.";
    }
    setLoading(false);
    if (msg) {
      setError(msg);
      toast.error(msg);
      return;
    }
    toast.success("Signed in");
    navigate({ to: "/portal" });
  }

  async function forgotPassword() {
    setError(null);
    setNotice(null);
    const address = email.trim().toLowerCase();
    if (!address || !/^\S+@\S+\.\S+$/.test(address)) {
      setError("Enter your account email first, then choose Forgot password.");
      return;
    }
    setResetting(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(address, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setResetting(false);
    if (resetError) {
      const message = friendlyAuthError(resetError);
      setError(message);
      toast.error(message);
      return;
    }
    const message = "If an account exists for this email, a password reset link is on its way. Check your inbox and spam folder.";
    setNotice(message);
    toast.success("Password reset email requested.");
  }

  return (
    <main className="site-app-shell grid min-h-[100svh] w-full grid-cols-1 overflow-x-hidden bg-background md:grid-cols-2">
      <section className="relative hidden min-h-[100svh] flex-col justify-between overflow-hidden bg-[#090a0e] p-8 text-white md:flex lg:p-12">
        <img src="/sccmu-cinematic-hero.webp" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-35" />
        <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(8,10,16,.94)_0%,rgba(8,10,16,.72)_55%,rgba(8,10,16,.88)_100%)]" />
        <div className="absolute -right-36 top-1/4 h-[460px] w-[460px] rounded-full bg-brand/20 blur-[100px]" />
        <Link to="/" className="relative z-10 flex items-center gap-2.5">
          <LogoMark size={32} />
          <span className="font-display text-xl font-extrabold tracking-tight">SCCMU</span>
        </Link>
        <div className="relative z-10 max-w-xl">
          <motion.h1 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
            className="font-display text-5xl lg:text-6xl font-extrabold leading-[1.05] tracking-tight">
            Member portal.
          </motion.h1>
          <p className="mt-5 max-w-md text-white/85">
            Sign in to track contributions, attendance and rankings. Accounts are issued by administrators.
          </p>
        </div>
        <div className="relative z-10 text-[10px] uppercase tracking-[0.22em] text-white/65">Sivali Central College Media Unit</div>
      </section>

      <section className="flex min-h-[100svh] min-w-0 flex-col justify-center px-5 py-10 sm:px-8 sm:py-14 lg:px-14">
        <div className="mb-9 flex items-center justify-between gap-4 md:hidden">
          <Link to="/" aria-label="SCCMU home" className="flex items-center gap-2.5">
            <LogoMark size={34} />
            <span className="font-display text-lg font-extrabold tracking-tight">SCCMU</span>
          </Link>
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Member access</span>
        </div>
        <div className="mx-auto w-full max-w-md">
        <div className="mb-8">
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.22em] text-brand">SCCMU member portal</p>
          <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Welcome back.</h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">Sign in to access your member workspace, contributions and team updates.</p>
        </div>

        <form onSubmit={signIn} noValidate className="sccmu-surface w-full space-y-5 rounded-2xl border p-5 shadow-xl shadow-black/[0.04] sm:p-7">
          {error && (
            <div
              role="alert"
              aria-live="assertive"
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-3 text-sm font-medium text-destructive"
            >
              {error}
            </div>
          )}
          {notice && (
            <div role="status" aria-live="polite" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-3 text-sm font-medium text-emerald-600">
              {notice}
            </div>
          )}
          <label className="block">
            <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground mb-1.5">Email</span>
            <input type="email" required autoComplete="email" value={email}
              onChange={(e) => { setEmail(e.target.value); setError(null); }}
              aria-invalid={!!error}
              className={`h-12 w-full min-w-0 rounded-xl border bg-background px-4 text-sm outline-none transition focus:border-brand/60 focus:ring-2 focus:ring-brand/20 ${error ? "border-destructive/60" : "border-border"}`} />
          </label>
          <label className="block">
            <span className="mb-1.5 flex items-center justify-between gap-3">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Password</span>
              <button type="button" onClick={forgotPassword} disabled={resetting || loading} className="text-xs font-semibold text-brand hover:underline disabled:opacity-50">
                {resetting ? "Sending…" : "Forgot password?"}
              </button>
            </span>
            <input type="password" required autoComplete="current-password" value={password}
              onChange={(e) => { setPassword(e.target.value); setError(null); }}
              aria-invalid={!!error}
              className={`h-12 w-full min-w-0 rounded-xl border bg-background px-4 text-sm outline-none transition focus:border-brand/60 focus:ring-2 focus:ring-brand/20 ${error ? "border-destructive/60" : "border-border"}`} />
          </label>
          <Button type="submit" disabled={loading || checking} className="h-12 w-full rounded-full">
            {loading ? "Signing in…" : checking ? "Checking session…" : "Sign in"}
          </Button>
        </form>

        <Link to="/" className="mt-8 inline-flex min-h-10 items-center text-xs font-semibold text-muted-foreground transition hover:text-foreground">
          ← Back to website
        </Link>
        <p className="mt-12 text-[10px] leading-relaxed text-muted-foreground/75">Access is limited to approved SCCMU members. If you need an account, contact a unit administrator.</p>
        </div>
      </section>
    </main>
  );
}
