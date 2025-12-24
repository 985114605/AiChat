import Vue from 'vue'
import App from './App.vue'
import router from './router' // 导入路由配置
import message from './utils/message' // 导入消息提示工具

Vue.config.productionTip = false

// 将消息提示方法挂载到 Vue 原型上
Vue.prototype.$message = message

// 应用启动时检查token有效性
async function checkTokenOnStartup() {
  const token = localStorage.getItem('token')
  if (!token) {
    return
  }
  
  // 如果当前不在登录页，验证token
  const currentPath = window.location.hash.replace('#', '') || '/'
  const publicRoutes = ['/login', '/register', '/forgot']
  const isPublicRoute = publicRoutes.some(route => currentPath.startsWith(route))
  
  if (!isPublicRoute) {
    try {
      const { getUserInfo } = await import('./services/userApi')
      await getUserInfo()
      // 如果成功，token有效，继续
    } catch (error) {
      // Token无效或过期，清除本地存储并跳转到登录页
      if (error.response && error.response.status === 401) {
        localStorage.removeItem('token')
        localStorage.removeItem('userId')
        localStorage.removeItem('username')
        localStorage.removeItem('name')
        localStorage.removeItem('avatar')
        window.location.replace('/#/login?expired=1')
      }
    }
  }
}

// 启动应用
checkTokenOnStartup().then(() => {
  new Vue({
    router, // 将路由实例注入 Vue 根实例
    render: h => h(App)
  }).$mount('#app')
})
