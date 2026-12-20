const path = require("node:path")
const webpack = require("webpack")
const HtmlWebpackPlugin = require("html-webpack-plugin")
const MiniCssExtractPlugin = require("mini-css-extract-plugin")

module.exports = (env = {}, argv = {}) => {
  const apiTarget = env.api || process.env.MINI_APP_API_TARGET || "http://localhost:3000"
  const siteUrl = env.site || process.env.MINI_APP_SITE_URL || apiTarget

  return {
    entry: "./src/index.js",
    output: {
      path: path.resolve(__dirname, "dist"),
      filename: "app.[contenthash].js",
      publicPath: "auto",
      clean: true
    },
    devtool: argv.mode === "development" ? "source-map" : false,
    module: {
      rules: [
        {
          test: /\.css$/i,
          use: [MiniCssExtractPlugin.loader, "css-loader"]
        },
        {
          test: /\.(ttf|woff2?)$/i,
          type: "asset/resource",
          generator: { filename: "fonts/[name].[contenthash][ext]" }
        }
      ]
    },
    plugins: [
      new HtmlWebpackPlugin({ template: "./src/index.html" }),
      new MiniCssExtractPlugin({ filename: "app.[contenthash].css" }),
      new webpack.DefinePlugin({ __SITE_URL__: JSON.stringify(siteUrl) })
    ],
    devServer: {
      host: "localhost",
      port: Number(env.port || 8080),
      hot: false,
      proxy: [
        {
          context: ["/api/v1/mini-app", "/uploads"],
          target: apiTarget,
          changeOrigin: false
        }
      ]
    }
  }
}
