import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

// On work.techfaculty.ng the Work app lives at the root: the address bar shows "/" (and
// "/?c=..."), while the router still matches the /work route. The server serves /work for "/".
const onWorkHost = () =>
  typeof window !== "undefined" && window.location.hostname.startsWith("work.");
const workRewrite = {
  input: ({ url }: { url: URL }) => {
    if (!onWorkHost() || url.pathname !== "/") return undefined;
    const u = new URL(url);
    u.pathname = "/work";
    return u;
  },
  output: ({ url }: { url: URL }) => {
    if (!onWorkHost() || url.pathname !== "/work") return undefined;
    const u = new URL(url);
    u.pathname = "/";
    return u;
  },
};

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    rewrite: workRewrite,
  });

  return router;
};
