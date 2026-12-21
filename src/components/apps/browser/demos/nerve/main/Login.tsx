"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { DemoLogins, emailProps, passwordProps, type SignIn } from "../../kit";
import css from "./nerve.module.css";
import { Logo } from "./shell/Logo";
import { ModeToggle } from "./shell/ThemeModal";
import { paint, useLook } from "./shell/theme";
import { L, cx } from "./ui";

/** The one sign-in screen both halves of Nerve use. */
export default function Login({ form }: { form: SignIn }) {
  const { primary, resolved } = useLook();
  const [shown, setShown] = useState(false);
  return (
    <div data-mode={resolved} style={paint(primary, resolved === "dark")} className={cx(css.root, "relative flex min-h-0 flex-1 flex-col overflow-y-auto !bg-(--nv-canvas) text-(--nv-ink)")}>
      <div className="absolute right-3 top-3 z-10 @2xl:right-4 @2xl:top-4"><ModeToggle /></div>
      <main className="flex flex-1 shrink-0 items-center justify-center px-4 py-10 @3xl:py-8">
        <div className="nerve-page-in grid w-full max-w-[400px] justify-items-center gap-x-10 @3xl:max-w-[860px] @3xl:grid-cols-[400px_1fr] @3xl:items-start">
          <Logo className="mb-7 w-[170px] max-w-full @2xl:w-[200px] @3xl:col-span-2" />
          <section className={cx(L.card, "w-full p-6 @2xl:p-7")}>
            <div className="text-center">
              <h1 className={L.greeting}>Welcome back</h1>
              <p className={L.pageSub}>Sign in to your workspace</p>
            </div>
            <form onSubmit={form.submit} className="mt-5 space-y-4">
              <label className="block"><span className={L.label}>Email</span><input className={L.input} placeholder="you@nerve.demo" {...emailProps(form)} /></label>
              <div className="relative">
                <label className="block"><span className={L.label}>Password</span><input className={cx(L.input, "pr-10")} {...passwordProps(form)} type={shown ? "text" : "password"} /></label>
                <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? "Hide password" : "Show password"} className="absolute bottom-0 right-0 grid h-9 w-10 place-items-center text-(--nv-faint) hover:text-(--nv-ink)">{shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
              </div>
              {form.error && <p role="alert" className="rounded-[6px] border border-(--nv-fecaca) bg-(--nv-fef2f2) px-3 py-2 text-[12px] text-(--nv-b91c1c)">{form.error}</p>}
              <button type="submit" className={cx(L.btn, L.btnPrimary, "w-full")}>Sign in</button>
            </form>
          </section>
          <div className="w-full @3xl:-mt-5"><DemoLogins demo="nerve" form={form} /></div>
        </div>
      </main>
      <footer className="flex min-h-10 shrink-0 items-center justify-center px-4 text-center text-[11px] text-(--nv-sub)">© {new Date().getFullYear()} Riverside University · Access is granted by your Super Admin.</footer>
    </div>
  );
}
