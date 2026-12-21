import { addDays, daysBetween } from "./dates.ts";

export interface Transaction {
  id: string;
  name: string;
  category: string;
  description: string;
  amount: number;
  isIncoming: boolean;
  /** "2026-01-31" */
  date: string;
}
/** A reminder's date is "22 Dec" or "22 Dec 2026", as people type it in the app. */
export interface Reminder {
  id: string;
  title: string;
  description: string;
  date: string;
  amount: number;
}
export interface PaidReminder extends Reminder {
  paidOn: string;
}
export interface Category {
  name: string;
  color: string;
}
export interface Profile {
  name: string;
  email: string;
  dateOfBirth: string;
  panId: string;
  image: string | null;
}
export interface FinclusionData {
  profile: Profile;
  transactions: Transaction[];
  reminders: Reminder[];
  paid: PaidReminder[];
  custom: Category[];
  budget: number;
  cart: number[];
}

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MAX_REMINDERS = 20;

/** The eight in the Categories panel, then the rest of what a transaction can be filed under. */
export const panelCategories: Category[] = [
  { name: "food", color: "#FF7D7D" },
  { name: "shopping", color: "#8B5CF6" },
  { name: "fun", color: "#F59E0B" },
  { name: "transport", color: "#10B981" },
  { name: "utilities", color: "#3B82F6" },
  { name: "medical", color: "#EC4899" },
  { name: "education", color: "#06B6D4" },
  { name: "income", color: "#00BF63" },
];
export const categories: Category[] = [
  ...panelCategories,
  { name: "online", color: "#60a5fa" },
  { name: "emi", color: "#7c3aed" },
  { name: "expense", color: "#ef4444" },
  { name: "investment", color: "#fbbf24" },
  { name: "savings", color: "#0ea5e9" },
];
export const colorOf = (name: string, custom: Category[]) => [...categories, ...custom].find((c) => c.name === name)?.color ?? "#6b7280";

export const courses = [
  { id: 1, title: "Introduction to Personal Finance", description: "Learn the basics of budgeting, saving, and investing", price: 599 },
  { id: 2, title: "Investment Strategies for Beginners", description: "Understanding stocks, bonds, and mutual funds", price: 799 },
  { id: 3, title: "Retirement Planning Essentials", description: "Plan for a secure and comfortable retirement", price: 899 },
  { id: 4, title: "Debt Management & Credit Building", description: "Eliminate debt and improve your credit score", price: 699 },
  { id: 5, title: "Tax Optimization Strategies", description: "Legally minimize your tax burden", price: 999 },
];
export const cartTotal = (cart: number[]) => courses.filter((c) => cart.includes(c.id)).reduce((n, c) => n + c.price, 0);

/** 950 stays 950, 15240 becomes 15.2k, 250000 becomes 2.5L. */
export const short = (n: number) => (n >= 99_950 ? `${(n / 100_000).toFixed(1)}L` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n)));

/** "2026-01" moved by a number of months. */
export const shiftMonth = (month: string, by: number) => {
  const at = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + by;
  return `${Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, "0")}`;
};
export const monthName = (month: string) => MONTHS[Number(month.slice(5, 7)) - 1];
export const dayMonth = (date: string) => `${Number(date.slice(8))} ${monthName(date)}`;

export interface Share extends Category {
  amount: number;
  percent: number;
  count: number;
}
export interface MonthSpend {
  month: string;
  name: string;
  total: number;
  shares: Share[];
}
/** What was paid out in a month, biggest category first. Money received is never spending. */
export function spending(transactions: Transaction[], custom: Category[], month: string): MonthSpend {
  const sums = new Map<string, { amount: number; count: number }>();
  for (const t of transactions) {
    if (t.isIncoming || !t.date.startsWith(month)) continue;
    const s = sums.get(t.category) ?? { amount: 0, count: 0 };
    sums.set(t.category, { amount: s.amount + t.amount, count: s.count + 1 });
  }
  const total = [...sums.values()].reduce((n, s) => n + s.amount, 0);
  const shares = [...sums].map(([name, s]) => ({ name, color: colorOf(name, custom), percent: Math.round((s.amount / total) * 100), ...s })).sort((a, b) => b.amount - a.amount);
  return { month, name: monthName(month), total, shares };
}
/** The full months before this one, oldest first. */
export const pastMonths = (d: FinclusionData, today: string, count: number) => Array.from({ length: count }, (_, i) => spending(d.transactions, d.custom, shiftMonth(today.slice(0, 7), i - count)));

export const overBudget = (total: number, budget: number) => (total > budget ? Math.round(((total - budget) / budget) * 100) : 0);

/** Days until a typed date, or null if it is not a real one. Without a year it means the nearest such day. */
export function daysUntil(text: string, today: string): number | null {
  const [d, m, y] = text.trim().split(/\s+/);
  const month = MONTHS.indexOf(m);
  if (!/^\d{1,2}$/.test(d) || month < 0 || (y !== undefined && !/^\d{4}$/.test(y))) return null;
  const on = (year: number) => {
    const iso = `${year}-${String(month + 1).padStart(2, "0")}-${d.padStart(2, "0")}`;
    return new Date(Date.UTC(year, month, Number(d))).toISOString().slice(0, 10) === iso ? daysBetween(today, iso) : null;
  };
  if (y) return on(Number(y));
  const year = Number(today.slice(0, 4));
  const near = [year - 1, year, year + 1].map(on).filter((n) => n !== null);
  return near.length ? near.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a)) : null;
}
/** The app warns from five days before. */
export const dueText = (days: number | null) => (days === null || days < 0 || days > 5 ? "" : days === 0 ? "Due today!" : days === 1 ? "Due tomorrow!" : `Due in ${days} days`);

