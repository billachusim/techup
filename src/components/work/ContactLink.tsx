// Phone numbers and email addresses in messages: one tap opens a small menu to call, WhatsApp, email or
// copy (5 Dec audit, Bill: "make it easy to copy numbers ... can be tapped on. Especially phone numbers").
import { useEffect, useRef, useState } from "react";
import { Copy, Mail, MessageCircle, Phone } from "lucide-react";
import { toast } from "sonner";

/** Digits only, in the local form a Nigerian phone dials (0806...), or +country for others. */
export function dialable(raw: string) {
  const plus = raw.trim().startsWith("+");
  const d = raw.replace(/\D/g, "");
  if (plus) return `+${d}`;
  if (d.length === 10 && /^[789]/.test(d)) return `0${d}`;
  return d;
}

/** The number for wa.me: country code, no plus (Nigeria when it starts with 0). */
export function whatsappNumber(raw: string) {
  const n = dialable(raw);
  if (n.startsWith("+")) return n.slice(1);
  if (n.startsWith("0")) return `234${n.slice(1)}`;
  return n;
}

async function copy(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${what} copied`);
  } catch {
    toast.error("Couldn't copy. Press and hold to select it instead.");
  }
}

export function ContactLink({
  value,
  kind,
}: {
  value: string;
  kind: "phone" | "email";
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const item =
    "flex w-full items-center gap-2 whitespace-nowrap px-3 py-2 text-left text-[14px] text-[#1d1c1d] hover:bg-[#00A86B] hover:text-white";
  const number = kind === "phone" ? dialable(value) : value;
  return (
    <span ref={box} className="relative inline">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        title={kind === "phone" ? "Call, WhatsApp or copy" : "Email or copy"}
        className="text-[#1264a3] underline decoration-dotted underline-offset-2 hover:decoration-solid"
      >
        {value}
      </button>
      {open && (
        <span
          role="menu"
          className="absolute left-0 top-full z-50 mt-1 block min-w-[180px] overflow-hidden rounded-lg border border-black/10 bg-white py-1 shadow-lg"
        >
          {kind === "phone" ? (
            <>
              <a role="menuitem" href={`tel:${number}`} className={item}>
                <Phone className="h-4 w-4" /> Call {number}
              </a>
              <a
                role="menuitem"
                href={`https://wa.me/${whatsappNumber(value)}`}
                target="_blank"
                rel="noreferrer noopener"
                className={item}
              >
                <MessageCircle className="h-4 w-4" /> WhatsApp
              </a>
            </>
          ) : (
            <a role="menuitem" href={`mailto:${value}`} className={item}>
              <Mail className="h-4 w-4" /> Send email
            </a>
          )}
          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={() => {
              void copy(number, kind === "phone" ? "Number" : "Email");
              setOpen(false);
            }}
          >
            <Copy className="h-4 w-4" />{" "}
            {kind === "phone" ? "Copy number" : "Copy email"}
          </button>
        </span>
      )}
    </span>
  );
}
