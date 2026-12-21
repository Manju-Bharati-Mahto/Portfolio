"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { Profile } from "@/lib/demos/finclusion";
import { Icon, Popup, type IconName } from "./parts";
import { pretend } from "./store";

type Info = "home" | "expense" | "services" | "about";
const titles: Record<Info, string> = { home: "Welcome to Finclusion", expense: "Expense Management", services: "Our Services", about: "About Finclusion" };
const box = "bg-[#111] p-4 rounded-lg border border-[#333]";
const green = "bg-[#00BF63] text-black px-4 py-2 rounded font-medium hover:bg-[#00a755]";

const homeCards: [IconName, string, string][] = [
  ["bars", "Dashboard", "View your financial overview at a glance with our intuitive dashboard."],
  ["coin", "Budget Planning", "Set and track your budget to reach your financial goals."],
  ["up", "Insights & Analytics", "Gain powerful insights into your spending habits and patterns."],
  ["clock", "Reminders", "Never miss a payment with our smart reminder system."],
];
const expenseCards = [
  ["Expense Tracking", "Add, edit, and categorize your expenses with our intuitive interface."],
  ["Budget Management", "Set monthly budgets and track your progress throughout the month."],
  ["Category Analysis", "Understand where your money goes with detailed category breakdowns."],
  ["Trend Monitoring", "Track spending trends over time to identify areas for improvement."],
];
const services: [IconName, string, string][] = [
  ["clipboard", "Financial Planning", "Comprehensive planning tailored to your specific financial goals and life stage."],
  ["coin", "Investment Advisory", "Expert guidance on investment strategies to maximize returns and minimize risk."],
  ["shield", "Insurance Planning", "Protect your assets and loved ones with appropriate insurance coverage."],
  ["bank", "Tax Planning", "Optimize your tax strategy to minimize liabilities and maximize savings."],
];

const Badge = ({ icon, small }: { icon: IconName; small?: boolean }) => <div className={cn("mr-3 flex shrink-0 items-center justify-center rounded-full bg-[#00BF63]", small ? "h-8 w-8" : "h-10 w-10")}><Icon name={icon} className={small ? "h-4 w-4 text-black" : "h-5 w-5 text-black"} /></div>;

