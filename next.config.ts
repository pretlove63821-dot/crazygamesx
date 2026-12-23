import type { NextConfig } from "next";

// Building the page reads about 400 public pages, which takes longer than the default 60 seconds allows for.
export default { staticPageGenerationTimeout: 280 } satisfies NextConfig;
