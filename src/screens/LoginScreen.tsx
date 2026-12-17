"use client";

import { KeyRound, Lock, MailCheck } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { Button, Field, inputCls, PrototypeBanner } from "@/components/ui";
import { BrandStripe } from "@/components/Brand";
import { Logo } from "@/components/ui/Logo";
import { BRAND } from "@/lib/brand";
import { useNav } from "@/lib/nav/NavContext";

type SignInState = { error: string | null; email?: string };
type SignInAction = (prev: SignInState, form: FormData) => Promise<SignInState>;

const NOTICES: Record<string, string> = {
  not_admin: "Please sign in with an admin account.",
  config: "Sign-in is not set up yet. Supabase keys are missing on the server.",
};

/**
 * Admin sign-in.
 * - With `action` (the real app): posts to the signIn Server Action
 *   (Supabase Auth + admin allow-list check on the server).
 * - Without it (the static prototype preview): any email and password work.
 */
export function LoginScreen({ action, notice, next }: { action?: SignInAction; notice?: string; next?: string }) {
  if (action) return <RealLogin action={action} notice={notice} next={next} />;
  return <PrototypeLogin />;
}

function RealLogin({ action, notice, next }: { action: SignInAction; notice?: string; next?: string }) {
  const [state, formAction, pending] = useActionState(action, { error: null });
  const message = state.error ?? (notice ? NOTICES[notice] : undefined);
  return (
    <LoginLayout>
      <form className="w-full max-w-sm" action={formAction}>
        <LoginHeading />
        <input type="hidden" name="next" value={next ?? "/admin"} />
        <div className="mt-8 space-y-4">
          <Field label="Email">
            <input key={state.email ?? ""} className={inputCls} name="email" type="email" autoComplete="username" required maxLength={254} defaultValue={state.email} />
          </Field>
          <Field label="Password">
            <input className={inputCls} name="password" type="password" autoComplete="current-password" required maxLength={200} />
          </Field>
        </div>
        {message && <p role="alert" className="mt-4 text-sm text-red-400">{message}</p>}
        <Button type="submit" className="mt-6 h-11 w-full" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </Button>
        <p className="mt-4 text-center text-sm">
          <Link href="/login/forgot" className="text-zinc-400 underline-offset-4 hover:text-white hover:underline">
            Forgot password?
          </Link>
        </p>
      </form>
    </LoginLayout>
  );
}

type ResetAction = (prev: { error: string | null; sent?: boolean }, form: FormData) => Promise<{ error: string | null; sent?: boolean }>;

/** Step 1 of a password reset: ask for the admin's email and send a link. */
export function ForgotPasswordScreen({ action, linkError }: { action: ResetAction; linkError?: boolean }) {
  const [state, formAction, pending] = useActionState(action, { error: null });
  if (state.sent) {
    return (
      <LoginLayout>
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <div className="mb-2 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand">
            <MailCheck className="h-5 w-5" />
          </div>
          <h1 className="mt-3 text-2xl font-bold text-white">Check your email</h1>
          <p className="mt-2 text-sm text-zinc-400">
            If that email belongs to an admin, a reset link is on its way. Open it on this same device and browser.
            It can take a minute, and may land in Spam.
          </p>
          <p className="mt-6 text-center text-sm">
            <Link href="/login" className="text-zinc-400 hover:text-white hover:underline">Back to sign in</Link>
          </p>
        </div>
      </LoginLayout>
    );
  }
  const message = state.error ?? (linkError ? "That reset link is invalid or has expired. Ask for a new one below." : undefined);
  return (
    <LoginLayout>
      <form className="w-full max-w-sm" action={formAction}>
        <div className="mb-8 lg:hidden"><Logo /></div>
        <div className="mb-2 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand">
          <KeyRound className="h-5 w-5" />
        </div>
        <h1 className="mt-3 text-2xl font-bold text-white">Reset your password</h1>
        <p className="mt-1 text-sm text-zinc-400">We&apos;ll email you a link to choose a new password.</p>
        <div className="mt-8">
          <Field label="Email">
            <input className={inputCls} name="email" type="email" autoComplete="username" required maxLength={254} />
          </Field>
        </div>
        {message && <p role="alert" className="mt-4 text-sm text-red-400">{message}</p>}
        <Button type="submit" className="mt-6 h-11 w-full" disabled={pending}>
          {pending ? "Sending…" : "Send reset link"}
        </Button>
        <p className="mt-4 text-center text-sm">
          <Link href="/login" className="text-zinc-400 hover:text-white hover:underline">Back to sign in</Link>
        </p>
      </form>
    </LoginLayout>
  );
}

