import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    // work.techfaculty.ng shows Tech Faculty Work at "/" (a clean address); inside the router it is /work.
    rewrite: {
      input: ({ url }) => {
        if (url.hostname.startsWith("work.") && url.pathname === "/") {
          url.pathname = "/work";
          return url;
        }
        return undefined;
      },
      output: ({ url }) => {
        if (url.hostname.startsWith("work.") && url.pathname === "/work") {
          url.pathname = "/";
          return url;
        }
        return undefined;
      },
    },
  });

  return router;
};
