import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "CUTRUS", short_name: "CUTRUS", description: "Premium beauty and lifestyle, delivered across Bangladesh", id: "/", start_url: "/", scope: "/", display: "standalone",
    background_color: "#fcf7f3", theme_color: "#5a1830",
    icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
    shortcuts: [{ name: "Shop", url: "/shop" }, { name: "Track order", url: "/track" }] };
}
