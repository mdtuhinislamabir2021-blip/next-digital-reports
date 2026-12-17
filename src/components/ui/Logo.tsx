import Image from "next/image";

/**
 * Next Digital logo (white and red version for the dark site).
 * The original file is 1111 x 254 px.
 */
export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  if (compact) {
    return <Image src="/brand/icon.png" alt="Next Digital" width={32} height={32} className={"h-8 w-8 rounded-lg " + (className ?? "")} />;
  }
  return (
    <span className="inline-flex w-fit shrink-0">
      <Image
        src="/brand/next-digital-logo.png"
        alt="Next Digital"
        width={1111}
        height={254}
        priority
        className={"h-9 w-auto max-w-none sm:h-10 " + (className ?? "")}
      />
    </span>
  );
}
