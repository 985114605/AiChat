import axios from 'axios'

const http = axios.create({
  baseURL: '/aichat/api',
  timeout: 120000 // 默认 2 分钟，给AI足够的思考时间
})

// 请求拦截器，添加 JWT token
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
  res => res.data,
  err => {
    if (err.response && err.response.status === 401) {
      // Token 过期或无效，清除本地存储并重定向到登录页
      localStorage.removeItem('token')
      localStorage.removeItem('userId')
      localStorage.removeItem('username')
      localStorage.removeItem('name')
      localStorage.removeItem('avatar')
      // 添加提示参数，登录页可以显示提示
      window.location.replace('/#/login?expired=1')
    }
    console.error('API 请求失败', err)
    return Promise.reject(err)
  }
)

export function createSession (payload) {
  return http.post('/sessions', payload, {
    timeout: 120000 // 2 分钟超时，创建会话可能需要调用AI生成标题
  })
}

export function listSessions (type) {
  return http.get('/sessions', { 
    params: { type },
    timeout: 120000 // 2 分钟超时
  })
}

export function listMessages (sessionId) {
  return http.get(`/sessions/${sessionId}/messages`, {
    timeout: 120000 // 2 分钟超时
  })
}

export function sendChat (payload, timeout) {
  // 确保使用 2 分钟超时，给AI足够的思考时间
  const config = {
    timeout: timeout || 120000
  }
  return http.post('/chat', payload, config)
}

export function uploadImages (files) {
  const formData = new FormData()
  files.forEach(f => formData.append('files', f))
  return http.post('/upload', formData, {
    // 图片上传和后续处理可能需要较长时间，使用 2 分钟超时
    timeout: 120000,
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}

export function initGameFirstMessage (sessionId) {
  return http.post(`/sessions/${sessionId}/game/init`, {}, {
    timeout: 120000 // 2 分钟超时
  })
}

export function initPersonaFirstMessage (sessionId) {
  return http.post(`/sessions/${sessionId}/persona/init`, {}, {
    timeout: 120000 // 2 分钟超时
  })
}

export function renameSession (sessionId, newTitle) {
  return http.put(`/sessions/${sessionId}/title`, { title: newTitle })
}

export function deleteSession (sessionId) {
  return http.delete(`/sessions/${sessionId}`)
}


