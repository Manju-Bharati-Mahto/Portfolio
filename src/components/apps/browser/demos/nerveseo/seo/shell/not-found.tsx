import { Link } from "../router";

export function NotFound() {
  return (
    <div className="flex min-h-80 flex-col items-center justify-center gap-2 text-center">
      <div className="text-[41px] font-semibold text-(--n-text-3)">404</div>
      <p className="text-(--n-text-2)">This page does not exist.</p>
      <Link href="/dashboard" className="text-(--n-link) hover:underline">
        Go to dashboard
      </Link>
    </div>
  );
}
