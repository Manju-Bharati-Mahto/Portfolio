"use client";

import { ChartNoAxesCombined, Eye, EyeOff, MessagesSquare } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { colorThemeStyle, DEFAULT_COLOR_THEME } from "@/lib/demos/nerveseo-color-theme";
import { DemoLogins, emailProps, passwordProps, type SignIn } from "../../kit";
import auth from "./auth.module.css";
import styles from "./seo.module.css";
import { Wordmark } from "./shell/wordmark";
import { Button } from "./ui/button";
import { Callout } from "./ui/feedback";
import { Field, Input } from "./ui/input";

const link = "text-(--n-link) hover:underline";

/** The shared front door: one sign-in for the SEO and the CX workspace. */
export default function Login({ form, footer }: { form: SignIn; footer: ReactNode }) {
  const [show, setShow] = useState(false);
  const [note, setNote] = useState("");
  const say = (text: string) => () => setNote(text);
  return (
    <div className={cn(styles.root, "min-h-0 flex-1 overflow-y-auto")} style={colorThemeStyle(DEFAULT_COLOR_THEME) as CSSProperties}>
      <div className={auth.authShell}>
        <header className={auth.authHeader}>
          <Wordmark className="text-[25px]" />
          <span className="text-[13px] text-(--n-text-3)">SEO &amp; customer experience</span>
        </header>
        <main className={auth.authMain}>
          <div className={auth.authPanel}>
            <section className={auth.authFormCard} aria-label="Account access">
              <h1>Welcome back</h1>
              <p className="mt-1 mb-6 text-[14.5px] text-(--n-text-2)">Sign in to your Nerve Signal workspace.</p>
              <form onSubmit={form.submit} className="space-y-4">
                {form.error ? <Callout tone="critical">{form.error}</Callout> : note && <Callout tone="info">{note}</Callout>}
                <Field label="Work email" htmlFor="seo-email">
                  <Input id="seo-email" {...emailProps(form)} />
                </Field>
                <Field label="Password" htmlFor="seo-password">
                  <div className="relative">
                    <Input id="seo-password" {...passwordProps(form)} type={show ? "text" : "password"} className="pr-11" />
                    <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} className={cn(auth.eye, "absolute inset-y-0 right-0 flex w-11 items-center justify-center text-(--n-text-3) hover:text-(--n-text-2)")}>
                      {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </Field>
                <p className="-mt-2 text-right text-[13.5px]">
                  <button type="button" className={link} onClick={say("No emails are sent from this demo. Use one of the demo logins below.")}>Forgot password?</button>
                </p>
                <Button type="submit" variant="primary" size="lg" className="w-full">Sign in</Button>
                <p className="text-center text-[14px] text-(--n-text-2)">
                  New to Nerve Signal?{" "}
                  <button type="button" className={cn(link, "font-medium")} onClick={say("New accounts are off in this demo. Use one of the demo logins below.")}>Create an account</button>
                </p>
              </form>
              <div className={auth.narrow}><DemoLogins demo="nerveseo" form={form} /></div>
            </section>
            <aside className={auth.authStory}>
              <div>
                <h2>A clearer signal.<br />A better next move.</h2>
                <p className={auth.authIntro}>Understand your audience, join the conversation and grow your visibility. All from one workspace.</p>
                <DemoLogins demo="nerveseo" form={form} />
              </div>
              <div>
                <div className={auth.authFeature}>
                  <span className={auth.authFeatureIcon}><MessagesSquare size={22} strokeWidth={1.6} /></span>
                  <div><h3>Customer experience</h3><p>Conversations, social listening, publishing and insights, connected.</p></div>
                </div>
                <div className={auth.authFeature}>
                  <span className={auth.authFeatureIcon}><ChartNoAxesCombined size={22} strokeWidth={1.6} /></span>
                  <div><h3>Search &amp; visibility</h3><p>Keyword research, rankings, site audits, backlinks and competitive intelligence.</p></div>
                </div>
              </div>
            </aside>
          </div>
        </main>
        <div className={auth.authFooter}>{footer}</div>
      </div>
    </div>
  );
}
