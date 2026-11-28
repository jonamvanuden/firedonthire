import { withPayload } from "@payloadcms/next/withPayload";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Type errors are reported in CI (separate step) instead of blocking the deploy build.
  typescript: { ignoreBuildErrors: true },
};

export default withPayload(nextConfig);
