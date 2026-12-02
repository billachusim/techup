import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { NGN_TO_USD_RATE } from "@/lib/fees";
import { fetchVisitorLocation } from "@/hooks/use-visitor-location";

interface CurrencyContextType {
  symbol: string;
  currencyCode: string;
  isNigeria: boolean;
  convertPrice: (ngnAmount: number) => number;
  formatPrice: (ngnAmount: number) => string;
  toggleCurrency: () => void;
}

const CurrencyContext = createContext<CurrencyContextType>({
  symbol: "₦",
  currencyCode: "NGN",
  isNigeria: true,
  convertPrice: (amount) => amount,
  formatPrice: (amount) => `₦${amount.toLocaleString()}`,
  toggleCurrency: () => {},
});


export const CurrencyProvider = ({ children }: { children: ReactNode }) => {
  const [isNigeria, setIsNigeria] = useState(true);
  const [manualOverride, setManualOverride] = useState(false);

  useEffect(() => {
    if (manualOverride) return;
    const detectCountry = async () => {
      // Cloudflare country first (instant); GeoJS (free, no key) only when it is missing.
      const { cc } = await fetchVisitorLocation();
      if (cc) {
        if (cc !== "NG") setIsNigeria(false);
        return;
      }
      try {
        const res = await fetch("https://get.geojs.io/v1/ip/geo.json", { signal: AbortSignal.timeout(5000) });
        const data = await res.json();
        if (data.country_code && data.country_code !== "NG") {
          setIsNigeria(false);
        }
      } catch {
        setIsNigeria(true);
      }
    };
    detectCountry();
  }, [manualOverride]);

  const toggleCurrency = () => {
    setManualOverride(true);
    setIsNigeria((prev) => !prev);
  };

  const convertPrice = (ngnAmount: number): number => {
    if (isNigeria || ngnAmount === 0) return ngnAmount;
    return Math.round(ngnAmount / NGN_TO_USD_RATE);
  };

  // Naira always comes first, so search engines and AI assistants crawling from
  // abroad quote our real naira prices; visitors outside Nigeria also see a
  // rough dollar figure after it.
  const formatPrice = (ngnAmount: number): string => {
    if (ngnAmount === 0) return "₦0";
    const ngn = `₦${ngnAmount.toLocaleString()}`;
    if (isNigeria) return ngn;
    const usd = Math.round(ngnAmount / NGN_TO_USD_RATE);
    return `${ngn} (about $${usd.toLocaleString()})`;
  };

  const symbol = isNigeria ? "₦" : "$";
  const currencyCode = isNigeria ? "NGN" : "USD";

  return (
    <CurrencyContext.Provider value={{ symbol, currencyCode, isNigeria, convertPrice, formatPrice, toggleCurrency }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => useContext(CurrencyContext);