const Home = ({ close }: { close: () => void }) => (
  <div className="space-y-6 text-[#aaa]">
    <p className="text-lg">Welcome to Finclusion, your personal finance management solution! Track your expenses, manage your budget, and achieve your financial goals.</p>
    <div className="mt-4 grid grid-cols-1 gap-6 @3xl:grid-cols-2">
      {homeCards.map(([icon, title, text]) => <div key={title} className={box}><div className="mb-2 flex items-center"><Badge icon={icon} small /><h3 className="font-bold text-white">{title}</h3></div><p>{text}</p></div>)}
    </div>
    <div className="mt-4 flex justify-end"><button onClick={close} className={green}>Get Started</button></div>
  </div>
);
const Expense = ({ close }: { close: () => void }) => (
  <div className="space-y-4 text-[#aaa]">
    <p>Track and manage your expenses efficiently with our powerful tools. Categorize your transactions, set budgets, and visualize your spending patterns.</p>
    <div className="mt-4 rounded-lg border border-[#333] bg-[#111] p-4">
      <h3 className="mb-3 text-xl font-bold text-white">Key Features</h3>
      <ul className="space-y-2">
        {["Real-time expense tracking with custom categories", "Advanced analytics and reports with visual charts", "Monthly spending insights and budget comparison", "Custom alerts for unusual spending patterns"].map((t) => <li key={t} className="flex items-start"><Icon name="check" className="mr-2 mt-0.5 h-5 w-5 text-[#00BF63]" /><span>{t}</span></li>)}
      </ul>
    </div>
    <div className="mt-4 grid grid-cols-1 gap-4 @3xl:grid-cols-2">{expenseCards.map(([title, text]) => <div key={title} className={box}><h4 className="mb-2 font-bold text-white">{title}</h4><p className="text-sm">{text}</p></div>)}</div>
    <div className="mt-4 flex justify-end"><button onClick={close} className={green}>Manage Expenses</button></div>
  </div>
);
const Services = () => (
  <div className="space-y-4 text-[#aaa]">
    <p>Our comprehensive suite of financial services is designed to help you achieve financial wellness through informed decisions and personalized guidance.</p>
    <div className="mt-4 grid grid-cols-1 gap-4 @3xl:grid-cols-2">
      {services.map(([icon, title, text]) => (
        <div key={title} className={box}>
          <div className="mb-2 flex items-center"><Badge icon={icon} /><h3 className="font-bold text-white">{title}</h3></div>
          <p>{text}</p>
          <button onClick={() => pretend(`The ${title} page is not written yet, in the real app too.`)} className="mt-3 flex items-center text-sm font-medium text-[#00BF63]">Learn More<Icon name="arrow" className="ml-1 h-4 w-4" /></button>
        </div>
      ))}
    </div>
    <div className="mt-4 rounded-lg border border-[#222] bg-[#111] p-4">
      <h3 className="mb-2 font-bold text-white">Schedule a Consultation</h3>
      <p className="mb-3 text-sm">Speak with our financial experts to discuss your financial goals and challenges.</p>
      <div className="flex justify-end"><button onClick={() => pretend("Booking is not connected in this demo, so no appointment was made.")} className="rounded bg-[#00BF63] px-3 py-1.5 text-sm font-medium text-black">Book Appointment</button></div>
    </div>
  </div>
);
const About = () => (
  <div className="space-y-4 text-[#888888]">
    <p>Finclusion was founded in 2024 with a vision to revolutionize personal finance management. Our journey began when we recognized the need for a more intuitive and user-friendly way to track and manage personal finances.</p>
    <div><h3 className="mb-2 text-xl font-bold text-white">Our Mission</h3><p>To empower individuals with the tools and insights they need to make informed financial decisions and achieve their financial goals.</p></div>
    <div>
      <h3 className="mb-2 text-xl font-bold text-white">Features We Provide</h3>
      <ul className="list-inside list-disc space-y-2">
        {["Real-time transaction tracking and categorization", "Intuitive expense and income management", "Visual representation of spending patterns", "Secure data management and privacy protection", "Customizable categories and tags", "Easy-to-use interface with dark mode support", "Transaction history with search and filter capabilities", "Responsive design for all devices"].map((t) => <li key={t}>{t}</li>)}
      </ul>
    </div>
    <div><h3 className="mb-2 text-xl font-bold text-white">Our Commitment</h3><p>We are committed to continuously improving our platform and adding new features based on user feedback. Our goal is to make personal finance management accessible, efficient, and enjoyable for everyone.</p></div>
    <div className={box}>
      <h3 className="mb-2 text-xl font-bold text-white">Contact Us</h3>
      <div className="grid grid-cols-1 gap-4 @3xl:grid-cols-2">
        {[["Email", "support@finclusion.demo"], ["Phone", "Not shown in this demo"]].map(([h, t]) => <div key={h}><h4 className="mb-1 font-medium text-white">{h}</h4><p className="text-[#00BF63]">{t}</p></div>)}
        {[["Address", "Bengaluru, Karnataka, India"], ["Hours", "Monday-Friday: 9am-6pm IST"]].map(([h, t]) => <div key={h}><h4 className="mb-1 font-medium text-white">{h}</h4><p>{t}</p></div>)}
      </div>
    </div>
  </div>
);

export const niceDate = (date: string) => date.split("-").reverse().join("/");

