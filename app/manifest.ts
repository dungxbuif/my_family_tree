import type { MetadataRoute } from "next";
import config from "./config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: config.siteName || "Gia Phả Dòng Họ",
    short_name: "Gia Phả",
    description: "Quản lý gia phả dòng họ, sơ đồ thế hệ và lịch giỗ chạp Âm lịch Việt Nam.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#FBF7F0",
    theme_color: "#174D2A",
    lang: "vi",
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon.png",
        sizes: "192x192",
        type: "image/png",
      },
    ],
  };
}
