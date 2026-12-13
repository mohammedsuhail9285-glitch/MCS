import { cn } from "@/lib/utils";

export function Badge({
  children,
  className,
  tone = "neutral",
}: {
  children: React.ReactNode;
  className?: string;
  tone?: "neutral" | "lime" | "flame" | "dark" | "success";
}) {
  const tones = {
    neutral: "bg-ink/[0.06] text-ink-700",
    lime: "bg-lime text-ink",
    flame: "bg-flame text-white",
    dark: "bg-ink text-paper",
    success: "bg-emerald-100 text-emerald-800",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
