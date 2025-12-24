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
      localStorage.removeItem('token')
      localStorage.removeItem('userId')
      localStorage.removeItem('username')
      localStorage.removeItem('name')
      localStorage.removeItem('avatar')
      // 添加提示参数，登录页可以显示提示
      window.location.replace('/#/login?expired=1')
    }
    return Promise.reject(error)
  }
)

// 获取用户信息
export function getUserInfo () {
  return http.get('/auth/user/info')
}

// 更新用户信息
export function updateUserInfo (data) {
  return http.put('/auth/user/info', data)
}

// 上传头像
export function uploadAvatar (formData) {
  return http.post('/auth/user/avatar', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

// 修改密码
export function changePassword (data) {
  return http.post('/auth/user/changePassword', data)
}

// 修改邮箱
export function changeEmail (data) {
  return http.post('/auth/user/changeEmail', data)
}

