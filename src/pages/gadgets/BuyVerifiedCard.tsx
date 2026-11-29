import { ShieldCheck, MessageCircle } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { verifiedWhatsAppUrl } from "@/lib/gadgets";

/** "Buy it verified" call to action: our runner checks the item on video before we pay the shop. */
export default function BuyVerifiedCard({ item }: { item?: string }) {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-primary/30 bg-primary/5 p-5 shadow-sm sm:p-6">
      <p className="flex items-start gap-3 text-lg font-semibold leading-snug">
        <ShieldCheck
          size={22}
          aria-hidden="true"
          className="mt-0.5 shrink-0 text-link"
        />{" "}
        Buy it verified from Computer Village
      </p>
      <p className="mb-6 mt-4 text-sm leading-relaxed text-muted-foreground">
        Our runner checks the exact unit live on video with you (IMEI, locks,
        battery, seal) before we pay the shop, then we deliver. Service fee from
        ₦5,000.
      </p>
      <div className="mt-auto grid gap-3 min-[480px]:grid-cols-2">
        <Button asChild className="min-h-12 w-full px-3 text-sm">
          <a
            href={verifiedWhatsAppUrl(item)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle className="mr-1.5" size={16} /> Order on WhatsApp
          </a>
        </Button>
        <Button
          asChild
          variant="outline"
          className="min-h-12 w-full bg-background px-3 text-sm"
        >
          <Link to="/gadgets/buy-verified">How it works</Link>
        </Button>
      </div>
    </div>
  );
}
