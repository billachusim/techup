import {
  CONDITION_LABEL,
  gadgetDisplayName,
  gadgetPath,
  gadgetVerificationLabel,
  naira,
  niceDate,
  type GadgetRow,
  type GadgetSummary,
} from "./gadgets";

/** One builder for every /gadgets WhatsApp button (Bill, 29 Nov 2026). Number stays 2348068597140. */
export const GADGET_WHATSAPP_NUMBER = "2348068597140";
const TAIL = "(via techfaculty.ng/gadgets, src=mirror)";
const INTRO = "Hello Tech Faculty, I want to buy";

export const GENERAL_GADGET_MESSAGE = `${INTRO} a gadget verified from Computer Village. Model/storage: . New or UK-used: . My budget: . ${TAIL}`;

/** "a" or "an" by sound of the next word (vowel letters, plus silent-h and letter-name cases). */
export const withArticle = (word: string) => {
  const w = word.trim();
  const first = w.split(/[\s-]/)[0] ?? "";
  let an: boolean;
  if (/^[A-Z]{2,}$/.test(first)) an = /^[AEFHILMNORSX]/.test(first); // acronyms read letter by letter: an HP, a USB
  else if (/^(?:hour|honest|heir)/i.test(w)) an = true;
  else if (/^(?:one|uni|use|usb|eu|ew)/i.test(w)) an = false;
  else an = /^[aeiou]/i.test(w);
  return `${an ? "an" : "a"} ${w}`;
};

const range = (low: number, high: number) => (low === high ? naira(low) : `${naira(low)} – ${naira(high)}`);
const orList = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} or ${xs[xs.length - 1]}`);

type RowLike = Pick<GadgetRow, "brand" | "model" | "category" | "brand_slug" | "slug" | "variant" | "condition" | "price_low" | "price_high" | "checked_at" | "verification_status" | "source">;

/** One price row: variant + condition, its price, status and check date. */
export function rowMessage(r: RowLike) {
  const parts = [gadgetDisplayName(r), r.variant?.trim(), CONDITION_LABEL[r.condition] ?? r.condition].filter(Boolean);
  return `${INTRO} this verified from Computer Village: ${parts.join(", ")}. Listed price: ${range(r.price_low, r.price_high)}, ${gadgetVerificationLabel(r.verification_status, r.source)}, checked ${niceDate(r.checked_at)}. Page: techfaculty.ng${gadgetPath(r)} ${TAIL}`;
}

/** Whole model: variants and conditions in brackets, full price range, latest check date. */
export function modelMessage(m: Pick<GadgetSummary, "brand" | "model" | "path" | "low" | "high" | "checkedAt" | "variants" | "conditions">) {
  const order = Object.keys(CONDITION_LABEL);
  const conds = [...m.conditions].sort((a, b) => order.indexOf(a) - order.indexOf(b)).map((c) => CONDITION_LABEL[c] ?? c);
  const inner = [m.variants.join("/"), orList(conds)].filter(Boolean).join(", ");
  return `${INTRO} this verified from Computer Village: ${gadgetDisplayName(m)}${inner ? ` (${inner})` : ""}. Price range: ${range(m.low, m.high)}, checked ${niceDate(m.checkedAt)}. Page: techfaculty.ng${m.path} ${TAIL}`;
}

export const gadgetWhatsAppUrl = (message: string = GENERAL_GADGET_MESSAGE) =>
  `https://wa.me/${GADGET_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

/** Shared link attributes for every gadget WhatsApp button. */
export const waLinkProps = (message?: string) => ({
  href: gadgetWhatsAppUrl(message),
  target: "_blank",
  rel: "nofollow noopener",
});
