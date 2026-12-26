import { portfolio } from "@/config/portfolio.data";
import { limiter, readMail } from "@/lib/mail";
import { readContent } from "@/lib/server/store";

/** The live address, so changing it in the editor takes effect at once. */
const inbox = () => readContent().then((s) => s.content.email, () => portfolio.email);

/**
 * Sends the Contact window's messages to the site's email address, through Resend.
 * It needs RESEND_API_KEY. Without it, GET says so and the window uses Gmail instead.
 * The address it writes to is fixed here, so it can never be used to mail anyone else.
 */
const perPerson = limiter(5, 60 * 60_000);
const perDay = limiter(80, 24 * 60 * 60_000);
const answer = (status: number) => Response.json({ ok: status === 200 }, { status });

export const dynamic = "force-dynamic";
export const GET = async () => Response.json({ ready: Boolean(process.env.RESEND_API_KEY && (await inbox())) });

export async function POST(request: Request) {
  const key = process.env.RESEND_API_KEY;
  const to = await inbox();
  if (!key || !to) return answer(503);
  // Only this site's own pages may send.
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host")) return answer(403);

  const raw = await request.text();
  if (raw.length > 30_000) return answer(413);
  let input: unknown;
  try {
    input = JSON.parse(raw);
  } catch {
    return answer(400);
  }
  // People never see this field. Programs that fill in every field do, so their message is dropped quietly.
  if ((input as { website?: unknown } | null)?.website) return answer(200);
  const mail = readMail(input);
  if (!mail) return answer(400);
  const person = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (!perPerson(person) || !perDay("all")) return answer(429);

  const sent = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Portfolio <onboarding@resend.dev>",
      to,
      reply_to: mail.from,
      subject: mail.subject,
      text: `${mail.body}\n\n--\nFrom ${mail.from}, sent from your portfolio's Contact window. Reply to this email to answer them.`,
    }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (!sent?.ok) console.error("Contact message not sent:", sent?.status ?? "no answer");
  return answer(sent?.ok ? 200 : 502);
}
