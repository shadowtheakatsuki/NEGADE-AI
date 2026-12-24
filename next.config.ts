import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  outputFileTracingRoot: process.cwd(),
  async rewrites() {
    return [
      {
        source:
          "/:page(workspace|paste|invoice|evaluation|analytics|settings|inventory|orders|invoices|docs)",
        destination: "/",
      },
    ];
  },
  experimental: {
    useTypeScriptCli: false,
    cpus: 2,
    workerThreads: true,
    webpackBuildWorker: false,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
          },
        ],
      },
    ];
  },
};
export default config;
