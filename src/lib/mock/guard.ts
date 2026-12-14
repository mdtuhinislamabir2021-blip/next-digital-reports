/**
 * Mock data guard.
 *
 * Mock data exists ONLY for the stage-1 UI prototype. It must never be used in
 * production. Any production build that imports mock data will throw at load
 * time unless NEXT_PUBLIC_PROTOTYPE_MODE is explicitly "true" (which is only
 * set for the prototype preview build, never on the production Vercel project).
 */
export const PROTOTYPE_MODE =
  process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_PROTOTYPE_MODE === "true";

export function assertPrototype(): void {
  if (!PROTOTYPE_MODE) {
    throw new Error(
      "Mock data was imported in a production build. Mock data is for the prototype only.",
    );
  }
}
