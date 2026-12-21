import type { NextConfig } from "next";
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
const diagnostics = dsn ? new URL(dsn) : null;
if (diagnostics && diagnostics.protocol !== "https:") {
  throw new Error("Sentry requires an HTTPS DSN");
}
const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  serverExternalPackages: ["onnxruntime-web", "tesseract.js", "sharp"],
  outputFileTracingIncludes: {
    "/api/analyze": [
      "./public/engines/*.onnx",
      "./public/engines/*.gz",
      "./node_modules/tesseract.js*/**/*",
      "./node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.*",
    ],
  },
  async headers() {
    return [
      {
        source: "/engines/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
      {
        source: "/:path*",
        headers: [
          {
            key: "Permissions-Policy",
            value:
              "camera=(self), microphone=(self), geolocation=(self), on-device-speech-recognition=(self)",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'" +
              (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "") +
              "; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' blob: data:; media-src 'self' blob:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' blob: data: https://en.wikipedia.org https://hi.wikipedia.org" +
              (diagnostics ? " " + diagnostics.origin : ""),
          },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};
export default config;
