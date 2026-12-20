import { Icon } from "@/components/os/Icons";
import type { AppProps } from "@/config/apps.registry";
import { useWindowStore } from "@/store/useWindowStore";

export default function DialogApp({ windowId, dialog }: AppProps) {
  if (!dialog) return null;
  const { kind, heading, message, buttons } = dialog;
  return (
    <div className="flex h-full flex-col">
      <div className="scroll flex min-h-0 flex-1 gap-3 p-4">
        <Icon name={kind} size={36} className="shrink-0" />
        <div>
          <p className="text-[15px] leading-snug text-heading">{heading}</p>
          <p className="mt-1.5">{message}</p>
        </div>
      </div>
      <div className="flex shrink-0 justify-end gap-2 border-t border-[#dfdfdf] bg-[#f0f0f0] px-3 py-2">
        {buttons.map((b, i) => (
          <button
            key={b.label}
            autoFocus={i === 0}
            className={`btn ${i === 0 ? "btn-default" : ""}`}
            onClick={() => {
              useWindowStore.getState().close(windowId);
              b.action?.();
            }}
          >
            {b.label}
          </button>
        ))}
      </div>
    </div>
  );
}
