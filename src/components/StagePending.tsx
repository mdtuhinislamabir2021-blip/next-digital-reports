import { Logo } from "@/components/ui/Logo";

/** Shown in production for admin pages that are not connected to real data yet. */
export function StagePending({ title }: { title: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <div>
        <h1 className="text-2xl font-bold text-white">{title}</h1>
        <p className="mt-2 max-w-md text-sm text-zinc-400">
          আপনি অ্যাডমিন হিসেবে লগইন আছেন। এই পেজটি পরের ধাপে আসল ডাটাবেসের সাথে যুক্ত হবে।
        </p>
      </div>
      <form method="post" action="/auth/sign-out">
        <button type="submit" className="text-sm text-zinc-400 underline hover:text-white">লগআউট</button>
      </form>
    </div>
  );
}
