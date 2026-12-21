"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { MAX_REMINDERS, daysUntil, dueText, overBudget, panelCategories, pastMonths, payReminder, short, spending, type MonthSpend, type Reminder, type Transaction } from "@/lib/demos/finclusion";
import { today } from "../session";
import { Footer, Header, niceDate } from "./Header";
import { HistoryPopup } from "./History";
import { CategoryIcon, Icon, Ring } from "./parts";
import { CategoryForm, Courses, MonthPopup, PaidHistory, ProfileForm, ReminderForm, TransactionForm } from "./popups";
import { pretend, useFin } from "./store";

const { change, say } = useFin.getState();

type Open =
  | { kind: "transaction"; edit?: Transaction }
  | { kind: "reminder"; edit?: Reminder }
  | { kind: "month"; month: MonthSpend }
  | { kind: "category" | "courses" | "paid" | "history" | "profile" };

const Dot = ({ color, children }: { color: string; children: ReactNode }) => <p className="flex items-center"><span className="mr-2 h-2 w-2 shrink-0 rounded-full" style={{ background: color }} /><span>{children}</span></p>;

function Money() {
  const data = useFin((s) => s.data);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const now = new Date();
  const month = spending(data.transactions, data.custom, today().slice(0, 7));
  const over = overBudget(month.total, data.budget);
  return (
    <div className="upper-left-bottom">
      <h2 className="mb-2 text-lg font-bold text-white">Spending Analysis</h2>
      <div className="flex min-h-0 flex-1">
        <div className="chart-container flex-col items-center gap-3 pr-3">
          <p className="whitespace-nowrap pt-1 text-[20px] font-bold text-white">{now.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</p>
          <div className="flex min-h-0 w-full flex-1 items-center justify-center @max-3xl:h-[180px] @max-3xl:flex-none">
            {month.shares.length ? <Ring label={`Spending in ${month.name}`} hole={0.6} format={(n) => `₹${n.toLocaleString("en-IN")}`} slices={month.shares.map((s) => ({ name: s.name, value: s.amount, color: s.color }))} /> : <p className="text-center text-xs text-[#888]">Nothing spent yet this month</p>}
          </div>
          {over > 0 && <div className="rounded border border-[#333] bg-[#111] px-2 py-1 text-center text-xs shadow-lg"><span className="text-white">Budget exceeded by </span><span className="font-bold text-[#00FF00]">{over}%</span></div>}
        </div>
        <div className="spending-insights flex w-1/2 flex-col justify-start pl-4">
          <h3 className="mb-2 text-lg font-bold text-white">Set Budget</h3>
          {editing ? (
            <form
              className="mb-3 flex flex-col space-y-2 rounded border border-[#333] bg-[#111] p-2"
              onSubmit={(e) => {
                e.preventDefault();
                change((d) => ({ ...d, budget: Number(text) }));
                setEditing(false);
              }}
            >
              <div className="flex items-center">
                <span className="mr-2 text-xs text-white">₹</span>
                <input autoFocus type="number" inputMode="numeric" min={1} required value={text} onChange={(e) => setText(e.target.value)} aria-label="Monthly budget" className="w-24 min-w-0 grow rounded border border-[#333] bg-[#222] p-1 text-xs text-white" placeholder="Enter budget amount" />
              </div>
              <button className="w-full rounded bg-[#00BF63] px-2 py-1 text-xs text-black">Set Budget</button>
            </form>
          ) : (
            <div className="mb-3 flex flex-col space-y-2 rounded border border-[#333] bg-[#111] p-2">
              <div className="flex items-center"><span className="mr-1 text-xs text-white">Current Monthly Budget:</span><span className="text-xs font-medium text-[#00BF63]">₹{short(data.budget)}</span></div>
              <button onClick={() => { setText(String(data.budget)); setEditing(true); }} className="w-full rounded bg-[#333] px-2 py-1 text-xs text-white hover:bg-[#00BF63]">Edit</button>
            </div>
          )}
          <h3 className="mb-1 text-lg font-bold text-white">Insights</h3>
          <div className="space-y-1 text-xs text-[#cccccc]">
            <Dot color="#3b82f6">Top category: <span className="font-medium capitalize text-white">{month.shares[0]?.name ?? "None"}</span></Dot>
            <Dot color="#00BF63">Total spent: <span className="font-medium text-white">₹{short(month.total)}</span></Dot>
            <Dot color="#ef4444">Categories: <span className="font-medium text-white">{month.shares.length}</span></Dot>
          </div>
        </div>
      </div>
    </div>
  );
}

function ReminderRow({ reminder: r, onEdit }: { reminder: Reminder; onEdit: () => void }) {
  const email = useFin((s) => s.data.profile.email);
  const days = daysUntil(r.date, today());
  const due = dueText(days);
  const small = { fontSize: "calc(0.63 * var(--rem))" };
  const medium = { fontSize: "calc(0.72 * var(--rem))" };
  return (
    <div className="reminder-item flex items-center rounded-md border border-[#222] bg-[#111] p-1.5">
      <div className="mr-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#222]"><Icon name="clock" className="h-3 w-3" stroke={due ? "#960018" : "#00BF63"} /></div>
      <button type="button" className="min-w-0 grow text-left" aria-label={`Edit ${r.title}`} onClick={onEdit}>
        <span className="block truncate font-medium text-white" style={medium}>{r.title}</span>
        <span className="block truncate text-[#aaa]" style={small}>{due ? <span className="font-bold" style={{ color: days === 0 ? "#ff5c72" : "#D9534F" }}>{due}</span> : r.description}</span>
      </button>
      <div className="flex shrink-0 items-end gap-1">
        <button type="button" onClick={() => change((d) => payReminder(d, r.id, today()), `Reminder "${r.title}" marked as paid and moved to history.`)} className="rounded bg-[#00BF63] px-2 py-0.5 text-center font-medium text-black" style={small} title="Mark as paid and remove reminder">Paid</button>
        <div className="flex flex-col items-end">
          {r.amount > 0 && <span className="font-bold text-[#00BF63]" style={medium}>₹{r.amount}</span>}
          <span className={cn("rounded px-1.5 py-0.5 font-medium text-white", days === 0 ? "bg-[#960018]" : due ? "bg-[#D9534F]" : "bg-[#555]")} style={small}>{r.date}</span>
        </div>
        <div className="flex items-center">
          <button type="button" onClick={() => pretend(`The real app opens your mail app here, with a payment reminder addressed to ${email}. Nothing was sent.`)} className="p-1 @max-3xl:p-2 text-[#aaa] hover:text-[#00BF63]" aria-label={`Send an email reminder for ${r.title}`} title="Send email reminder"><Icon name="mail" className="h-3 w-3" /></button>
          <button type="button" onClick={onEdit} className="p-1 @max-3xl:p-2 text-[#aaa]" aria-label={`Change ${r.title}`} title="Edit reminder"><Icon name="pencil" className="h-3 w-3" /></button>
          <button type="button" onClick={() => change((d) => ({ ...d, reminders: d.reminders.filter((x) => x.id !== r.id) }))} className="p-1 @max-3xl:p-2 text-[#aaa] opacity-60 hover:opacity-100" aria-label={`Delete ${r.title}`} title="Delete reminder"><Icon name="close" className="h-3 w-3" /></button>
        </div>
      </div>
    </div>
  );
}

export function Dashboard({ signOut }: { signOut: () => void }) {
  const data = useFin((s) => s.data);
  const [open, setOpen] = useState<Open | null>(null);
  const close = () => setOpen(null);
  const { profile } = data;
  const small = { fontSize: "calc(0.88 * var(--rem))" };
  const half = "rounded-lg border border-[#222] bg-[#0a0a0a] p-4 pb-2";
  const red = "flex items-center rounded border border-red-700 bg-red-600 text-xs text-white transition-colors duration-150 hover:bg-red-700";
  return (
    <>
      <div className="dark-theme custom-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto bg-black">
        <Header profile={profile} onCourses={() => setOpen({ kind: "courses" })} onEditProfile={() => setOpen({ kind: "profile" })} onSignOut={signOut} />
        <main className="board shrink-0 bg-black p-4">
          <div className="flex h-full gap-4 @max-3xl:flex-col">
            <div className="left-section-adjusted flex h-full flex-col gap-4">
              <div className="pitch-black-card shrink-0 rounded-lg p-4 @3xl:h-[18%]">
                <div className="flex items-start justify-between">
                  <div className="flex min-w-0 flex-col space-y-1">
                    <h2 className="truncate text-2xl font-bold text-[#00BF63]">{profile.name || "Welcome User"}</h2>
                    {profile.dateOfBirth && <p className="text-sm text-white">DOB: {niceDate(profile.dateOfBirth)}</p>}
                    {profile.panId && <p className="text-sm font-bold text-white">PAN ID: <span className="text-[#00BF63]">{profile.panId}</span></p>}
                  </div>
                  <button aria-label="Update your profile" className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] border-[#00BF63] bg-[#0a0a0a] shadow-lg transition-transform hover:scale-105" onClick={() => setOpen({ kind: "profile" })}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- a picture the visitor just picked, never uploaded */}
                    {profile.image ? <img src={profile.image} alt="" className="h-full w-full object-cover" /> : <svg className="h-12 w-12 text-[#4b5563]" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M24 20.993V24H0v-2.996A14.977 14.977 0 0112.004 15c4.904 0 9.260 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z" /></svg>}
                  </button>
                </div>
              </div>
              <div className="transaction-list-container-wrapper flex min-h-0 grow flex-col rounded-lg bg-[#0a0a0a] p-0">
                <div className="flex shrink-0 items-center justify-between p-4">
                  <h2 className="text-2xl font-bold text-white">Recent Transactions</h2>
                  <button onClick={() => setOpen({ kind: "transaction" })} className="add-button"><span className="mr-1 text-xl">Add</span><Icon name="plus" className="h-5 w-5" /></button>
                </div>
                <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto @max-3xl:max-h-[420px]">
                  {data.transactions.length === 0 && <p className="p-6 text-center text-sm text-[#888]">No transactions yet</p>}
                  {data.transactions.map((t) => (
                    <div key={t.id} className="transaction-item">
                      <div className="flex min-w-0 items-center gap-2">
                        <div className="category-icon"><CategoryIcon category={t.category} /></div>
                        <div className="transaction-info">
                          <div className="transaction-header"><span className="transaction-name">{t.name}</span><span className={cn("category-tag capitalize", `tag-${t.category}`)}>{t.category}</span></div>
                          <span className="transaction-description">{t.description}</span>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="transaction-amount" title={t.isIncoming ? "Received" : "Paid"}>{t.isIncoming && "+"}₹{t.amount}</span>
                        <button onClick={() => setOpen({ kind: "transaction", edit: t })} className="edit-button" aria-label={`Edit ${t.name}`}><Icon name="edit" className="h-4 w-4" /></button>
                        <button onClick={() => change((d) => ({ ...d, transactions: d.transactions.filter((x) => x.id !== t.id) }))} className="delete-button" aria-label={`Delete ${t.name}`}><Icon name="close" className="h-4 w-4" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="center-section-adjusted">
              <div className="upper-center">
                <div className="upper-center-left">
                  <div className="upper-left-top">
                    <div className="mb-3 flex items-center justify-between px-2">
                      <h2 className="text-lg font-bold text-white">Expenses</h2>
                      <button onClick={() => setOpen({ kind: "history" })} className={cn(red, "justify-center p-1.5")} aria-label="Show expense history" title="Show expense history"><Icon name="history" className="h-3.5 w-3.5" /></button>
                    </div>
                    {pastMonths(data, today(), 3).map((m) => (
                      <button key={m.month} className="upper-left-top-section text-left" aria-label={`${m.name}, ₹${short(m.total)}`} onClick={() => setOpen({ kind: "month", month: m })}>
                        <span className="flex w-full items-center justify-between">
                          <span className={cn("month-label font-league font-bold leading-none", overBudget(m.total, data.budget) && "over")}>{m.name}</span>
                          <span className="flex flex-col items-end">
                            <span className="font-league text-[calc(1.4*var(--rem))] font-bold text-[#00BF63]">₹{short(m.total)}</span>
                            <span className="mini-bar-chart"><span className="mini-bar-container">{m.shares.map((s) => <span key={s.name} className="mini-bar-segment" title={`${s.name}: ${s.percent}%`} style={{ flexGrow: s.amount, backgroundColor: s.color }} />)}</span></span>
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                  <Money />
                </div>
                <div className="upper-center-right flex flex-col">
                  <div className="flex shrink-0 items-center justify-between p-4 pt-2">
                    <h2 className="text-lg font-bold text-white">Categories</h2>
                    <button onClick={() => setOpen({ kind: "category" })} className="flex items-center gap-1 rounded border border-[#333] bg-[#222] px-2 py-1 text-xs text-white hover:bg-[#333]"><Icon name="plus" className="h-4 w-4" /><span>Add Category</span></button>
                  </div>
                  <div className="custom-scrollbar mt-2 min-h-0 flex-1 overflow-y-auto">
                    <div className="grid grid-cols-2 gap-2">
                      {[...panelCategories, ...data.custom].map((c) => <div key={c.name} className="flex min-w-0 items-center rounded-md border border-[#222] bg-[#111] p-2"><span className="mr-2 h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: c.color }} /><span className="truncate text-sm capitalize text-white">{c.name}</span></div>)}
                    </div>
                  </div>
                </div>
              </div>
              <div className="lower-center flex gap-4 @max-3xl:flex-col">
                <div className={cn("lower-left-section flex flex-col @3xl:w-1/2", half)}>
                  <div className="mb-1 flex items-center justify-between gap-3">
                    <h2 className="font-bold text-white" style={{ fontSize: "calc(1.125 * var(--rem))" }}>Financial Literacy Courses</h2>
                    <button onClick={() => setOpen({ kind: "courses" })} className="shrink-0 rounded border border-[#00BF63] bg-[#00BF63] px-2 py-1 text-[calc(0.81*var(--rem))] font-medium text-white">Browse All Courses</button>
                  </div>
                  <p className="mb-1 text-[#aaa]" style={small}>Enhance your financial knowledge with our expert-led courses designed to help you make better financial decisions and achieve long-term wealth.</p>
                  <div className="flex flex-col gap-1 text-white" style={small}>
                    {["Personalized learning paths", "Expert-led sessions", "Interactive workshops & exercises", "Real-world case studies & simulations"].map((t) => <Dot key={t} color="#00BF63">{t}</Dot>)}
                  </div>
                </div>
                <div className={cn("lower-right-section flex flex-col @3xl:w-1/2", half)}>
                  <div className="mb-1 flex shrink-0 items-center justify-between">
                    <h2 className="font-bold text-white" style={{ fontSize: "calc(1.125 * var(--rem))" }}>Reminders</h2>
                    <div className="flex items-center gap-2">
                      <button onClick={() => (data.reminders.length < MAX_REMINDERS ? setOpen({ kind: "reminder" }) : say("You can add a maximum of 20 reminders. Please delete some to add more.", true))} className="flex items-center gap-1 rounded border border-[#00BF63] bg-[#00BF63] px-2 py-1 text-white" style={{ fontSize: "calc(0.63 * var(--rem))" }} title={`${data.reminders.length}/${MAX_REMINDERS} reminders used`}><Icon name="plus" className="h-3 w-3" /><span>Add Reminder ({data.reminders.length}/{MAX_REMINDERS})</span></button>
                      <button onClick={() => setOpen({ kind: "paid" })} className={cn(red, "gap-1 px-2 py-1")} style={{ fontSize: "calc(0.63 * var(--rem))" }} title="View Paid Reminders History"><Icon name="history" className="h-3 w-3" /><span>History</span></button>
                    </div>
                  </div>
                  <div className="reminders-scrollbar mt-1 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
                    {data.reminders.length === 0 && (
                      <div className="flex h-[150px] flex-col items-center justify-center p-4 text-center"><Icon name="clock" className="mb-2 h-6 w-6 text-[#555]" /><p className="text-sm text-[#888]">No reminders yet</p><p className="mt-1 text-xs text-[#777]">Click the Add Reminder button to create one</p></div>
                    )}
                    {data.reminders.map((r) => <ReminderRow key={r.id} reminder={r} onEdit={() => setOpen({ kind: "reminder", edit: r })} />)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
      {open?.kind === "transaction" && <TransactionForm edit={open.edit} onClose={close} />}
      {open?.kind === "reminder" && <ReminderForm edit={open.edit} onClose={close} />}
      {open?.kind === "category" && <CategoryForm onClose={close} />}
      {open?.kind === "courses" && <Courses onClose={close} />}
      {open?.kind === "paid" && <PaidHistory onClose={close} />}
      {open?.kind === "profile" && <ProfileForm onClose={close} />}
      {open?.kind === "month" && <MonthPopup month={open.month} onClose={close} />}
      {open?.kind === "history" && <HistoryPopup onClose={close} />}
    </>
  );
}
