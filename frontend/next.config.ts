import type { NextConfig } from "next";

const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // El navegador llama a /api/... en este mismo dominio y Next lo reenvía a Spring Boot.
  // Así la cookie de sesión es propia y no la bloquean Safari ni otros navegadores.
  rewrites: async () => [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }],
  images: {
    // Fotos de producto servidas desde Cloudinary
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
