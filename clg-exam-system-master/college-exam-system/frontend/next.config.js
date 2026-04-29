/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_API_URL:
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api",
    NEXT_PUBLIC_FLASK_API_URL:
      process.env.NEXT_PUBLIC_FLASK_API_URL || "http://localhost:5000/api",
  },
  async rewrites() {
    return [
      {
        source: "/api/php/:path*",
        destination: "http://localhost:8000/api/:path*",
      },
      {
        source: "/api/flask/:path*",
        destination: "http://localhost:5000/api/:path*",
      },
    ];
  },
};

module.exports = nextConfig;
