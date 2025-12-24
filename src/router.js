import Vue from 'vue'
import VueRouter from 'vue-router'
import Login from './views/Login.vue'
import Register from './views/Register.vue'
import Forgot from './views/Forgot.vue'
import Home from './views/Home.vue'

Vue.use(VueRouter)

const routes = [
  {
    path: '/login',
    name: 'login',
    component: Login
  },
  {
    path: '/register',
    name: 'register',
    component: Register
  },
  {
    path: '/forgot',
    name: 'forgot',
    component: Forgot
  },
  {
    path: '/',
    name: 'home',
    component: Home,
    meta: { requiresAuth: true }
  },
  {
    path: '*',
    redirect: '/'
  }
]

const router = new VueRouter({
  mode: 'hash',
  routes
})

// 验证token有效性的函数
async function validateToken() {
  const token = localStorage.getItem('token')
  if (!token) {
    return false
  }
  
  try {
    // 尝试获取用户信息来验证token
    const { getUserInfo } = await import('./services/userApi')
    const response = await getUserInfo()
    return response && response.data && response.data.code === 0
  } catch (error) {
    // 如果请求失败（401或其他错误），说明token无效
    return false
  }
}

// 清除所有本地存储
function clearLocalStorage() {
  localStorage.removeItem('token')
  localStorage.removeItem('userId')
  localStorage.removeItem('username')
  localStorage.removeItem('name')
  localStorage.removeItem('avatar')
}

// 路由守卫：检查登录状态
router.beforeEach(async (to, from, next) => {
  const publicRoutes = ['/login', '/register', '/forgot']
  const isPublicRoute = publicRoutes.includes(to.path)
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
  const token = localStorage.getItem('token')

  // 如果访问公开路由且已登录，验证token有效性
  if (isPublicRoute && token) {
    const isValid = await validateToken()
    if (isValid) {
      next('/')
      return
    } else {
      // Token无效，清除并留在登录页
      clearLocalStorage()
      next()
      return
    }
  }

  // 如果需要认证，检查token
  if (requiresAuth) {
    if (!token) {
      // 没有token，跳转到登录页
      next('/login')
      return
    }
    
    // 有token，验证有效性
    const isValid = await validateToken()
    if (!isValid) {
      // Token过期或无效，清除本地存储并跳转到登录页，显示提示
      clearLocalStorage()
      next('/login?expired=1')
      return
    }
  }

  // 其他情况正常放行
  next()
})

export default router

