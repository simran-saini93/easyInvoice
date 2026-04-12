/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  reactCompiler: true,

   experimental: {
    serverComponentsExternalPackages: ["puppeteer"],
  },
};



export default nextConfig;
