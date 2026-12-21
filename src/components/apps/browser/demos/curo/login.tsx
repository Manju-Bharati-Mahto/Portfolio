import { useState, type ReactNode } from "react";
import { DemoLogins, emailProps, passwordProps, type SignIn } from "../kit";
import { cn } from "@/lib/cn";
import s from "./curo.module.css";
import { Icon, type IconName } from "./icons";
import { Phone, Stage } from "./phone";
import { say } from "./store";
import { C, Filled, IconButton, Outlined } from "./ui";

export const Wordmark = ({ size = 30 }: { size?: number }) => <span className={s.brand} style={{ fontSize: size }}>CURO</span>;

const Line = ({ id, label, icon, full, end, children }: { id: string; label: string; icon: IconName; full: boolean; end?: ReactNode; children: ReactNode }) => (
  <div className={s.box} data-icon data-up={full}><span className="grid w-12 shrink-0 place-items-center text-[#504539]"><Icon name={icon} /></span><label htmlFor={id} className={s.name}>{label}</label>{children}{end}</div>
);
const look = "min-w-0 flex-1 bg-transparent py-[13px] pr-3 text-[16px] text-[#1d1b20]";

const Hint = () => (
  <p className="text-[14px] leading-relaxed text-[#57493f]">
    The logins share the same rides. Sign in as the <b>Passenger</b> to find a ride to campus and ask for a seat with Priya. Then sign in as the <b>Driver</b>, who is Priya: accept the request and press <b>On my way</b> in the live trip. Go back to the Passenger to follow the car on the map, chat, and rate the trip when it ends. The <b>Transport admin</b> sees the whole staff and can send everyone an announcement.
  </p>
);

export function Login({ form }: { form: SignIn }) {
  const [shown, setShown] = useState(false);
  return (
    <Stage
      side={
        <div className="max-w-[360px] text-[#3e2723]">
          <p className="mb-3"><Wordmark size={34} /></p>
          <Hint />
          <DemoLogins demo="curo" form={form} />
        </div>
      }
    >
      <Phone lift={0}>
        <div className={cn("h-full overflow-y-auto bg-[#fffbeb] px-6 py-6", s.body)}>
          <form className="flex min-h-full flex-col justify-center" onSubmit={form.submit}>
            {/* eslint-disable-next-line @next/next/no-img-element -- one small local picture that needs no resizing */}
            <img src="/demos/curo/logo.png" alt="CURO" width={100} height={100} className="mx-auto rounded-[22px]" />
            <p className="mb-6 mt-1.5 text-center text-[15px] text-[#78716c]">Smart commute for Riverside University staff</p>
            <Line id="curo-email" label="RU email" icon="email" full={!!form.email}><input id="curo-email" className={look} {...emailProps(form)} /></Line>
            <span className="h-3 shrink-0" />
            <Line id="curo-password" label="Password" icon="lock" full={!!form.password} end={<IconButton icon={shown ? "visible" : "hidden"} label={shown ? "Hide password" : "Show password"} className="mr-1" onClick={() => setShown(!shown)} />}><input id="curo-password" className={look} {...passwordProps(form)} type={shown ? "text" : "password"} /></Line>
            <Filled type="submit" className="mt-4">Sign in</Filled>
            {form.error && <p role="alert" className="mt-3 text-center text-[13px]" style={{ color: C.bad }}>{form.error}</p>}
            <div className="@3xl:hidden"><DemoLogins demo="curo" form={form} /><details className="mt-3 text-[13px]"><summary className="cursor-[var(--hand)] font-semibold text-[#92400e]">How the logins work together</summary><div className="mt-2"><Hint /></div></details></div>
            <div className="my-5 flex items-center gap-3 text-[13px] text-[#78716c]"><span className="h-px flex-1 bg-[#f1e5c0]" />or<span className="h-px flex-1 bg-[#f1e5c0]" /></div>
            <Outlined onClick={() => say("Google sign-in is switched off in this demo. Use one of the demo logins.")}><Icon name="google" size={28} />Continue with Google</Outlined>
            <p className="mt-6 text-center text-[12px] text-[#78716c]">By continuing you agree to RU&apos;s acceptable use policy.</p>
          </form>
        </div>
      </Phone>
    </Stage>
  );
}
