"use client";

import { Lock } from "lucide-react";
import { useActionState, useState } from "react";
import { Button, Field, inputCls, PrototypeBanner } from "@/components/ui";
import { Logo } from "@/components/ui/Logo";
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
      <div className="grid flex-1 lg:grid-cols-2">
        <div className="relative hidden overflow-hidden bg-ink-950 lg:block">
          <div className="absolute -left-32 top-1/4 h-[480px] w-[480px] rounded-full bg-brand/30 blur-[120px]" />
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
            </div>
            <p className="text-xs text-zinc-600">© 2026 Next Digital. Admin access only.</p>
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
