import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 画像最適化
  images: {
    formats: ["image/avif", "image/webp"],
  },

  // Anthropic SDK はサーバーサイドのみ
  serverExternalPackages: ["@anthropic-ai/sdk"],
};

export default nextConfig;