type NewPasswordAction = (prev: { error: string | null }, form: FormData) => Promise<{ error: string | null }>;

/** Step 2 of a password reset: choose the new password. */
export function NewPasswordScreen({ action }: { action: NewPasswordAction }) {
  const [state, formAction, pending] = useActionState(action, { error: null });
  return (
    <LoginLayout>
      <form className="w-full max-w-sm" action={formAction}>
        <div className="mb-8 lg:hidden"><Logo /></div>
        <div className="mb-2 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand">
          <KeyRound className="h-5 w-5" />
        </div>
        <h1 className="mt-3 text-2xl font-bold text-white">Choose a new password</h1>
        <p className="mt-1 text-sm text-zinc-400">At least 10 characters. Write it down somewhere safe.</p>
        <div className="mt-8 space-y-4">
          <Field label="New password">
            <input className={inputCls} name="password" type="password" autoComplete="new-password" required minLength={10} maxLength={200} />
          </Field>
          <Field label="Type it again">
            <input className={inputCls} name="confirm" type="password" autoComplete="new-password" required minLength={10} maxLength={200} />
          </Field>
        </div>
        {state.error && <p role="alert" className="mt-4 text-sm text-red-400">{state.error}</p>}
        <Button type="submit" className="mt-6 h-11 w-full" disabled={pending}>
          {pending ? "Saving…" : "Save and sign in"}
        </Button>
      </form>
    </LoginLayout>
  );
}

function LoginHeading() {
  return (
    <>
      <div className="mb-8 lg:hidden"><Logo /></div>
      <div className="mb-2 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand">
        <Lock className="h-5 w-5" />
      </div>
      <h1 className="mt-3 text-2xl font-bold text-white">Admin sign in</h1>
      <p className="mt-1 text-sm text-zinc-400">Only invited Next Digital admins can sign in.</p>
    </>
  );
}

function LoginLayout({ banner, children }: { banner?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      {banner && <PrototypeBanner />}
      <BrandStripe />
      <div className="grid flex-1 lg:grid-cols-2">
        <div className="relative hidden overflow-hidden bg-gradient-to-br from-[#2a0306] via-ink-950 to-ink-950 lg:block">
          <div className="absolute -left-32 top-1/4 h-[480px] w-[480px] rounded-full bg-brand/40 blur-[120px]" />
          <div className="relative flex h-full flex-col justify-between p-12">
            <Logo />
            <div>
              <h2 className="max-w-md text-[44px] font-extrabold leading-[1.05] tracking-tight text-white">
                Every client&apos;s Facebook results, <span className="text-brand">one secure link</span> away.
              </h2>
              <p className="mt-5 max-w-md text-zinc-400">
                Connect your Meta ad account once. Next Digital keeps campaign insights in sync and gives each
                client a private report for their campaign only.
              </p>
              <ul className="mt-8 max-w-md space-y-3">
                {BRAND.messages.slice(0, 2).map((m) => (
                  <li key={m} className="flex gap-3 text-sm text-zinc-300">
                    <span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" />
                    {m}
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-xs text-zinc-500">© 2026 Next Digital · {BRAND.tagline}</p>
          </div>
        </div>
        <div className="flex items-center justify-center px-5 py-12">{children}</div>
      </div>
    </div>
  );
}

function PrototypeLogin() {
  const { go } = useNav();
  const [loading, setLoading] = useState(false);
  return (
    <LoginLayout banner>
      <form
        className="w-full max-w-sm"
        onSubmit={(e) => {
          e.preventDefault();
          setLoading(true);
          setTimeout(() => go("admin"), 600);
        }}
      >
        <LoginHeading />
        <div className="mt-8 space-y-4">
          <Field label="Email">
            <input className={inputCls} type="email" defaultValue="admin@nextdigital.example" required />
          </Field>
          <Field label="Password">
            <input className={inputCls} type="password" defaultValue="prototype" required />
          </Field>
        </div>
        <Button type="submit" className="mt-6 h-11 w-full" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </Button>
        <p className="mt-4 text-center text-xs text-zinc-500">
          Prototype: any email and password work. Real sign-in uses Supabase Auth.
        </p>
      </form>
    </LoginLayout>
  );
}
