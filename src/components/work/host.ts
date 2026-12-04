// On work.techfaculty.ng the app lives at "/" (the router maps it to /work internally).
export const onWorkHost = () =>
  typeof window !== "undefined" && window.location.hostname.startsWith("work.");

/** Browser path for the Work app on this address: "/" on work.techfaculty.ng, "/work" elsewhere. */
export const workPath = () => (onWorkHost() ? "/" : "/work");
