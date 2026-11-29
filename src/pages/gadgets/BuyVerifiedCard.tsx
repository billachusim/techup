import { ShieldCheck, MessageCircle } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { verifiedWhatsAppUrl } from "@/lib/gadgets";

/** "Buy it verified" call to action: our runner checks the item on video before we pay the shop. */
export default function BuyVerifiedCard({ item }: { item?: string }) {
  return (
    <div className="rounded-xl border border-primary/40 bg-primary/5 p-5">
      <p className="flex items-center gap-2 font-semibold"><ShieldCheck size={18} className="text-link" /> Buy it verified from Computer Village</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Our runner checks the exact unit live on video with you (IMEI, locks, battery, seal) before we pay the shop, then we deliver. Service fee from ₦5,000.
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <Button asChild>
          <a href={verifiedWhatsAppUrl(item)} target="_blank" rel="noopener noreferrer"><MessageCircle className="mr-1.5" size={16} /> Order on WhatsApp</a>
        </Button>
        <Button asChild variant="outline">
          <Link to="/gadgets/buy-verified">How it works</Link>
        </Button>
      </div>
    </div>
  );
}
