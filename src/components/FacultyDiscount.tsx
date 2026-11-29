import { ShoppingBag, Percent } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/router-compat";

const FacultyDiscount = () => {
  return (
    <section className="bg-primary/5 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-10">
          <div className="flex flex-col md:flex-row items-center gap-8">
            {/* Icon Section */}
            <div className="flex-shrink-0">
              <div className="relative">
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-[hsl(180,100%,45%)] flex items-center justify-center shadow-lg">
                  <ShoppingBag className="w-12 h-12 text-background" />
                </div>
                <div className="absolute -top-2 -right-2 w-12 h-12 rounded-full bg-accent flex items-center justify-center border-4 border-background shadow-md">
                  <Percent className="w-6 h-6 text-accent-foreground" />
                </div>
              </div>
            </div>

            {/* Content Section */}
            <div className="flex-1 text-center md:text-left">
              <p className="text-xl md:text-2xl font-semibold text-foreground">
                Buy recommended laptops, gadgets and accessories at 50% discount from our tech store.
              </p>
            </div>

            {/* CTA Button */}
            <div className="flex-shrink-0">
              <Link to="/tech-store">
                <Button
                  size="lg"
                  className="h-12 w-full font-semibold sm:w-auto"
                >
                  <ShoppingBag className="mr-2" size={20} />
                  Shop Now
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FacultyDiscount;
