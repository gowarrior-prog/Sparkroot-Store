import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "SparkRoot — Everything Store",
    short_name: "SparkRoot",
    description:
      "Watches, fashion, mobile accessories, kitchen, jewellery, toys and more.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F7F7F5",
    theme_color: "#0B0B0C",
    categories: ["shopping"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      { name: "Shop", url: "/shop" },
      { name: "My orders", url: "/orders" },
      { name: "Cart", url: "/cart" },
    ],
  };
}
