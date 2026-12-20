import { Icon } from "@/components/os/Icons";

/** Your image if there is one, otherwise the app's icon. */
export function Picture({ src, size, fallback }: { src?: string; size: number; fallback: "project" | "pictures" }) {
  if (!src) return <Icon name={fallback} size={size} />;
  return (
    // Any size or format may be dropped into /public, so no build-time optimisation.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={size} height={size} loading="lazy" className="border border-[#a9b4c0] bg-white object-cover p-[2px] shadow-[1px_1px_3px_rgba(0,0,0,0.3)]" style={{ width: size, height: size }} />
  );
}
