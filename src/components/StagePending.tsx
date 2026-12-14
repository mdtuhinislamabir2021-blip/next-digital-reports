import { Logo } from "@/components/ui/Logo";

/** Shown in production for admin pages that are not connected to real data yet. */
export function StagePending({ title }: { title: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <div>
        <h1 className="text-2xl font-bold text-white">{title}</h1>
        <p className="mt-2 max-w-md text-sm text-zinc-400">
          You are signed in as an admin. This page is being connected to the real database in the next stage.
        </p>
      </div>
      <form method="post" action="/auth/sign-out">
        <button type="submit" className="text-sm text-zinc-400 underline hover:text-white">Sign out</button>
      </form>
    </div>
  );
}
