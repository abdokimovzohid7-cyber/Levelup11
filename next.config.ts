import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function nextConfig(phase: string): NextConfig {
  return {
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
    output: "standalone",
    productionBrowserSourceMaps: false,
    images: {
      unoptimized: true,
    },
    eslint: {
      ignoreDuringBuilds: true,
    },
    outputFileTracingExcludes: {
      "*": [
        "node_modules/sharp/**",
        "node_modules/@img/**",
        "node_modules/@swc/**",
        "node_modules/eslint/**",
        "node_modules/eslint-config-next/**",
        "node_modules/@firebase/eslint-plugin-security-rules/**",
        "node_modules/typescript/**",
        "public/**",
        "src/**",
        ".aistudio/**",
        ".next-dev/**",
      ],
    },
    devIndicators: false,
    experimental: {
      webpackMemoryOptimizations: true,
      optimizePackageImports: ["lucide-react"],
      devtoolSegmentExplorer: false,
    },
    webpack: (config, { dev }) => {
      if (dev && config.output) {
        config.output.chunkLoadTimeout = 240000;
      }
      return config;
    },
  };
}
