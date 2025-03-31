import dotenv from "dotenv";
import os from "os";
import TerserPlugin from "terser-webpack-plugin";

dotenv.config();

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "/";

/** @type {import('next').NextConfig} */

export default () => {
  global.__CONFIG__ = {
    BASE_PATH,
  };

  /** @type {import('next').NextConfig} */
  const nextConfig = {
    basePath: BASE_PATH === "/" ? undefined : BASE_PATH,
    assetPrefix: BASE_PATH === "/" ? undefined : BASE_PATH,
    compiler: {
      styledComponents: true,
    },

    swcMinify: false, // 这里可以继续使用 swcMinify 为 false
    webpack: (config, { isServer, dev }) => {
      config.resolve.extensionAlias = {
        ".js": [".ts", ".tsx", ".js"],
        ".jsx": [".ts", ".tsx", ".js"],
      };

      if (!isServer) {
        config.resolve.fallback = {
          fs: false,
        };
      }

      config.module.rules.push({
        test: /\.node$/,
        use: [
          {
            loader: "nextjs-node-loader",
            options: {
              flags: os.constants.dlopen.RTLD_NOW,
              outputPath: config.output.path,
            },
          },
        ],
      });

      // 添加 TerserPlugin 配置来保留类名和函数名
      if (!dev && !isServer) {
        config.optimization.minimizer = [
          new TerserPlugin({
            terserOptions: {
              keep_classnames: true,  // 保留类名，防止类名被混淆
              keep_fnames: true,      // 保留函数名
            },
          }),
        ];
      }
      config.optimization.minimize = false

      return config;
    },

    env: {
      NEXT_PUBLIC_USE_MOCK: process.env.NEXT_PUBLIC_USE_MOCK,
      NEXT_PUBLIC_RUNTIME_BASE_PATH: process.env.NEXT_PUBLIC_RUNTIME_BASE_PATH,
      NEXT_PUBLIC_PRIMARY_COLOR: process.env.NEXT_PUBLIC_PRIMARY_COLOR,
      DB_HOST: process.env.DB_HOST,
      DB_PORT: process.env.DB_PORT,
      DB_USER: process.env.DB_USER,
      DB_PASSWORD: process.env.DB_PASSWORD,
      DB_NAME: process.env.DB_NAME,
      REDIS_HOST: process.env.REDIS_HOST,
      REDIS_PORT: process.env.REDIS_PORT,
      REDIS_PASSWORD: process.env.REDIS_PASSWORD,
      REDIS_DB: process.env.REDIS_DB,
      JWT_SECRET: process.env.JWT_SECRET,
      REMOTE_URL: process.env.REMOTE_URL,
    },

    skipTrailingSlashRedirect: true,
    transpilePackages: ["antd", "@ant-design/icons"],
  };

  return nextConfig;
};
