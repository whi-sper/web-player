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
};

module.exports = nextConfig;
