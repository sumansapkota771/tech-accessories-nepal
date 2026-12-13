/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  async redirects() {
    return [
      {
        source: "/blog/:path*",
        destination: "/tech-articles/:path*",
        permanent: true,
      },
      {
        source: "/blog",
        destination: "/tech-articles",
        permanent: true,
      },
    ]
  },
  webpack: (config, { isServer }) => {
    // Disable persistent disk cache on Windows to prevent chunk race conditions during page data collection
    config.cache = false
    return config
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // SVGs are still allowed (some seed/placeholder art is SVG) but the optimizer
    // wraps them in a CSP sandbox so an uploaded SVG cannot execute script.
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        hostname: "via.placeholder.com",
      },
    ],
  },
}

export default nextConfig
