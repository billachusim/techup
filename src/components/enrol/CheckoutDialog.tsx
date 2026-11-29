import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Mail, MessageCircle, CreditCard } from "lucide-react";
import { useState } from "react";
import { useCurrency } from "@/contexts/CurrencyContext";

interface CheckoutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (
    method: "email" | "whatsapp" | "card",
    payInInstalments: boolean,
  ) => void;
  totalAmount: number;
  /** The deposit and balance when this total can be paid in instalments, else null. */
  instalment?: { deposit: number; balance: number } | null;
  balanceDueDays?: number;
  isLoading?: boolean;
}

export const CheckoutDialog = ({
  open,
  onOpenChange,
  onSubmit,
  totalAmount,
  instalment,
  balanceDueDays,
  isLoading,
}: CheckoutDialogProps) => {
  const [deliveryMethod, setDeliveryMethod] = useState<
    "card" | "whatsapp" | "email"
  >("card");
  const [payInInstalments, setPayInInstalments] = useState(false);
  const { formatPrice } = useCurrency();
  const splitting =
    deliveryMethod === "card" && payInInstalments && !!instalment;

  const handleSubmit = () => {
    onSubmit(deliveryMethod, splitting);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] rounded-2xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Complete Your Enrollment</DialogTitle>
          <DialogDescription>
            Choose your preferred payment or enrollment method
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="rounded-xl border border-border bg-muted/50 p-4 text-center">
            <p className="text-sm text-muted-foreground">Total Amount</p>
            <p className="text-3xl font-bold tracking-tight text-foreground">
              {formatPrice(totalAmount)}
            </p>
            {splitting && instalment && (
              <p className="text-sm text-muted-foreground mt-1">
                Pay {formatPrice(instalment.deposit)} now to start, and{" "}
                {formatPrice(instalment.balance)} within {balanceDueDays} days
                from your dashboard.
              </p>
            )}
          </div>

          {instalment && deliveryMethod === "card" && (
            <RadioGroup
              value={payInInstalments ? "instalments" : "full"}
              onValueChange={(value) =>
                setPayInInstalments(value === "instalments")
              }
              className="grid grid-cols-2 gap-2"
            >
              <Label
                htmlFor="pay-full"
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border p-3 has-[[data-state=checked]]:border-link has-[[data-state=checked]]:bg-muted/50"
              >
                <RadioGroupItem value="full" id="pay-full" />
                <span className="text-sm">Pay in full</span>
              </Label>
              <Label
                htmlFor="pay-instalments"
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border p-3 has-[[data-state=checked]]:border-link has-[[data-state=checked]]:bg-muted/50"
              >
                <RadioGroupItem value="instalments" id="pay-instalments" />
                <span className="text-sm">Pay in 2 instalments</span>
              </Label>
            </RadioGroup>
          )}

          <RadioGroup
            value={deliveryMethod}
            onValueChange={(value) =>
              setDeliveryMethod(value as "card" | "whatsapp" | "email")
            }
          >
            <div className="flex min-h-14 cursor-pointer items-center space-x-3 rounded-xl border border-border p-3 transition-colors hover:border-primary/50 has-[[data-state=checked]]:border-link has-[[data-state=checked]]:bg-muted/50">
              <RadioGroupItem value="card" id="card" />
              <Label
                htmlFor="card"
                className="flex items-center space-x-2 cursor-pointer flex-1"
              >
                <CreditCard aria-hidden="true" className="h-5 w-5 shrink-0 text-link" />
                <div>
                  <p className="font-medium text-foreground">Pay with Card</p>
                  <p className="text-xs text-muted-foreground">
                    Visa, Mastercard, Bank Transfer, USSD, Mobile Money
                  </p>
                </div>
              </Label>
            </div>

            <div className="flex min-h-14 cursor-pointer items-center space-x-3 rounded-xl border border-border p-3 transition-colors hover:border-primary/50 has-[[data-state=checked]]:border-link has-[[data-state=checked]]:bg-muted/50">
              <RadioGroupItem value="whatsapp" id="whatsapp" />
              <Label
                htmlFor="whatsapp"
                className="flex items-center space-x-2 cursor-pointer flex-1"
              >
                <MessageCircle aria-hidden="true" className="h-5 w-5 shrink-0 text-green-700" />
                <div>
                  <p className="font-medium text-foreground">
                    Enroll via WhatsApp
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Send enrollment details & pay via bank transfer
                  </p>
                </div>
              </Label>
            </div>

            <div className="flex min-h-14 cursor-pointer items-center space-x-3 rounded-xl border border-border p-3 transition-colors hover:border-primary/50 has-[[data-state=checked]]:border-link has-[[data-state=checked]]:bg-muted/50">
              <RadioGroupItem value="email" id="email" />
              <Label
                htmlFor="email"
                className="flex items-center space-x-2 cursor-pointer flex-1"
              >
                <Mail aria-hidden="true" className="h-5 w-5 shrink-0 text-link" />
                <div>
                  <p className="font-medium text-foreground">
                    Enroll via Email
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Detailed enrollment request via email
                  </p>
                </div>
              </Label>
            </div>
          </RadioGroup>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-11"
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            className="h-11"
            disabled={isLoading}
          >
            {isLoading
              ? "Processing..."
              : splitting && instalment
                ? `Pay ${formatPrice(instalment.deposit)} now`
                : deliveryMethod === "card"
                  ? "Pay Now"
                  : "Submit Request"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
