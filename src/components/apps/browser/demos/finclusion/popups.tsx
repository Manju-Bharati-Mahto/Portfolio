"use client";

import { useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { MONTHS, cartTotal, categories, categoryProblem, courses, daysUntil, short, type MonthSpend, type Reminder, type Transaction } from "@/lib/demos/finclusion";
import { today, uid } from "../session";
import { Icon, Popup, Ring, type IconName } from "./parts";
import { useFin } from "./store";

const { change, say } = useFin.getState();
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const Row = ({ label, children, quiet }: { label: string; children: ReactNode; quiet?: boolean }) => <label className="block"><span className={cn("block font-medium", quiet ? "mb-1.5 text-xs text-[#aaa]" : "mb-1 text-sm text-white")}>{label}</span>{children}</label>;
type Change = ChangeEvent<HTMLInputElement | HTMLSelectElement>;
/** Form state whose inputs are tied to it by name. */
function useForm<T extends Record<string, string>>(start: T) {
  const [form, setForm] = useState(start);
  const tie = (name: keyof T & string) => ({ name, value: form[name], onChange: (e: Change) => setForm((f) => ({ ...f, [name]: e.target.value })) });
  return [form, tie, setForm] as const;
}
const Ends = ({ onClose, go }: { onClose: () => void; go: string }) => (
  <div className="flex justify-end gap-2 pt-2">
    <button type="button" onClick={onClose} className="rounded bg-[#333] px-4 py-2 text-sm text-white hover:bg-[#444]">Cancel</button>
    <button type="submit" className="rounded bg-[#00BF63] px-4 py-2 text-sm font-medium text-black hover:bg-[#00a755]">{go}</button>
  </div>
);

export function TransactionForm({ edit, onClose }: { edit?: Transaction; onClose: () => void }) {
  const custom = useFin((s) => s.data.custom);
  const [form, tie] = useForm({ name: edit?.name ?? "", amount: edit ? String(edit.amount) : "", type: edit?.isIncoming ? "income" : "expense", category: edit?.category ?? "", description: edit?.description ?? "" });
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return say("Please fill in all required fields", true);
    const t: Transaction = { id: edit?.id ?? uid(), name: form.name.trim(), amount: Number(form.amount), category: form.category, description: form.description.trim(), isIncoming: form.type === "income", date: edit?.date ?? today() };
    change((d) => ({ ...d, transactions: edit ? d.transactions.map((x) => (x.id === t.id ? t : x)) : [t, ...d.transactions] }), `Transaction ${edit ? "updated" : "added"} successfully`);
    onClose();
  };
  return (
    <Popup title={edit ? "Edit Transaction" : "Add Transaction"} width={500} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <Row label="Name"><input type="text" className="form-input" required {...tie("name")} /></Row>
        <Row label="Amount"><input type="number" min={1} step="any" className="form-input" required {...tie("amount")} /></Row>
        <Row label="Type"><select className="form-select" {...tie("type")}><option value="expense">Paid</option><option value="income">Received</option></select></Row>
        <Row label="Category"><select className="form-select" required {...tie("category")}><option value="">Select Category</option>{[...categories, ...custom].map((c) => <option key={c.name} value={c.name}>{cap(c.name)}</option>)}</select></Row>
        <Row label="Description"><input type="text" className="form-input" required {...tie("description")} /></Row>
        <div className="flex justify-end gap-2"><button type="button" onClick={onClose} className="cancel-button">Cancel</button><button type="submit" className="submit-button">{edit ? "Update" : "Add"}</button></div>
      </form>
    </Popup>
  );
}

export function ReminderForm({ edit, onClose }: { edit?: Reminder; onClose: () => void }) {
  const [day = "", month = "", year = ""] = edit?.date.split(" ") ?? [];
  const [form, tie] = useForm({ title: edit?.title ?? "", description: edit?.description ?? "", amount: edit?.amount ? String(edit.amount) : "", date: day, month, year });
  const save = (e: FormEvent) => {
    e.preventDefault();
    const date = [form.date, form.month, form.year].map((x) => x.trim()).filter(Boolean).join(" ");
    if (daysUntil(date, today()) === null) return say(`"${date}" is not a real date. Use a day like 15 and a year like 2027.`, true);
    const r: Reminder = { id: edit?.id ?? uid(), title: form.title, description: form.description, date, amount: Number(form.amount) };
    change((d) => ({ ...d, reminders: edit ? d.reminders.map((x) => (x.id === r.id ? r : x)) : [r, ...d.reminders] }));
    onClose();
  };
  return (
    <Popup title={edit ? "Edit Reminder" : "Add Reminder"} size="text-xl" gap="mb-4" width={450} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <Row label="Title"><input type="text" className="form-input" placeholder="e.g., Bill Payment" required {...tie("title")} /></Row>
        <Row label="Description"><input type="text" className="form-input" placeholder="e.g., Electricity bill payment" required {...tie("description")} /></Row>
        <Row label="Amount (₹)"><input type="number" min={0} step="any" className="form-input" placeholder="e.g., 500" {...tie("amount")} /></Row>
        <div className="grid grid-cols-3 items-end gap-2">
          <Row label="Date"><input type="text" inputMode="numeric" className="form-input" placeholder="e.g., 15" required {...tie("date")} /></Row>
          <Row label="Month"><select className="form-select" required {...tie("month")}><option value="">Select</option>{MONTHS.map((m) => <option key={m}>{m}</option>)}</select></Row>
          <Row label="Year (Optional)"><input type="text" inputMode="numeric" className="form-input" placeholder="e.g., 2027" {...tie("year")} /></Row>
        </div>
        <Ends onClose={onClose} go={edit ? "Update" : "Add"} />
      </form>
    </Popup>
  );
}

