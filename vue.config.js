const { defineConfig } = require('@vue/cli-service')
const webpack = require('webpack')

module.exports = defineConfig({
  transpileDependencies: true,
  // 生产环境部署路径，如果部署在根目录则使用 '/'
  // 如果部署在子目录如 /app/，则使用 '/app/'
  publicPath: process.env.NODE_ENV === 'production' ? '/' : '/',
  // 生产环境关闭source map，减小打包体积
  productionSourceMap: false,
  // 输出目录
  outputDir: 'dist',
  devServer: {
    host: '0.0.0.0', // 允许外部访问
    port: 8082, // 前端启动端口
    allowedHosts: 'all', // 允许所有主机访问
    // 完全禁用 WebSocket 服务器，避免 HTTPS 访问时的安全错误
    webSocketServer: false,
    hot: false, // 禁用热重载
    liveReload: false, // 禁用自动刷新
    proxy: {
      '/aichat': {
        target: 'http://localhost:8083', // 后端端口
        changeOrigin: true
      }
    }
  },
  // 通过 webpack 配置排除 WebSocket 客户端代码
  configureWebpack: {
    plugins: [
      // 忽略 webpack-dev-server 的客户端代码
      new webpack.IgnorePlugin({
        resourceRegExp: /webpack-dev-server\/client/
      })
    ]
  }
})
