/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config, options) => {
    if (options.dev) {
      config.devtool = "eval-cheap-module-source-map";
    }

    config.module.rules.push({
      test: /\.worker\.js$/,
      use: [{ loader: "worker-loader" }],
    });
    return config;
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Cross-Origin-Embedder-Policy",
            value: "require-corp",
          },
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin",
          },
          {
            key: "Access-Control-Allow-Origin",
            value: "*",
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