const swatches: [string, string][] = [["Blue", "#3b82f6"], ["Pink", "#ec4899"], ["Green", "#10b981"], ["Yellow", "#f59e0b"], ["Red", "#ef4444"], ["Purple", "#8b5cf6"], ["Light blue", "#0ea5e9"], ["Violet", "#a855f7"], ["Rose", "#fb7185"], ["Gray", "#6b7280"]];
export function CategoryForm({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [color, setColor] = useState("#6b7280");
  const save = (e: FormEvent) => {
    e.preventDefault();
    const problem = categoryProblem(name, useFin.getState().data.custom);
    if (problem) return say(problem, true);
    const made = { name: name.trim().toLowerCase(), color };
    change((d) => ({ ...d, custom: [...d.custom, made] }), `New category "${made.name}" has been added and will be available in the category dropdown`);
    onClose();
  };
  return (
    <Popup title="Add New Category" size="text-xl" gap="mb-4" width={400} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <Row label="Category Name"><input type="text" maxLength={24} className="form-input" placeholder="e.g., Pets" required value={name} onChange={(e) => setName(e.target.value)} /></Row>
        <div>
          <p className="mb-1 text-sm font-medium text-white">Color</p>
          <div className="mb-2 grid grid-cols-5 gap-2">
            {swatches.map(([label, c]) => <button key={c} type="button" aria-label={label} aria-pressed={c === color} onClick={() => setColor(c)} className={cn("flex h-8 w-full items-center justify-center rounded-md", c === color && "ring-2 ring-white")} style={{ backgroundColor: `${c}cc` }}>{c === color && <Icon name="check" className="h-4 w-4 text-white" />}</button>)}
          </div>
        </div>
        <Ends onClose={onClose} go="Add Category" />
      </form>
    </Popup>
  );
}

export function PaidHistory({ onClose }: { onClose: () => void }) {
  const paid = useFin((s) => s.data.paid);
  return (
    <Popup title="Paid Reminders History" size="text-xl" gap="mb-4" width={600} className="max-h-[80%]" onClose={onClose}>
      {paid.length === 0 && <div className="flex flex-col items-center justify-center p-4 text-center"><Icon name="file" className="mb-3 h-12 w-12 text-[#444]" /><p className="text-sm text-[#888]">No paid reminders in history yet.</p></div>}
      <div className="space-y-3">
        {paid.map((p) => (
          <div key={p.id} className="rounded-md border border-[#222] bg-[#111] p-3">
            <div className="flex items-start justify-between">
              <div><h3 className="text-base font-medium text-white">{p.title}</h3><p className="text-xs text-[#aaa]">{p.description}</p></div>
              <div className="text-right">{p.amount > 0 && <p className="text-base font-semibold text-[#00BF63]">₹{p.amount}</p>}<p className="text-xs text-[#888]">Due: {p.date}</p></div>
            </div>
            <div className="mt-2 border-t border-[#2a2a2a] pt-2"><p className="text-xs text-white">Paid on: <span className="font-medium text-[#00BF63]">{p.paidOn}</span></p></div>
          </div>
        ))}
      </div>
    </Popup>
  );
}

const methods: [IconName, string][] = [["card", "Credit / Debit Card"], ["cash", "UPI / Wallet"], ["swap", "Net Banking"]];
/** Courses, then the cart, then payment: one popup that moves through the three. */
export function Courses({ onClose }: { onClose: () => void }) {
  const cart = useFin((s) => s.data.cart);
  const [step, setStep] = useState<"list" | "cart" | "pay">("list");
  const [method, setMethod] = useState("");
  const inCart = courses.filter((c) => cart.includes(c.id));
  const total = cartTotal(cart);
  const wide = "mt-4 w-full rounded bg-[#00BF63] py-2 font-medium text-black hover:bg-[#00a755]";
  if (step === "list")
    return (
      <Popup key="list" title="Financial Literacy Courses" gap="mb-4" width={700} onClose={onClose} tools={<button onClick={() => setStep("cart")} aria-label={`Cart, ${cart.length} ${cart.length === 1 ? "course" : "courses"}`} className="relative flex items-center text-white hover:text-[#00BF63]"><Icon name="cart" className="h-6 w-6" />{cart.length > 0 && <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#00BF63] text-xs font-bold text-black">{cart.length}</span>}</button>}>
        <p className="mb-6 text-[#aaa]">Enhance your financial literacy with our expert-led courses</p>
        <div className="custom-scrollbar max-h-[calc(60*var(--vh))] space-y-4 overflow-y-auto pr-2">
          {courses.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-3 rounded-lg border border-[#333] bg-[#111] p-4">
              <div><h3 className="text-lg font-medium text-white">{c.title}</h3><p className="mt-1 text-sm text-[#aaa]">{c.description}</p><p className="mt-2 font-medium text-[#00BF63]">₹{c.price}</p></div>
              <button disabled={cart.includes(c.id)} aria-label={`${cart.includes(c.id) ? "Added to Cart" : "Add to Cart"}: ${c.title}`} onClick={() => change((d) => ({ ...d, cart: [...d.cart, c.id] }))} className={cn("shrink-0 rounded px-3 py-1.5 text-sm font-medium", cart.includes(c.id) ? "bg-[#222] text-[#999]" : "bg-[#00BF63] text-black hover:bg-[#00a755]")}>{cart.includes(c.id) ? "Added to Cart" : "Add to Cart"}</button>
            </div>
          ))}
        </div>
      </Popup>
    );
  if (step === "cart")
    return (
      <Popup key="cart" title="Your Cart" width={500} onClose={() => setStep("list")}>
        {inCart.length === 0 ? (
          <div className="py-8 text-center"><Icon name="cart" className="mx-auto h-16 w-16 text-[#444]" /><p className="mt-4 text-[#888]">Your cart is empty</p><button onClick={() => setStep("list")} className="mt-4 text-[#00BF63] hover:underline">Browse courses</button></div>
        ) : (
          <>
            <div className="custom-scrollbar max-h-[calc(40*var(--vh))] space-y-3 overflow-y-auto pr-2">
              {inCart.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded border border-[#333] bg-[#111] p-3">
                  <span className="text-white">{c.title}</span>
                  <div className="flex items-center gap-4"><span className="text-[#00BF63]">₹{c.price}</span><button aria-label={`Remove ${c.title}`} onClick={() => change((d) => ({ ...d, cart: d.cart.filter((x) => x !== c.id) }))} className="text-[#888] hover:text-[#ef4444]"><Icon name="close" className="h-5 w-5" /></button></div>
                </div>
              ))}
            </div>
            <div className="mt-4 border-t border-[#333] pt-4">
              <div className="flex items-center justify-between"><span className="font-medium text-white">Total:</span><span className="text-xl font-bold text-[#00BF63]">₹{total}</span></div>
              <button onClick={() => setStep("pay")} className={wide}>Proceed to Checkout</button>
            </div>
          </>
        )}
      </Popup>
    );
  return (
    <Popup key="pay" title="Payment Options" width={600} onClose={onClose}>
      <h3 className="mb-2 text-base font-medium text-white">Order Summary</h3>
      <div className="mb-4 rounded border border-[#333] bg-[#111] p-3">
        <div className="mb-3 space-y-2">{inCart.map((c) => <div key={c.id} className="flex justify-between"><span className="text-[#aaa]">{c.title}</span><span className="text-white">₹{c.price}</span></div>)}</div>
        <div className="flex justify-between border-t border-[#333] pt-2 font-medium"><span className="text-white">Total:</span><span className="text-[#00BF63]">₹{total}</span></div>
      </div>
      <h3 className="mb-4 text-base font-medium text-white">Select Payment Method</h3>
      <div className="space-y-3">
        {methods.map(([icon, name]) => <button key={name} aria-pressed={method === name} onClick={() => setMethod(name)} className={cn("flex w-full items-center rounded border bg-[#111] p-3 text-left transition-colors hover:border-[#00BF63]", method === name ? "border-[#00BF63]" : "border-[#333]")}><span className="mr-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#222]"><Icon name={icon} className="h-6 w-6 text-[#00BF63]" /></span><span className="text-base text-white">{name}</span></button>)}
      </div>
      <button
        className="mt-6 w-full rounded bg-[#00BF63] py-3 font-medium text-black hover:bg-[#00a755]"
        onClick={() => {
          if (!method) return say("Choose a payment method first.", true);
          change((d) => ({ ...d, cart: [] }), "Payment successful! Courses have been added to your account. (Demo: no money moved.)");
          onClose();
        }}
      >
        Complete Payment
      </button>
    </Popup>
  );
}

export const MonthPopup = ({ month, onClose }: { month: MonthSpend; onClose: () => void }) => (
  <Popup title={`${month.name} Expense Breakdown`} gap="mb-4" width={500} onClose={onClose}>
    <p className="mb-4 text-xl text-white">Total: <span className="font-bold text-[#00BF63]">₹{short(month.total)}</span></p>
    <div className="mb-6 flex h-72 justify-center"><Ring label={`${month.name} expenses`} hole={0.7} format={(n) => `${n}%`} slices={month.shares.map((s) => ({ name: s.name, value: s.percent, color: s.color }))} /></div>
    <div className="grid grid-cols-2 gap-3">
      {month.shares.map((s) => <div key={s.name} className="flex items-center justify-between rounded border border-[#333] bg-[#111] p-2"><div className="flex items-center"><span className="mr-2 h-3.5 w-3.5 rounded-sm" style={{ backgroundColor: s.color }} /><span className="text-sm capitalize text-white">{s.name}</span></div><span className="text-sm font-medium text-white">{s.percent}%</span></div>)}
    </div>
  </Popup>
);

export function ProfileForm({ onClose }: { onClose: () => void }) {
  const profile = useFin((s) => s.data.profile);
  const [form, tie] = useForm({ name: profile.name, dateOfBirth: profile.dateOfBirth, email: profile.email, panId: profile.panId });
  const [image, setImage] = useState(profile.image);
  const file = useRef<HTMLInputElement>(null);
  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0];
    if (!chosen) return;
    const reader = new FileReader();
    reader.onload = () => setImage(String(reader.result));
    reader.readAsDataURL(chosen);
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    change((d) => ({ ...d, profile: { ...form, name: form.name.trim() || d.profile.name, image } }), "Profile updated successfully");
    onClose();
  };
  const small = "flex items-center gap-1.5 rounded-md bg-[#222] px-3 py-1.5 text-xs hover:bg-[#333]";
  return (
    <Popup title="Edit Profile" size="text-xl" gap="mb-8" width={600} className="!bg-[#1a1a1a] p-8" onClose={onClose}>
      <form onSubmit={save} className="space-y-6">
        <div className="flex flex-col items-center">
          <button type="button" aria-label="Choose a profile picture" onClick={() => file.current?.click()} className="profile-image-upload group relative mb-4 flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-2 border-[#00BF63] bg-[#111]">
            {/* eslint-disable-next-line @next/next/no-img-element -- a picture the visitor just picked, never uploaded */}
            {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : <><Icon name="person" className="h-14 w-14 text-[#555] transition-colors group-hover:text-[#00BF63]" /><span className="absolute inset-x-0 bottom-0 bg-[#00BF63]/80 py-1.5 text-center text-xs font-medium text-black">Upload Photo</span></>}
          </button>
          <input ref={file} type="file" accept="image/*" className="hidden" onChange={pick} />
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => file.current?.click()} className={cn(small, "text-white")}><Icon name="photo" className="h-4 w-4" />{image ? "Change Photo" : "Upload Photo"}</button>
            {image && <button type="button" onClick={() => setImage(null)} className={cn(small, "text-[#ef4444]")}><Icon name="bin" className="h-4 w-4" />Remove</button>}
          </div>
          <p className="mt-2 text-center text-xs text-[#888]">The picture stays on this page. It is never uploaded.</p>
        </div>
        <div className="space-y-4">
          <Row quiet label="Full Name"><input type="text" className="form-input" placeholder="Enter your full name" required {...tie("name")} /></Row>
          <Row quiet label="Date of Birth"><input type="date" max={today()} className="form-input" {...tie("dateOfBirth")} /></Row>
          <Row quiet label="Email Address"><input type="email" className="form-input" placeholder="Enter your email address" required autoComplete="off" {...tie("email")} /></Row>
          <Row quiet label="PAN ID"><input type="text" className="form-input" placeholder="Enter your PAN ID" autoComplete="off" {...tie("panId")} /></Row>
        </div>
        <div className="flex justify-end space-x-3">
          <button type="button" onClick={onClose} className="rounded-md bg-[#222] px-4 py-2 text-xs text-white hover:bg-[#333]">Cancel</button>
          <button type="submit" className="rounded-md bg-[#00BF63] px-4 py-2 text-xs font-medium text-black hover:bg-[#00a755]">Save Changes</button>
        </div>
      </form>
    </Popup>
  );
}
