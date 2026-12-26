const prod = process.env.NODE_ENV === "production";
const security = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  ...(prod ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
];
/** @type {import('next').NextConfig} */
const tunnels = ["*.devtunnels.ms", "*.inc1.devtunnels.ms", "*.ngrok-free.app", "*.ngrok.app", "*.trycloudflare.com", "*.loca.lt"];
export default {
  devIndicators: false, // hides the round "N" dev button
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: security }],
  allowedDevOrigins: tunnels,
  experimental: {
    // Server actions (profile with certificate images, etc.) can carry images; default limit is only 1 MB.
    serverActions: { bodySizeLimit: "12mb", allowedOrigins: prod ? [] : ["localhost:3000", "127.0.0.1:3000", ...tunnels] },
  },
};
