import { portfolio } from "@/config/portfolio.data";
import { mediaUrl } from "@/store/useContent";

/** User tile with the glass frame. Uses your photo, or a classic silhouette. */
export function Avatar({ size = 64 }: { size?: number }) {
  return (
    <span
      className="block shrink-0 rounded-[7px] border border-black/60 bg-[linear-gradient(135deg,rgba(255,255,255,0.85),rgba(255,255,255,0.25)_45%,rgba(255,255,255,0.55))] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.7),0_2px_8px_rgba(0,0,0,0.5)]"
      style={{ width: size, height: size, padding: Math.max(5, size * 0.08) }}
    >
      <span className="relative block h-full w-full overflow-hidden rounded-[2px] border border-black/50">
        {portfolio.avatar ? (
          // Any size or format may be dropped into /public, so no build-time optimisation.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={mediaUrl(portfolio.avatar)} alt={portfolio.name} className="h-full w-full object-cover" />
        ) : (
          <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
            <defs>
              <radialGradient id="av-b" cx=".5" cy=".2" r="1">
                <stop offset="0" stopColor="#bdeaff" />
                <stop offset=".6" stopColor="#3f9ad6" />
                <stop offset="1" stopColor="#155a97" />
              </radialGradient>
            </defs>
            <path d="M0 0h48v48H0z" fill="url(#av-b)" />
            <circle cx="24" cy="19" r="9" fill="#fff" fillOpacity=".92" />
            <path d="M6 48c0-13 8-19 18-19s18 6 18 19z" fill="#fff" fillOpacity=".92" />
          </svg>
        )}
      </span>
    </span>
  );
}
