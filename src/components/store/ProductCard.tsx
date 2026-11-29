import { MessageCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import ProductGallery from "./ProductGallery";
import {
  formatNaira,
  productWhatsAppUrl,
  type StoreProduct,
} from "@/data/storeProducts";

interface ProductCardProps {
  product: StoreProduct;
  onOpenDetails: (product: StoreProduct) => void;
}

const ProductCard = ({ product, onOpenDetails }: ProductCardProps) => (
  <Card className="flex h-full flex-col overflow-hidden rounded-2xl border-border bg-card shadow-sm transition-colors hover:border-link">
    <ProductGallery
      images={product.images}
      className="aspect-square rounded-none"
    />

    <CardContent className="flex flex-1 flex-col gap-3 p-5">
      <div className="flex min-h-7 flex-wrap gap-1.5">
        {product.badges.slice(0, 2).map((badge) => (
          <Badge
            key={badge}
            variant="secondary"
            className="px-3 py-1 text-[11px] font-medium"
          >
            {badge}
          </Badge>
        ))}
      </div>

      <div>
        <h3 className="text-lg font-semibold leading-snug tracking-tight">
          {product.name}
        </h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
          {product.shortDescription}
        </p>
      </div>

      <div className="mt-auto flex items-baseline gap-2 border-t border-border pt-4">
        <span className="text-xl font-bold">{formatNaira(product.price)}</span>
        {product.compareAtPrice && (
          <span className="text-sm text-muted-foreground line-through">
            {formatNaira(product.compareAtPrice)}
          </span>
        )}
      </div>
    </CardContent>

    <CardFooter className="flex flex-col gap-2 p-5 pt-0">
      <Button asChild className="h-12 w-full rounded-xl">
        <a
          href={productWhatsAppUrl(product)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Order ${product.name} on WhatsApp`}
        >
          <MessageCircle size={18} /> Order on WhatsApp
        </a>
      </Button>
      <Button
        variant="ghost"
        className="h-11 w-full rounded-xl"
        onClick={() => onOpenDetails(product)}
      >
        View details &amp; specs
      </Button>
      <p className="text-center text-[11px] text-muted-foreground">
        Pay on delivery available · Nationwide delivery
      </p>
    </CardFooter>
  </Card>
);

export default ProductCard;
