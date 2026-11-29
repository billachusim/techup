import { useLocation } from "@/lib/router-compat";
import { useEffect } from "react";
import { HelpfulLinks } from "@/components/HelpfulLinks";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-muted/40 px-4 py-16 text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-link">Tech Faculty</p>
      <div className="space-y-3">
        <p className="text-6xl font-bold tracking-tight text-foreground">404</p>
        <h1 className="text-2xl font-bold text-foreground">Oops! Page not found</h1>
        <p className="mx-auto max-w-sm text-muted-foreground">
          The page you're looking for may have moved. Try one of these instead.
        </p>
      </div>
      <HelpfulLinks />
    </main>
  );
};

export default NotFound;
