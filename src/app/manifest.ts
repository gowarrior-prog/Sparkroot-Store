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
    lang: "en",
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
    // Chrome shows these in its full install screen
    screenshots: [
      {
        src: "/screenshots/home.webp",
        sizes: "780x1688",
        type: "image/webp",
        form_factor: "narrow",
        label: "SparkRoot home page",
      },
      {
        src: "/screenshots/help.webp",
        sizes: "780x1688",
        type: "image/webp",
        form_factor: "narrow",
        label: "Message the store",
      },
      {
        src: "/screenshots/desktop.webp",
        sizes: "1280x720",
        type: "image/webp",
        form_factor: "wide",
        label: "SparkRoot on a computer",
      },
    ],
    shortcuts: [
      { name: "Shop", url: "/shop" },
      { name: "My orders", url: "/orders" },
      { name: "Cart", url: "/cart" },
    ],
  };
}
