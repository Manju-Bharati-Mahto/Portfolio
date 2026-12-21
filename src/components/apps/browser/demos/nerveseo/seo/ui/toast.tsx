import { CheckCircle2, Info, TriangleAlert, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

export type ToastTone = "good" | "info" | "warning" | "critical";
interface Item {
  id: number;
  text: string;
  tone: ToastTone;
  leaving: boolean;
}

const listeners = new Set<(t: { text: string; tone: ToastTone }) => void>();
/** A short message at the top right. The last three stay up. */
export function toast(text: string, tone: ToastTone = "good") {
  if (!text) return;
  for (const l of listeners) l({ text, tone });
}

let seq = 0;
const FADE_MS = 300;
const ICON = { good: CheckCircle2, info: Info, warning: TriangleAlert, critical: XCircle } as const;
const TONE = { good: "text-(--n-good-ink)", info: "text-(--n-link)", warning: "text-(--n-warning-ink)", critical: "text-(--n-critical-ink)" } as const;

export function Toaster() {
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => {
    const add = ({ text, tone }: { text: string; tone: ToastTone }) => {
      const id = ++seq;
      // Long messages need longer to read than the real app's 1.5 seconds
      const show = Math.max(tone === "good" ? 1500 : 3000, text.length * 55);
      setItems((xs) => [...xs.filter((x) => x.text !== text).slice(-2), { id, text, tone, leaving: false }]);
      setTimeout(() => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, leaving: true } : x))), show);
      setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), show + FADE_MS);
    };
    listeners.add(add);
    return () => {
      listeners.delete(add);
    };
  }, []);
  return (
    <div aria-live="polite" role="status" className="pointer-events-none absolute top-[84px] right-4 z-[70] flex w-[min(22rem,calc(100%-2rem))] flex-col items-end gap-2">
      {items.map((t) => {
        const Icon = ICON[t.tone];
        return (
          <div key={t.id} className={cn("flex max-w-full items-center gap-2 rounded-lg border border-(--n-border) bg-(--n-surface) px-3.5 py-2.5 text-[14px] font-medium text-(--n-text) shadow-(--n-shadow-md) transition-all duration-300", t.leaving ? "translate-x-2 opacity-0" : "opacity-100")}>
            <Icon className={cn("h-4 w-4 shrink-0", TONE[t.tone])} aria-hidden />
            <span className="min-w-0 break-words">{t.text}</span>
          </div>
        );
      })}
    </div>
  );
}
