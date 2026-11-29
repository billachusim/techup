import { CheckCircle2, CircleDashed } from "lucide-react";
import {
  gadgetSourceLabel,
  gadgetVerificationLabel,
  type GadgetVerificationStatus,
} from "@/lib/gadgets";

export function VerificationBadge({
  status,
  source,
}: {
  status: GadgetVerificationStatus;
  source: string;
}) {
  const verified = status === "verified";
  const Icon = verified ? CheckCircle2 : CircleDashed;
  return (
    <span
      className={`inline-flex max-w-full items-start gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium leading-4 ${
        verified
          ? "border-primary/25 bg-primary/10 text-link"
          : "border-border bg-muted text-muted-foreground"
      }`}
    >
      <Icon size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>{gadgetVerificationLabel(status, source)}</span>
    </span>
  );
}

export function SourceLink({
  source,
  sourceUrl,
}: {
  source: string;
  sourceUrl: string | null;
}) {
  const label = `Source: ${gadgetSourceLabel(source)}`;
  if (!sourceUrl) return <span className="text-xs text-muted-foreground">{label}</span>;
  return (
    <a
      href={sourceUrl}
      target="_blank"
      rel="nofollow noopener"
      className="inline-flex min-h-6 items-center text-xs font-medium text-link hover:underline"
    >
      {label}
    </a>
  );
}
