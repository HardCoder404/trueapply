import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

function clerkFrontendApi() {
  const key = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  if (!key) return "https://*.clerk.accounts.dev";
  const encoded = key.split("_").at(-1) ?? "";
  const host = Buffer.from(encoded, "base64").toString("utf8").replace(/\$$/, "");
  return host ? `https://${host}` : "https://*.clerk.accounts.dev";
}

const clerkApi = clerkFrontendApi();

// The code runner on the challenge page compiles and evaluates candidate
// code in a worker (JavaScript), and loads Python and Postgres as
// WebAssembly; Python comes from the jsdelivr CDN. Only that page gets
// those allowances.
const runnerCdn = "https://cdn.jsdelivr.net";

function contentSecurityPolicy({ runner = false } = {}) {
  const evals = runner
    ? ` 'unsafe-eval' 'wasm-unsafe-eval' ${runnerCdn}`
    : isDev
      ? " 'unsafe-eval'"
      : "";
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${evals} ${clerkApi} https://challenges.cloudflare.com https://*.protect.clerk.com`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://img.clerk.com",
    "font-src 'self' data:",
    `connect-src 'self' ${clerkApi} https://*.protect.clerk.com:* https://clerk-telemetry.com${runner ? ` ${runnerCdn}` : ""}${isDev ? " ws: wss:" : ""}`,
    "worker-src 'self' blob:",
    `frame-src 'self' https://challenges.cloudflare.com https://*.protect.clerk.com`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy() },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Proctored tests use the camera. The policy belongs to the document the
  // visitor first loaded and page changes after that are client-side, so a
  // per-route policy would block the camera for anyone who arrived through
  // another page. Only this origin may ask; the browser still asks the user.
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(), geolocation=(), browsing-topics=()",
  },
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

const privateRouteHeaders = [
  { key: "Cache-Control", value: "no-store, max-age=0" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const privateRoutes = [
  "/dashboard",
  "/onboarding",
  "/seeker/:path*",
  "/recruiter/:path*",
  "/admin",
];

// Next streams metadata into the body for ordinary browsers and blocks for
// crawlers that only read <head>. The default list misses a few link-preview
// bots that matter for the Open Graph cards, so they are added here.
const htmlLimitedBots =
  /[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight|TelegramBot|Mastodon|Bluesky|Pinterest|Embedly|Iframely|Snapchat/i;

// The site's address, fixed into the build so every page, email and link
// agrees on it even where the runtime does not see Vercel's variables.
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || (vercelHost ? `https://${vercelHost}` : "");

const nextConfig: NextConfig = {
  ...(siteUrl ? { env: { NEXT_PUBLIC_SITE_URL: siteUrl } } : {}),
  htmlLimitedBots,
  serverExternalPackages: ["@huggingface/transformers", "undici", "@electric-sql/pglite"],
  // onnxruntime-node picks its native binary at runtime, which file tracing
  // cannot see; ship the Linux x64 one plus the warmed model files to Vercel.
  outputFileTracingIncludes: {
    "/**": [
      ".models/**",
      "node_modules/onnxruntime-node/bin/napi-v6/linux/x64/{onnxruntime_binding.node,libonnxruntime.so.1}",
    ],
  },
  reactStrictMode: true,
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "img.clerk.com" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      ...privateRoutes.map((source) => ({ source, headers: privateRouteHeaders })),
      // Later rules win for the same header, so this replaces the policy on
      // the challenge page only.
      {
        source: "/challenges/:id",
        headers: [
          {
            key: "Content-Security-Policy",
            value: contentSecurityPolicy({ runner: true }),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
