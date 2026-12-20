/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Native / heavy server-only packages used by app/api/generate-qr
  serverExternalPackages: ['sharp', 'jimp', '@napi-rs/canvas'],
}

module.exports = nextConfig
