import type { NextConfig } from "next";

// Statični izvoz za GitHub Pages. Verzija 2 se servira na /tri-el-influence-v2/ (zaseban repo
// artme-nx/tri-el-influence-v2); verzija 1 ostaje na /tri-el-influence/ iz grane main i repoa artme-nx/tri-el-influence.
// basePath i assetPrefix vrijede samo za produkcijski build; lokalno je stranica na korijenu.
const basePath = process.env.NODE_ENV === "production" ? "/tri-el-influence-v2" : "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  assetPrefix: basePath || undefined,
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
