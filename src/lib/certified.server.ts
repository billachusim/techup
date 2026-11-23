// Tech Faculty Certified: a paid (₦3,500), assessed certificate anyone can earn.
// The buyer's payment reference (on /order-complete and in the receipt email)
// unlocks the test. Grading happens here, never in the browser. Pass mark is
// 14/20, with two attempts per order (one free retake) on the same track.
// A pass issues a verifiable certificate (TF-CERT-…) and emails the /verify link.
import { CERTIFIED, certifiedTrackName, isCertifiedTrack, type CertifiedTrackId } from "@/data/certified";
import { CERTIFIED_QUESTIONS } from "@/lib/certified-questions.server";
import { isOrderRef } from "../../supabase/functions/_shared/products.ts";

const SITE = "https://techfaculty.ng";

// The admin client's query builder; loose so tests can pass an in-memory stand-in.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Db = { from: (table: string) => any };

type Order = { id: string; name: string | null; email: string; status: string; items: string[] };
type Attempt = { track: string; score: number; passed: boolean; certificate_number: string | null };

export type CertifiedState =
  | { ok: false; status: number; message: string }
  | {
      ok: true;
      name: string | null;
      attemptsLeft: number;
      track: CertifiedTrackId | null;
      passed: { certificateNumber: string; verifyUrl: string } | null;
      lastScore: number | null;
    };

async function loadOrder(db: Db, ref: string | null): Promise<Order | { error: CertifiedState }> {
  if (!ref || !isOrderRef(ref)) return { error: { ok: false, status: 404, message: "That test link isn't valid." } };
  const { data: order } = await db
    .from("product_orders")
    .select("id, name, email, status, items")
    .eq("tx_ref", ref)
    .maybeSingle();
  if (!order || !(order.items as string[]).includes("certified_exam"))
    return { error: { ok: false, status: 404, message: "That test link isn't valid." } };
  if (order.status === "pending")
    return { error: { ok: false, status: 402, message: "We haven't received confirmation of this payment yet. Try again in a few minutes." } };
  if (order.status !== "paid") return { error: { ok: false, status: 404, message: "That test link isn't valid." } };
  return order as Order;
}

async function loadAttempts(db: Db, orderId: string): Promise<Attempt[]> {
  const { data } = await db
    .from("certified_attempts")
    .select("track, score, passed, certificate_number")
    .eq("order_id", orderId)
    .order("created_at", { ascending: true });
  return (data ?? []) as Attempt[];
}

function stateFrom(order: Order, attempts: Attempt[]): CertifiedState {
  const pass = attempts.find((a) => a.passed && a.certificate_number);
  const last = attempts[attempts.length - 1];
  return {
    ok: true,
    name: order.name,
    attemptsLeft: pass ? 0 : Math.max(0, CERTIFIED.attempts - attempts.length),
    track: attempts.length && isCertifiedTrack(attempts[0].track) ? attempts[0].track : null,
    passed: pass ? { certificateNumber: pass.certificate_number!, verifyUrl: `${SITE}/verify/${pass.certificate_number}` } : null,
    lastScore: last ? last.score : null,
  };
}

export async function getCertifiedState(db: Db, ref: string | null): Promise<CertifiedState> {
  const order = await loadOrder(db, ref);
  if ("error" in order) return order.error;
  return stateFrom(order, await loadAttempts(db, order.id));
}

/** The questions for a track, without answers. */
export function publicQuestions(track: CertifiedTrackId) {
  return CERTIFIED_QUESTIONS[track].map((q, i) => ({ id: i, q: q.q, o: q.o }));
}

export function gradeAnswers(track: CertifiedTrackId, answers: unknown): number {
  const bank = CERTIFIED_QUESTIONS[track];
  if (!Array.isArray(answers)) return 0;
  return bank.reduce((n, q, i) => (Number(answers[i]) === q.a ? n + 1 : n), 0);
}

function certificateNumber(now: Date) {
  const day = now.toISOString().slice(0, 10).replace(/-/g, "");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `TF-CERT-${day}-${Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("")}`;
}

export type SubmitResult =
  | { ok: false; status: number; message: string }
  | { ok: true; score: number; passed: boolean; attemptsLeft: number; certificateNumber?: string; verifyUrl?: string };

export async function submitCertified(
  db: Db,
  input: { ref: string | null; track: unknown; name: unknown; answers: unknown },
  sendEmail?: (to: string, data: Record<string, string>, key: string) => Promise<void>,
): Promise<SubmitResult> {
  const order = await loadOrder(db, input.ref);
  if ("error" in order) return order.error as SubmitResult;
  if (!isCertifiedTrack(input.track)) return { ok: false, status: 400, message: "Choose a track." };
  const name = typeof input.name === "string" ? input.name.trim().replace(/\s+/g, " ").slice(0, 80) : "";
  if (name.length < 3) return { ok: false, status: 400, message: "Enter your full name as it should appear on the certificate." };

  const attempts = await loadAttempts(db, order.id);
  const state = stateFrom(order, attempts);
  if (state.ok && state.passed) return { ok: false, status: 409, message: "You have already passed. Your certificate has been issued." };
  if (state.ok && state.attemptsLeft <= 0) return { ok: false, status: 409, message: "You have used both attempts for this payment." };
  if (state.ok && state.track && state.track !== input.track)
    return { ok: false, status: 400, message: "Your retake must be on the same track as your first attempt." };

  const track = input.track;
  const score = gradeAnswers(track, input.answers);
  const passed = score >= CERTIFIED.passMark;
  let number: string | null = null;

  if (passed) {
    const now = new Date();
    const courseName = `${CERTIFIED.name}: ${certifiedTrackName(track)}`;
    const { data: cert, error } = await db
      .from("certificates")
      .insert({
        faculty_id: `TF-CERTIFIED-${order.id.slice(0, 8).toUpperCase()}`,
        course_name: courseName,
        certificate_number: certificateNumber(now),
        certificate_type: "Certificate of Competence",
        student_name: name,
        date_issued: now.toLocaleDateString("en-US", { month: "long", day: "2-digit", year: "numeric", timeZone: "Africa/Lagos" }),
        auto_issued: true,
      })
      .select("id, certificate_number")
      .single();
    if (error || !cert) {
      console.error("certified certificate insert failed", order.id, error?.message);
      return { ok: false, status: 500, message: "You passed, but we couldn't issue the certificate. Please WhatsApp us on +2348068597140." };
    }
    number = cert.certificate_number;
    if (sendEmail) {
      try {
        await sendEmail(
          order.email,
          { name, courseName, certificateNumber: cert.certificate_number, verifyUrl: `${SITE}/verify/${cert.certificate_number}` },
          `certificate-issued-${cert.id}`,
        );
        await db.from("certificates").update({ issued_email_sent_at: now.toISOString() }).eq("id", cert.id);
      } catch (e) {
        console.error("certified email failed", cert.id, (e as Error).message);
      }
    }
  }

  const { error: logError } = await db.from("certified_attempts").insert({
    order_id: order.id,
    track,
    score,
    passed,
    candidate_name: name,
    certificate_number: number,
  });
  if (logError) console.error("certified attempt log failed", order.id, logError.message);

  const left = passed ? 0 : Math.max(0, CERTIFIED.attempts - attempts.length - 1);
  return number
    ? { ok: true, score, passed, attemptsLeft: left, certificateNumber: number, verifyUrl: `${SITE}/verify/${number}` }
    : { ok: true, score, passed, attemptsLeft: left };
}
