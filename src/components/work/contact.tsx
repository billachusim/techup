// Tappable phone numbers, emails and account numbers in messages, and the full-screen image viewer.
// Bill, 5 Dec 2026: "make it easy to copy numbers ... phone numbers can be copied, or email address and
// can be tapped on ... especially phone numbers", and the image viewer should feel like the video player.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Copy, Download, Mail, MessageCircle, Phone, X } from "lucide-react";
import { toast } from "sonner";

export const copyText = async (text: string, what = "Copied") => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(what);
  } catch {
    // Older browsers / blocked clipboard: fall back to a hidden textarea.
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      toast.success(what);
    } catch {
      toast.error("Couldn't copy. Press and hold to select it.");
    }
    ta.remove();
  }
};

const digits = (s: string) => s.replace(/[^\d+]/g, "");
/** 0806 859 7140 -> 2348068597140 (for wa.me); +44 ... -> 44... */
const intl = (s: string) => {
  const d = digits(s).replace(/^\+/, "");
  return d.startsWith("0") ? "234" + d.slice(1) : d;
};

type Kind = "phone" | "email";

/** A phone number or email in a message: tap for Call / WhatsApp / Copy (or Email / Copy). */
export function ContactChip({ text, kind }: { text: string; kind: Kind }) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!at) return;
    const close = () => setAt(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [at]);
  const open = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const r = ref.current!.getBoundingClientRect();
    const x = Math.min(Math.max(8, r.left), window.innerWidth - 216);
    const below = r.bottom + 168 < window.innerHeight;
    setAt({
      x,
      y: below ? r.bottom + 4 : r.top - 4 - (kind === "phone" ? 132 : 92),
    });
  };
  const item =
    "flex w-full items-center gap-3 px-3 py-2.5 text-left text-[15px] hover:bg-black/[0.05]";
  return (
    <>
      <button
        ref={ref}
        type="button"
        onClick={open}
        onContextMenu={(e) => e.stopPropagation()}
        className="inline break-all text-left text-[#1264a3] hover:underline"
      >
        {text}
      </button>
      {at &&
        createPortal(
          <div
            className="fixed inset-0 z-[200]"
            onClick={(e) => {
              e.stopPropagation();
              setAt(null);
            }}
          >
            <div
              role="menu"
              className="absolute w-52 overflow-hidden rounded-lg border border-black/10 bg-white py-1 shadow-xl"
              style={{ left: at.x, top: at.y }}
              onClick={(e) => e.stopPropagation()}
            >
              <p className="truncate border-b border-black/5 px-3 pb-1.5 pt-1 text-[12px] text-[#616061]">
                {text}
              </p>
              {kind === "phone" ? (
                <>
                  <a
                    role="menuitem"
                    href={`tel:${digits(text)}`}
                    className={item}
                    onClick={() => setAt(null)}
                  >
                    <Phone className="h-4 w-4 text-[#616061]" /> Call
                  </a>
                  <a
                    role="menuitem"
                    href={`https://wa.me/${intl(text)}`}
                    target="_blank"
                    rel="noreferrer noopener"
                    className={item}
                    onClick={() => setAt(null)}
                  >
                    <MessageCircle className="h-4 w-4 text-[#616061]" />{" "}
                    WhatsApp
                  </a>
                </>
              ) : (
                <a
                  role="menuitem"
                  href={`mailto:${text}`}
                  className={item}
                  onClick={() => setAt(null)}
                >
                  <Mail className="h-4 w-4 text-[#616061]" /> Send email
                </a>
              )}
              <button
                role="menuitem"
                type="button"
                className={item}
                onClick={() => {
                  setAt(null);
                  void copyText(
                    kind === "phone" ? text.replace(/[\s-]/g, "") : text,
                    kind === "phone" ? "Number copied" : "Email copied",
                  );
                }}
              >
                <Copy className="h-4 w-4 text-[#616061]" />
                {kind === "phone" ? "Copy number" : "Copy email"}
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

/** A long number (bank account, reference): tap to copy. */
export function CopyNumber({ text }: { text: string }) {
  return (
    <button
      type="button"
      title="Tap to copy"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void copyText(text.replace(/[\s-]/g, ""), "Number copied");
      }}
      className="inline rounded bg-black/[0.04] px-0.5 text-left font-medium text-[#1d1c1d] underline decoration-dotted decoration-black/30 underline-offset-2 hover:bg-black/[0.08]"
    >
      {text}
    </button>
  );
}

/** Full-screen image viewer: black background, pinch or double-tap to zoom, save, close. */
export function ImageViewer({
  src,
  name,
  onClose,
}: {
  src: string;
  name?: string;
  onClose: () => void;
}) {
  const [zoom, setZoom] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  const btn =
    "flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20";
  return createPortal(
    <div
      className="fixed inset-0 z-[300] flex flex-col bg-black/95"
      role="dialog"
      aria-label={name || "Image"}
      onClick={onClose}
    >
      <div
        className="flex items-center gap-2 px-3 pt-[max(12px,env(safe-area-inset-top))] pb-2"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="min-w-0 flex-1 truncate text-[14px] text-white/80">
          {name}
        </p>
        <a
          href={src}
          download={name || true}
          target="_blank"
          rel="noreferrer"
          className={btn}
          aria-label="Save image"
        >
          <Download className="h-5 w-5" />
        </a>
        <button
          type="button"
          onClick={onClose}
          className={btn}
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div
        className={
          zoom
            ? "flex-1 overflow-auto"
            : "flex flex-1 items-center justify-center overflow-hidden p-2"
        }
        style={{ touchAction: "pinch-zoom pan-x pan-y" }}
      >
        <img
          src={src}
          alt={name || ""}
          onClick={(e) => {
            e.stopPropagation();
            setZoom((z) => !z);
          }}
          className={
            zoom
              ? "max-w-none cursor-zoom-out"
              : "max-h-full max-w-full cursor-zoom-in object-contain"
          }
        />
      </div>
    </div>,
    document.body,
  );
}
