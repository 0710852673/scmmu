import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { LogoMark } from "@/components/site/Logo";
import { friendlyAuthError } from "@/lib/auth-errors";
import { secureSignIn } from "@/lib/login.functions";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/lib/theme";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Member Sign In — SCCMU" },
    { name: "description", content: "SCCMU member portal sign-in." },
    { property: "og:title", content: "Member Sign In — SCCMU" },
    { property: "og:description", content: "SCCMU member portal sign-in." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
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
    supabase.auth.getUser().then(({ data, error: sessionError }) => {
      if (!alive) return;
      if (data.user) navigate({ to: "/portal" });
      else {
        const raw = (sessionError?.message ?? "").toLowerCase();
        if (raw.includes("refresh token") || raw.includes("expired") || raw.includes("jwt")) setNotice("Your session expired. Sign in again to continue.");
        setChecking(false);
      }
    }).catch(() => alive && setChecking(false));
    return () => { alive = false; };
  }, [navigate]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) { setError("Enter both your email and password."); return; }
    setLoading(true);
    let msg: string | null = null;
    try {
      const res = await secureSignIn({ data: { email: email.trim().toLowerCase(), password } });
      if (!res.ok) msg = res.message;
      else {
        const { error: err } = await supabase.auth.setSession({ access_token: res.access_token, refresh_token: res.refresh_token });
        if (err) msg = friendlyAuthError(err);
      }
    } catch { msg = "Something went wrong. Our team has been notified."; }
    setLoading(false);
    if (msg) { setError(msg); toast.error(msg); return; }
    toast.success("Signed in");
    navigate({ to: "/portal" });
  }

  async function forgotPassword() {
    setError(null);
    setNotice(null);
    const address = email.trim().toLowerCase();
    if (!address || !/^\S+@\S+\.\S+$/.test(address)) { setError("Enter your account email first, then choose Forgot password."); return; }
    setResetting(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(address, { redirectTo: `${window.location.origin}/reset-password` });
    setResetting(false);
    if (resetError) { const message = friendlyAuthError(resetError); setError(message); toast.error(message); return; }
    const message = "If an account exists for this email, a password reset link is on its way. Check your inbox and spam folder.";
    setNotice(message);
    toast.success("Password reset email requested.");
  }

  return (
    <main className="auth-layout grid w-full grid-cols-1 overflow-x-hidden lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)]">
      <section className="auth-visual relative hidden min-h-[100svh] flex-col justify-between overflow-hidden p-10 lg:flex xl:p-14">
        <img src="/sccmu-cinematic-hero.webp" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-30" />
        <div className="auth-visual-shade absolute inset-0" />
        <Link to="/" className="relative z-10 flex w-fit items-center gap-3" aria-label="SCCMU home"><LogoMark size={34} /><span className="font-display text-xl font-bold">SCCMU</span></Link>
        <div className="relative z-10 max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber">Member workspace</p>
          <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="mt-5 font-display text-5xl font-bold leading-[1.05] tracking-[-.05em] xl:text-6xl">The work behind every school story.</motion.h1>
          <p className="mt-6 max-w-md leading-7 text-media-muted">One place for member contributions, events, production updates and unit coordination.</p>
        </div>
        <div className="relative z-10 border-t border-media-foreground/20 pt-5 text-xs text-media-muted">Sivali Central College Media Unit · Ratnapura</div>
      </section>

      <section className="relative flex min-h-[100svh] min-w-0 flex-col px-5 py-6 sm:px-8 lg:px-14">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" aria-label="SCCMU home" className="flex items-center gap-2.5 lg:hidden"><LogoMark size={30} /><span className="font-display text-lg font-bold">SCCMU</span></Link>
          <Link to="/" className="hidden min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground lg:inline-flex"><ArrowLeft className="h-4 w-4" /> Back to website</Link>
          <ThemeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <div className="mb-7">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">SCCMU member portal</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-[-.04em] sm:text-4xl">Welcome back.</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">Sign in to your member workspace. Accounts are issued by SCCMU administrators.</p>
          </div>
          <form onSubmit={signIn} noValidate className="auth-form w-full space-y-5 rounded-xl border p-5 sm:p-7">
            {error && <div role="alert" aria-live="assertive" className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">{error}</div>}
            {notice && <div role="status" aria-live="polite" className="rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-sm font-medium text-success">{notice}</div>}
            <label className="block text-sm font-medium">
              <span className="mb-2 block">Email address</span>
              <input aria-label="Email address" type="email" required autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(null); }} aria-invalid={!!error} className={`h-12 w-full min-w-0 border px-4 text-sm ${error ? "border-destructive" : ""}`} />
            </label>
            <label className="block text-sm font-medium">
              <span className="mb-2 flex items-center justify-between gap-2"><span>Password</span><Button variant="link" type="button" onClick={forgotPassword} disabled={resetting || loading} className="min-h-11 px-0 text-xs font-semibold text-brand">{resetting ? "Sending…" : "Forgot password?"}</Button></span>
              <input aria-label="Password" type="password" required autoComplete="current-password" value={password} onChange={(e) => { setPassword(e.target.value); setError(null); }} aria-invalid={!!error} className={`h-12 w-full min-w-0 border px-4 text-sm ${error ? "border-destructive" : ""}`} />
            </label>
            <Button type="submit" variant="brand" disabled={loading || checking} className="h-12 w-full rounded-lg">{loading ? "Signing in…" : checking ? "Checking session…" : <>Sign in <ArrowRight /></>}</Button>
          </form>
          <p className="mt-6 text-xs leading-6 text-muted-foreground">Access is limited to approved SCCMU members. If you need an account, contact a unit administrator.</p>
          <Link to="/" className="mt-6 inline-flex min-h-11 w-fit items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground lg:hidden"><ArrowLeft className="h-4 w-4" /> Back to website</Link>
        </div>
      </section>
    </main>
  );
}