export function Header({ profile, onCourses, onEditProfile, onSignUp, onSignOut }: { profile?: Profile; onCourses: () => void; onEditProfile?: () => void; onSignUp?: () => void; onSignOut?: () => void }) {
  const [info, setInfo] = useState<Info | null>(null);
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !menu.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  const close = () => setInfo(null);
  const nav = (label: string, to: Info | null) => (
    <button key={label} onClick={() => { setOpen(false); if (to) setInfo(to); else onCourses(); }} className={cn("nav-button text-base font-medium", to && info === to ? "active" : "text-white")}>{label}</button>
  );
  const pick = (act?: () => void) => () => { setOpen(false); act?.(); };
  const entry = "block w-full px-4 py-2.5 text-left text-sm text-[#aaa] hover:bg-[#222] hover:text-white";
  return (
    <header className="header-footer-bg shrink-0 px-4 py-2 shadow-sm">
      <div className="flex w-full items-center justify-between gap-x-4 @max-3xl:flex-wrap @3xl:h-[60px]">
        <span className="font-league text-4xl font-bold lowercase text-[#00BF63]">finclusion.</span>
        <div className="contents items-center justify-between space-x-6 @3xl:flex">
          <nav aria-label="Finclusion" className="flex items-center @max-3xl:order-last @max-3xl:w-full @max-3xl:justify-between @max-3xl:py-2 @3xl:space-x-10">
            {nav("Home", "home")}{nav("Expense", "expense")}{nav("Courses", null)}{nav("Services", "services")}{nav("About Us", "about")}
          </nav>
          <div ref={menu} className="relative z-10 flex items-center" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
            {!profile && <button onClick={onSignUp} className="rounded bg-[#00BF63] px-4 py-2 text-sm font-medium text-black hover:bg-[#00a755]">Sign Up</button>}
            {profile && (
              <>
                <button aria-label="Account menu" aria-expanded={open} onClick={() => setOpen(!open)} className={cn("profile-icon flex h-10 w-10 items-center justify-center overflow-hidden rounded-full", profile.image ? "has-image" : "bg-[#00BF63]")}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- a picture the visitor just picked, never uploaded */}
                  {profile.image ? <img src={profile.image} alt="" className="h-full w-full object-cover" /> : <Icon name="person" className="h-5 w-5 text-black" />}
                </button>
                {open && (
                  <div className="profile-menu absolute right-0 top-full z-50 mt-2 w-56 rounded-md py-1.5 shadow-lg">
                    <div className="border-b border-[#333] px-4 py-2.5">
                      <p className="text-sm font-medium text-white">{profile.name}</p>
                      <p className="truncate text-xs text-[#aaa]">{profile.email}</p>
                      {profile.dateOfBirth && <p className="mt-1 text-xs text-[#aaa]">DOB: {niceDate(profile.dateOfBirth)}</p>}
                      {profile.panId && <p className="mt-1 text-xs text-[#00BF63]">PAN ID: {profile.panId}</p>}
                    </div>
                    <button className={entry} onClick={pick(onEditProfile)}>Update Profile</button>
                    <button className={entry} onClick={pick(() => pretend("Settings has no page yet, in the real app too."))}>Settings</button>
                    <button className={entry} onClick={pick(() => pretend("Help has no page yet, in the real app too."))}>Help</button>
                    <div className="my-1 border-t border-[#333]" />
                    <button className="block w-full px-4 py-2.5 text-left text-sm text-[#f87171] hover:bg-[#222]" onClick={pick(onSignOut)}>Sign Out</button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      {info && (
        <Popup title={titles[info]} width={700} className="max-h-[80%]" onClose={close}>
          {info === "home" ? <Home close={close} /> : info === "expense" ? <Expense close={close} /> : info === "services" ? <Services /> : <About />}
        </Popup>
      )}
    </header>
  );
}

const columns: [string, string[]][] = [
  ["Partner with Us", ["Become a Partner", "Partner Benefits", "Success Stories"]],
  ["Customer Care", ["Contact Us", "FAQs", "Support"]],
  ["Services", ["Financial Planning", "Investment Solutions", "Insurance", "Banking"]],
  ["Financial Literacy", ["Blog", "Resources", "Workshops", "Financial Calculators"]],
];
const social = [
  ["Instagram", "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.280.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.780-6.979-6.980-1.281-.059-1.690-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.790-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.210-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.440s.645 1.440 1.441 1.440c.795 0 1.439-.645 1.439-1.440s-.644-1.440-1.439-1.440z"],
  ["Facebook", "M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z"],
  ["Twitter", "M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.290 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.890-.693.188-1.452.232-2.224.084.626 1.956 2.444 3.379 4.600 3.419-2.070 1.623-4.678 2.348-7.290 2.040 2.179 1.397 4.768 2.212 7.548 2.212 9.142 0 14.307-7.721 13.995-14.646.962-.695 1.797-1.562 2.457-2.549z"],
];
const footLink = "text-[var(--text-secondary)] hover:text-[var(--text-primary)]";
export const Footer = () => (
  <footer className="header-footer-bg shrink-0 py-4">
    <div className="footer-container px-4">
      <div className="mb-4 grid grid-cols-2 gap-4 @3xl:grid-cols-4">
        {columns.map(([title, links]) => (
          <div key={title}>
            <h3 className="mb-2 text-base font-bold text-[var(--text-primary)]">{title}</h3>
            <ul className="space-y-1">{links.map((l) => <li key={l}><button className={cn("text-sm", footLink)} onClick={() => pretend(`${l} has no page yet, in the real app too.`)}>{l}</button></li>)}</ul>
          </div>
        ))}
      </div>
      <div className="border-t border-[var(--border-color)] pt-4">
        <div className="flex flex-col items-center justify-between @3xl:flex-row">
          <span className="font-league mb-2 text-2xl font-bold lowercase text-[#00BF63] @3xl:mb-0">finclusion.</span>
          <p className="mb-2 text-center text-sm text-[var(--text-secondary)] @3xl:mb-0">&copy; {new Date().getFullYear()} Finclusion. All rights reserved.</p>
          <div className="flex space-x-4">
            {social.map(([name, d]) => <button key={name} aria-label={name} className={footLink} onClick={() => pretend(`Finclusion has no ${name} page. This button does nothing in the real app either.`)}><svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg></button>)}
          </div>
        </div>
      </div>
    </div>
  </footer>
);
