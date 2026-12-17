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
  not_admin: "অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।",
  config: "লগইন এখনো চালু হয়নি। সার্ভারে Supabase-এর কী নেই।",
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
          <Field label="ইমেইল">
            <input key={state.email ?? ""} className={inputCls} name="email" type="email" autoComplete="username" required maxLength={254} defaultValue={state.email} />
          </Field>
          <Field label="পাসওয়ার্ড">
            <input className={inputCls} name="password" type="password" autoComplete="current-password" required maxLength={200} />
          </Field>
        </div>
        {message && <p role="alert" className="mt-4 text-sm text-red-400">{message}</p>}
        <Button type="submit" className="mt-6 h-11 w-full" disabled={pending}>
          {pending ? "লগইন হচ্ছে…" : "লগইন"}
        </Button>
        <p className="mt-4 text-center text-sm">
          <Link href="/login/forgot" className="text-zinc-400 underline-offset-4 hover:text-white hover:underline">
            পাসওয়ার্ড ভুলে গেছেন?
          </Link>
        </p>
        <p className="mt-3 text-center text-sm">
          <a className="text-brand underline-offset-4 hover:underline" href="/install">ফোনে অ্যাপ হিসেবে ইনস্টল করুন</a>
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
          <h1 className="mt-3 text-2xl font-bold text-white">আপনার ইমেইল দেখুন</h1>
          <p className="mt-2 text-sm text-zinc-400">
            এই ইমেইলটি অ্যাডমিনের হলে একটি রিসেট লিংক পাঠানো হয়েছে। এই একই ডিভাইস আর ব্রাউজারে লিংকটি খুলুন।
            আসতে এক মিনিট লাগতে পারে, Spam ফোল্ডারেও দেখুন।
          </p>
          <p className="mt-6 text-center text-sm">
            <Link href="/login" className="text-zinc-400 hover:text-white hover:underline">লগইনে ফিরে যান</Link>
          </p>
        </div>
      </LoginLayout>
    );
  }
  const message = state.error ?? (linkError ? "রিসেট লিংকটি ভুল বা মেয়াদ শেষ। নিচে নতুন লিংক চান।" : undefined);
  return (
    <LoginLayout>
      <form className="w-full max-w-sm" action={formAction}>
        <div className="mb-8 lg:hidden"><Logo /></div>
        <div className="mb-2 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand">
          <KeyRound className="h-5 w-5" />
        </div>
        <h1 className="mt-3 text-2xl font-bold text-white">পাসওয়ার্ড রিসেট করুন</h1>
        <p className="mt-1 text-sm text-zinc-400">নতুন পাসওয়ার্ড দেওয়ার জন্য আমরা আপনাকে একটি লিংক ইমেইল করব।</p>
        <div className="mt-8">
          <Field label="ইমেইল">
            <input className={inputCls} name="email" type="email" autoComplete="username" required maxLength={254} />
          </Field>
        </div>
        {message && <p role="alert" className="mt-4 text-sm text-red-400">{message}</p>}
        <Button type="submit" className="mt-6 h-11 w-full" disabled={pending}>
          {pending ? "পাঠানো হচ্ছে…" : "রিসেট লিংক পাঠান"}
        </Button>
        <p className="mt-4 text-center text-sm">
          <Link href="/login" className="text-zinc-400 hover:text-white hover:underline">লগইনে ফিরে যান</Link>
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
        <h1 className="mt-3 text-2xl font-bold text-white">নতুন পাসওয়ার্ড দিন</h1>
        <p className="mt-1 text-sm text-zinc-400">কমপক্ষে ১০ অক্ষর। কোথাও নিরাপদে লিখে রাখুন।</p>
        <div className="mt-8 space-y-4">
          <Field label="নতুন পাসওয়ার্ড">
            <input className={inputCls} name="password" type="password" autoComplete="new-password" required minLength={10} maxLength={200} />
          </Field>
          <Field label="আবার লিখুন">
            <input className={inputCls} name="confirm" type="password" autoComplete="new-password" required minLength={10} maxLength={200} />
          </Field>
        </div>
        {state.error && <p role="alert" className="mt-4 text-sm text-red-400">{state.error}</p>}
        <Button type="submit" className="mt-6 h-11 w-full" disabled={pending}>
          {pending ? "সেভ হচ্ছে…" : "সেভ করে লগইন করুন"}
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
      <h1 className="mt-3 text-2xl font-bold text-white">অ্যাডমিন লগইন</h1>
      <p className="mt-1 text-sm text-zinc-400">শুধু Next Digital-এর অ্যাডমিনরা লগইন করতে পারবেন।</p>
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
                প্রতিটি ক্লায়েন্টের Facebook ফলাফল, <span className="text-brand">একটি নিরাপদ লিংকে</span>।
              </h2>
              <p className="mt-5 max-w-md text-zinc-400">
                একবার Meta অ্যাড অ্যাকাউন্ট যুক্ত করুন। Next Digital ক্যাম্পেইনের তথ্য নিয়মিত আপডেট রাখে আর প্রতিটি
                ক্লায়েন্টকে শুধু তার নিজের ক্যাম্পেইনের একটি আলাদা রিপোর্ট দেয়।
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
          <Field label="ইমেইল">
            <input className={inputCls} type="email" defaultValue="admin@nextdigital.example" required />
          </Field>
          <Field label="পাসওয়ার্ড">
            <input className={inputCls} type="password" defaultValue="prototype" required />
          </Field>
        </div>
        <Button type="submit" className="mt-6 h-11 w-full" disabled={loading}>
          {loading ? "লগইন হচ্ছে…" : "লগইন"}
        </Button>
        <p className="mt-4 text-center text-xs text-zinc-500">
          নমুনা: যেকোনো ইমেইল আর পাসওয়ার্ড চলবে। আসল লগইন Supabase Auth দিয়ে হয়।
        </p>
      </form>
    </LoginLayout>
  );
}