export const categoryProblem = (name: string, custom: Category[]) => {
  const n = name.trim().toLowerCase();
  if (!n) return "Category name cannot be empty";
  if (categories.some((c) => c.name === n)) return `Category "${n}" already exists as a predefined category`;
  if (custom.some((c) => c.name === n)) return `Category "${n}" already exists as a custom category`;
  return "";
};

/** Moves a reminder into the paid history. Paying it twice changes nothing. */
export function payReminder(d: FinclusionData, id: string, today: string): FinclusionData {
  const r = d.reminders.find((x) => x.id === id);
  if (!r) return d;
  return { ...d, reminders: d.reminders.filter((x) => x.id !== id), paid: [{ ...r, paidOn: `${dayMonth(today)} ${today.slice(0, 4)}` }, ...d.paid] };
}

/* ── Starting data: one invented student ───────────────────────────────── */

const bought: Record<string, [name: string, description: string][]> = {
  food: [["Green Bowl", "Lunch"], ["Corner Bakery", "Snacks"], ["Daily Basket", "Groceries"]],
  shopping: [["Thread & Co", "T-shirt"], ["Paper Lane", "Stationery"]],
  fun: [["Cine Nine", "Movie night"], ["Pixel Arcade", "Games"]],
  transport: [["City Auto", "Rides to campus"], ["Metro Card", "Top-up"]],
  utilities: [["Hostel Wi-Fi", "Monthly plan"]],
  medical: [["Wellness Chemist", "Medicines"]],
  education: [["Open Shelf", "Course book"]],
};
/** Month totals and their split, oldest first: food, shopping, fun, transport, utilities, medical, education. */
const past: [total: number, split: number[]][] = [
  [7200, [28, 15, 20, 15, 11, 5, 6]],
  [8500, [24, 18, 15, 13, 16, 8, 6]],
  [9300, [21, 23, 18, 11, 13, 5, 9]],
  [8000, [21, 16, 20, 16, 11, 10, 6]],
  [9500, [31, 16, 10, 16, 11, 5, 11]],
  [11000, [26, 21, 16, 11, 11, 10, 5]],
];
export function seedFinclusion(today: string): FinclusionData {
  const thisMonth = today.slice(0, 7);
  const transactions: Transaction[] = [];
  const add = (t: Omit<Transaction, "id">) => transactions.push({ ...t, id: `t${transactions.length + 1}` });
  // This month, newest first. Nothing falls before the 1st, so the month is never empty.
  const recent: [ago: number, name: string, category: string, description: string, amount: number, isIncoming?: boolean][] = [
    [0, "Green Bowl", "food", "Lunch with friends", 320],
    [0, "Cloud Locker", "online", "Subscription", 199],
    [1, "Arjun Rao", "income", "Repayment", 480, true],
    [2, "City Auto", "transport", "Rides to campus", 240],
    [3, "Wellness Chemist", "medical", "Medicines", 450],
    [5, "Thread & Co", "shopping", "Winter jacket", 2150],
    [7, "Meera Kelkar", "expense", "Split dinner bill", 640],
    [8, "Open Shelf", "education", "Course book", 1290],
    [10, "Cine Nine", "fun", "Movie night", 560],
    [12, "Daily Basket", "food", "Groceries", 2780],
    [14, "Hostel Wi-Fi", "utilities", "Monthly plan", 990],
    [15, "Part-time tutoring", "income", "Weekend classes", 6000, true],
  ];
  for (const [ago, name, category, description, amount, isIncoming = false] of recent) {
    const date = addDays(today, -ago);
    add({ name, category, description, amount, isIncoming, date: date.startsWith(thisMonth) ? date : `${thisMonth}-01` });
  }
  for (let back = 1; back <= 6; back++) {
    const [total, split] = past[6 - back];
    const month = shiftMonth(thisMonth, -back);
    const made: Omit<Transaction, "id">[] = [{ name: "Part-time tutoring", category: "income", description: "Weekend classes", amount: 6000, isIncoming: true, date: `${month}-05` }];
    Object.entries(bought).forEach(([category, places], c) => {
      const sum = (total * split[c]) / 100;
      // Uneven shares, so a category is not three equal payments. The first takes what is left over.
      const parts = places.map((_, i) => Math.floor(sum * [0, 0.31, 0.46][i]));
      const rest = parts.reduce((a, b) => a + b, 0);
      places.forEach(([name, description], i) => made.push({ name, category, description, amount: i ? parts[i] : sum - rest, isIncoming: false, date: `${month}-${String(((c * 7 + i * 10) % 27) + 1).padStart(2, "0")}` }));
    });
    made.sort((a, b) => b.date.localeCompare(a.date)).forEach(add);
  }
  const due = (days: number) => dayMonth(addDays(today, days));
  return {
    profile: { name: "Riya Sen", email: "user@finclusion.demo", dateOfBirth: "2004-05-14", panId: "ABCDE1234F", image: null },
    transactions,
    reminders: [
      { id: "r1", title: "Hostel fee", description: "Second term instalment", date: due(2), amount: 3500 },
      { id: "r2", title: "Phone recharge", description: "84-day plan", date: due(5), amount: 859 },
      { id: "r3", title: "Gym", description: "Monthly membership", date: due(12), amount: 800 },
      { id: "r4", title: "Library card", description: "Yearly renewal", date: due(24), amount: 250 },
    ],
    paid: [{ id: "r0", title: "Exam form", description: "Semester exam fee", date: due(-9), amount: 1200, paidOn: `${due(-11)} ${addDays(today, -11).slice(0, 4)}` }],
    custom: [],
    budget: 8000,
    cart: [],
  };
}
