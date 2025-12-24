import axios from 'axios'

const http = axios.create({
  baseURL: '/aichat',
  timeout: 30000
})

// 请求拦截器
http.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  error => {
    return Promise.reject(error)
  }
)

// 响应拦截器
http.interceptors.response.use(
  response => {
    return response
  },
  error => {
    if (error.response && error.response.status === 401) {
      // Token 过期或无效，清除本地存储并重定向到登录页
      localStorage.removeItem('token')
      localStorage.removeItem('userId')
      localStorage.removeItem('username')
      localStorage.removeItem('name')
      localStorage.removeItem('avatar')
      // 使用 replace 避免在历史记录中留下登录页
      // 添加提示参数，登录页可以显示提示
      window.location.replace('/#/login?expired=1')
    }
    return Promise.reject(error)
  }
)

// 生成验证码
export function generateCaptcha () {
  return http.get('/auth/captcha')
}

// 发送邮箱验证码
export function sendEmailCode (email, scene) {
  return http.post('/auth/sendEmailCode', { email, scene })
}

// 检查字段唯一性
export function checkUnique (fieldType, fieldValue) {
  return http.post('/auth/checkUnique', { fieldType, fieldValue })
}

// 用户注册
export function register (data) {
  return http.post('/auth/register', data)
}

// 密码登录
export function login (data) {
  return http.post('/auth/login', data)
}

// 邮箱登录
export function emailLogin (data) {
  return http.post('/auth/emailLogin', data)
}

// 发送找回密码邮箱验证码
export function sendForgotEmailCode (email) {
  return http.post('/auth/forgot/sendEmailCode', { email })
}

// 找回密码
export function resetPassword (data) {
  return http.post('/auth/forgot/resetPassword', data)
}

