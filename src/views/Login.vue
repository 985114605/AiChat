<template>
  <div class="login-page">
    <div class="hyperspeed-background">
      <Hyperspeed :effect-options="effectOptions" />
    </div>
    <div class="login-container">
      <div class="login-card">
        <div class="card-header">
          <div class="title-container" @click.stop="handleTitleClick">
            <FallingText
              v-if="titleClicked"
              :key="'title-falling-text'"
              ref="titleFallingText"
              :text="['云知星语AI助手', '请登录您的账号']"
              trigger="auto"
              :gravity="0.1"
              :mouse-constraint-stiffness="0.1"
              class="falling-text-unified"
            />
            <div v-if="!titleClicked" class="title-content">
              <h1 class="system-title">云知星语AI助手</h1>
              <p class="card-sub">请登录您的账号</p>
            </div>
          </div>
        </div>

        <div class="login-mode-switch">
          <div class="mode-indicator" :style="modeIndicatorStyle"></div>
          <span
            :class="['mode-item', loginMode === 'password' ? 'active' : '']"
            @click="switchLoginMode('password')"
          >
            密码登录
          </span>
          <span
            :class="['mode-item', loginMode === 'email' ? 'active' : '']"
            @click="switchLoginMode('email')"
          >
            邮箱登录
          </span>
        </div>

        <div v-if="loginMode === 'password'" class="password-login-form" @keyup.enter="handleLogin">
          <div class="form-group">
            <div class="input-wrapper">
              <svg class="input-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12" cy="8" r="4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
              <input
                v-model="passwordForm.username"
                type="text"
                placeholder="请输入账号"
                class="form-input"
                @blur="validateUsername"
              />
            </div>
            <div v-if="usernameError" class="field-error">{{ usernameError }}</div>
          </div>

          <div class="form-group">
            <div class="input-wrapper">
              <svg class="input-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="3" y="11" width="18" height="11" rx="2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
              <input
                v-model="passwordForm.password"
                type="password"
                placeholder="请输入密码"
                class="form-input"
                @blur="validatePassword"
              />
            </div>
            <div v-if="passwordError" class="field-error">{{ passwordError }}</div>
          </div>

          <div class="form-group code-group">
            <div class="input-wrapper">
              <svg class="input-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <input
                v-model="passwordForm.code"
                type="text"
                placeholder="请输入验证码"
                class="form-input code-input"
                maxlength="4"
              />
              <div class="captcha-btn" @click="generateCaptcha">
                <span
                  v-for="(char, index) in captcha"
                  :key="index"
                  class="captcha-char"
                  :style="{
                    color: char.color,
                    transform: char.rotate,
                    fontSize: char.size
                  }"
                >
                  {{ char.text }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="email-login-form" @keyup.enter="handleLogin">
          <div class="form-group">
            <div class="input-wrapper">
              <svg class="input-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <path d="m3 7 9 6 9-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <input
                v-model="emailForm.email"
                type="email"
                placeholder="请输入邮箱账号"
                class="form-input"
                @blur="validateEmail"
              />
            </div>
            <div v-if="emailError" class="field-error">{{ emailError }}</div>
          </div>

          <div class="form-group code-group">
            <div class="input-wrapper">
              <svg class="input-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="3" y="8" width="18" height="4" rx="1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <path d="M7 8V6a5 5 0 0 1 10 0v2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <circle cx="12" cy="16" r="3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <path d="M12 13v3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
              <input
                v-model="emailForm.emailCode"
                type="text"
                placeholder="邮箱验证码"
                class="form-input code-input"
                maxlength="4"
              />
              <button
                class="send-email-code-btn"
                :disabled="!emailCanSend"
                :loading="emailSending"
                @click="sendEmailCode"
              >
                <span v-if="emailCodeCountdown === 0">发送验证码</span>
                <span v-else>{{ emailCodeCountdown }} 秒后可重发</span>
              </button>
            </div>
          </div>
        </div>

        <div class="login-btn-wrapper" @keyup.enter="handleLogin">
          <button class="login-btn" :disabled="loading" @click="handleLogin">
            <span v-if="!loading">登录</span>
            <span v-else>登录中...</span>
          </button>
        </div>

        <div class="forgot-link">
          <span class="forgot-text" @click="goForgot">忘记密码？</span>
        </div>

        <div class="register-links">
          <button class="register-btn" @click="goRegister">
            <i class="el-icon-user"></i>
            <span>注册账号</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { generateCaptcha, login, emailLogin, sendEmailCode } from '@/services/authApi'
import Hyperspeed from '@/components/Hyperspeed.vue'
import { hyperspeedPresets } from '@/components/HyperspeedPresets.js'
import FallingText from '@/components/FallingText.vue'

export default {
  name: 'LoginPage',
  components: {
    Hyperspeed,
    FallingText
  },
  data () {
    return {
      loginMode: 'password',
      effectOptions: hyperspeedPresets.one,
      titleClicked: false,
      loading: false,
      passwordForm: {
        username: '',
        password: '',
        code: ''
      },
      emailForm: {
        email: '',
        emailCode: ''
      },
      captcha: [],
      captchaText: '',
      captchaKey: '',
      usernameError: '',
      passwordError: '',
      emailError: '',
      emailCodeCountdown: 0,
      emailCountdownTimer: null,
      emailSending: false
    }
  },
  computed: {
    emailCanSend () {
      return !this.emailSending && this.emailCodeCountdown === 0 && this.emailForm.email
    },
    modeIndicatorStyle () {
      const index = this.loginMode === 'password' ? 0 : 1
      return {
        transform: `translateX(${index * 100}%)`
      }
    }
  },
  mounted () {
    console.log('hello，这里是控制台被你发现啦！(*^▽^*)')
    console.log('不许爬我的页面数据！！！我的服务器遭不住！也没什么好爬的...')
    console.log('这个项目只用于娱乐，有什么bug欢迎联系我:985114605@qq.com')
    console.log('登录页面有一个小彩蛋~你发现了吗？')
    this.generateCaptcha()
    
    // 检查是否是token过期跳转过来的
    const urlParams = new URLSearchParams(window.location.search)
    if (urlParams.get('expired') === '1') {
      this.$message.warning('请重新登录', 4000)
      // 清除URL参数，避免刷新后重复提示
      const newUrl = window.location.pathname + window.location.hash.split('?')[0]
      window.history.replaceState({}, '', newUrl)
    }
  },
  beforeDestroy () {
    if (this.emailCountdownTimer) {
      clearInterval(this.emailCountdownTimer)
    }
  },
  methods: {
    handleTitleClick () {
      // 触发整体下落动画，只触发一次
      // 确保状态持久化，即使组件重新渲染也不会丢失
      if (!this.titleClicked) {
        // 在切换之前，保存 title-container 的原始高度
        this.$nextTick(() => {
          const titleContainer = this.$el?.querySelector('.title-container')
          if (titleContainer && !titleContainer.dataset.originalHeight) {
            const originalHeight = titleContainer.offsetHeight
            titleContainer.dataset.originalHeight = originalHeight.toString()
            // 设置固定高度，保持原始高度不变
            titleContainer.style.height = `${originalHeight}px`
            titleContainer.style.minHeight = `${originalHeight}px`
          }
        })
        
        this.titleClicked = true
        // 确保 FallingText 组件正确启动
        this.$nextTick(() => {
          if (this.$refs.titleFallingText) {
            // 如果组件还没有启动，手动触发
            if (!this.$refs.titleFallingText.effectStarted) {
              this.$refs.titleFallingText.effectStarted = true
            }
          }
        })
        // 不再自动恢复，保持散落状态
      }
    },
    switchLoginMode (mode) {
      // 切换登录模式时，保持 titleClicked 状态不变
      this.loginMode = mode
      if (mode === 'password') {
        this.generateCaptcha()
      }
    },
    async generateCaptcha () {
      try {
        const res = await generateCaptcha()
        if (res.data && res.data.code === 0) {
          this.captchaKey = res.data.key
          const captchaText = res.data.captcha
          this.captchaText = captchaText
          const colors = ['#1a1a1a', '#2d3748', '#1e3a8a', '#7c2d12', '#581c87', '#064e3b', '#000000']
          const sizes = ['14px', '15px', '16px', '17px', '18px']
          this.captcha = captchaText.split('').map(char => ({
            text: char,
            color: colors[Math.floor(Math.random() * colors.length)],
            rotate: `rotate(${Math.floor(Math.random() * 60) - 30}deg)`,
            size: sizes[Math.floor(Math.random() * sizes.length)]
          }))
        }
      } catch (e) {
        console.error('生成验证码失败', e)
        // 如果API失败，使用本地生成
        this.generateLocalCaptcha()
      }
    },
    generateLocalCaptcha () {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
      const colors = ['#1a1a1a', '#2d3748', '#1e3a8a', '#7c2d12', '#581c87', '#064e3b', '#000000']
      const sizes = ['14px', '15px', '16px', '17px', '18px']
      let captchaText = ''
      for (let i = 0; i < 4; i++) {
        captchaText += chars.charAt(Math.floor(Math.random() * chars.length))
      }
      this.captchaText = captchaText
      this.captcha = captchaText.split('').map(char => ({
        text: char,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotate: `rotate(${Math.floor(Math.random() * 60) - 30}deg)`,
        size: sizes[Math.floor(Math.random() * sizes.length)]
      }))
    },
    validateUsername () {
      if (!this.passwordForm.username) {
        this.usernameError = '账号不能为空'
      } else {
        this.usernameError = ''
      }
    },
    validatePassword () {
      if (!this.passwordForm.password) {
        this.passwordError = '密码不能为空'
      } else {
        this.passwordError = ''
      }
    },
    validateEmail () {
      const email = this.emailForm.email
      if (!email) {
        this.emailError = '邮箱不能为空'
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        this.emailError = '请输入正确的邮箱格式'
      } else {
        this.emailError = ''
      }
    },
    async sendEmailCode () {
      if (!this.emailForm.email) {
        this.$message.warning('请先输入邮箱地址')
        return
      }
      this.validateEmail()
      if (this.emailError) {
        return
      }
      if (!this.emailCanSend) return

      this.emailSending = true
      try {
        const res = await sendEmailCode(this.emailForm.email, 'login')
        if (res.data && res.data.code === 0) {
          this.$message.success('验证码已发送，请查收邮箱')
          this.startEmailCountdown()
        } else {
          this.$message.error(res.data.msg || '发送验证码失败')
        }
      } catch (e) {
        this.$message.error('发送验证码失败，请稍后再试')
      } finally {
        this.emailSending = false
      }
    },
    startEmailCountdown () {
      if (this.emailCountdownTimer) {
        clearInterval(this.emailCountdownTimer)
      }
      this.emailCodeCountdown = 60
      this.emailCountdownTimer = setInterval(() => {
        if (this.emailCodeCountdown > 0) {
          this.emailCodeCountdown--
        } else {
          clearInterval(this.emailCountdownTimer)
          this.emailCountdownTimer = null
        }
      }, 1000)
    },
    async handleLogin () {
      if (this.loading) return

      // 验证表单
      if (this.loginMode === 'password') {
        this.validateUsername()
        this.validatePassword()
        if (this.usernameError || this.passwordError) {
          return
        }
        if (!this.passwordForm.code) {
          this.$message.warning('请输入验证码')
          return
        }
        if (!this.captchaText) {
          this.$message.warning('验证码未生成，请刷新验证码')
          this.generateCaptcha()
          return
        }
        if (this.passwordForm.code.toLowerCase() !== this.captchaText.toLowerCase()) {
          this.$message.error('验证码错误')
          this.generateCaptcha()
          this.passwordForm.code = ''
          return
        }
      } else {
        this.validateEmail()
        if (this.emailError) {
          return
        }
        if (!this.emailForm.emailCode) {
          this.$message.warning('请输入邮箱验证码')
          return
        }
      }

      this.loading = true
      try {
        let res
        if (this.loginMode === 'password') {
          res = await login({
            username: this.passwordForm.username,
            password: this.passwordForm.password,
            code: this.passwordForm.code,
            key: this.captchaKey
          })
        } else {
          res = await emailLogin({
            email: this.emailForm.email,
            emailCode: this.emailForm.emailCode
          })
        }

        if (res.data && res.data.code === 0) {
          // 保存 token 和用户信息
          localStorage.setItem('token', res.data.token)
          localStorage.setItem('userId', res.data.userId)
          localStorage.setItem('username', res.data.username)
          localStorage.setItem('name', res.data.name)
          // 保存头像（如果返回了头像）
          if (res.data.data) {
            localStorage.setItem('avatar', res.data.data)
          }

          this.$message.success('登录成功')
          // 跳转到首页
          this.$router.push('/')
        } else {
          this.$message.error(res.data.msg || '登录失败')
          if (this.loginMode === 'password') {
            this.generateCaptcha()
          }
        }
      } catch (e) {
        this.$message.error('登录失败，请稍后再试')
        if (this.loginMode === 'password') {
          this.generateCaptcha()
        }
      } finally {
        this.loading = false
      }
    },
    goForgot () {
      this.$router.push('/forgot')
    },
    goRegister () {
      this.$router.push('/register')
    }
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  position: relative;
  overflow: hidden;
}

.hyperspeed-background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
}

.login-container {
  width: 100%;
  max-width: 440px;
  position: relative;
  z-index: 1;
}

.login-card {
  background: radial-gradient(circle at top left, rgba(15, 23, 42, 0.9), rgba(15, 23, 42, 0.98));
  border: 1px solid rgba(51, 65, 85, 0.9);
  border-radius: 16px;
  padding: 40px 35px;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.95);
}

.card-header {
  text-align: center;
  margin-bottom: 30px;
}

.system-title {
  font-size: 26px;
  font-weight: 700;
  color: #e5e7eb;
  margin: 0 0 6px 0;
  cursor: pointer;
  min-height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: visible;
  z-index: 2;
}

.title-container {
  position: relative;
  overflow: visible;
  z-index: 2;
  cursor: pointer;
  min-height: 60px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
}

.title-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.card-sub {
  font-size: 14px;
  color: #9ca3af;
  margin: 8px 0 0 0;
  min-height: 20px;
}

.falling-text-unified {
  width: 100%;
  min-height: 60px;
  display: inline-block;
  position: relative;
  z-index: 1;
}

.login-mode-switch {
  display: flex;
  position: relative;
  margin-bottom: 28px;
  padding: 4px;
  background: rgba(30, 64, 175, 0.2);
  border-radius: 999px;
  overflow: hidden;
}

.mode-indicator {
  position: absolute;
  top: 4px;
  left: 4px;
  width: calc((100% - 8px) / 2);
  height: calc(100% - 8px);
  border-radius: 999px;
  background: linear-gradient(135deg, #38bdf8, #4f46e5);
  box-shadow: 0 8px 24px rgba(56, 189, 248, 0.25);
  transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
  z-index: 0;
}

.mode-item {
  flex: 1;
  text-align: center;
  padding: 10px 0;
  font-size: 14px;
  border-radius: 999px;
  cursor: pointer;
  color: rgba(229, 231, 235, 0.6);
  transition: all 0.3s ease;
  position: relative;
  z-index: 1;
  user-select: none;

  &.active {
    color: #fff;
    font-weight: 700;
  }
}

.form-group {
  margin-bottom: 20px;

  .input-wrapper {
    position: relative;
    display: flex;
    align-items: center;
  }

  .input-icon {
    position: absolute;
    left: 18px;
    z-index: 2;
    width: 20px;
    height: 20px;
    color: #38bdf8;
    pointer-events: none;
    flex-shrink: 0;
  }

  .form-input {
    width: 100%;
    height: 56px;
    line-height: 56px;
    padding-left: 52px;
    padding-right: 20px;
    border: 1px solid rgba(148, 163, 184, 0.5);
    border-radius: 16px;
    background: rgba(15, 23, 42, 0.6);
    font-size: 16px;
    color: #e5e7eb;
    transition: all 0.3s ease;

    &:focus {
      outline: none;
      border-color: #38bdf8;
      background: rgba(15, 23, 42, 0.8);
      box-shadow: 0 0 0 4px rgba(56, 189, 248, 0.1);
    }

    &::placeholder {
      color: rgba(156, 163, 175, 0.6);
    }
  }

  &.code-group {
    .code-input {
      padding-right: 130px;
    }
  }
}

.field-error {
  font-size: 12px;
  color: #ef4444;
  margin-top: 4px;
  padding-left: 18px;
}

.captcha-btn {
  position: absolute;
  right: 6px;
  height: 44px;
  width: 118px;
  background: linear-gradient(135deg, #38bdf8, #4f46e5);
  border-radius: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-weight: 700;
  letter-spacing: 1px;
  box-shadow: 0 2px 10px rgba(56, 189, 248, 0.3);
  transition: all 0.3s ease;
  user-select: none;
  z-index: 1;
  border: none;

  &:hover {
    transform: scale(1.05);
  }

  .captcha-char {
    margin: 0 2px;
    font-weight: 700;
    letter-spacing: 1px;
  }
}

.send-email-code-btn {
  position: absolute;
  right: 6px;
  height: 44px;
  padding: 0 14px;
  border-radius: 12px;
  border: none;
  background: linear-gradient(135deg, #38bdf8, #4f46e5);
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  box-shadow: 0 2px 10px rgba(56, 189, 248, 0.3);
  transition: all 0.3s ease;
  cursor: pointer;

  &:hover:not(:disabled) {
    transform: scale(1.05);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
}

.login-btn-wrapper {
  margin-top: 8px;
  margin-bottom: 24px;
}

.login-btn {
  width: 100%;
  height: 60px;
  border-radius: 24px;
  background: linear-gradient(135deg, #38bdf8, #4f46e5);
  border: none;
  font-size: 18px;
  font-weight: 600;
  color: #fff;
  letter-spacing: 2px;
  box-shadow: 0 6px 20px rgba(56, 189, 248, 0.3);
  transition: all 0.35s ease;
  cursor: pointer;

  &:hover:not(:disabled) {
    transform: translateY(-3px);
    box-shadow: 0 12px 32px rgba(56, 189, 248, 0.4);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
}

.forgot-link {
  width: 100%;
  margin-top: 6px;
  text-align: right;
}

.forgot-text {
  color: #38bdf8;
  font-size: 14px;
  cursor: pointer;
  transition: color 0.2s ease;

  &:hover {
    color: #60a5fa;
    text-decoration: underline;
  }
}

.register-links {
  display: flex;
  gap: 12px;
  padding-top: 20px;
  border-top: 1px solid rgba(148, 163, 184, 0.3);
  margin-top: 20px;
}

.register-btn {
  flex: 1;
  height: 52px;
  border-radius: 16px;
  background: rgba(56, 189, 248, 0.1);
  border: 1px solid rgba(56, 189, 248, 0.3);
  font-size: 15px;
  font-weight: 600;
  color: #38bdf8;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;

  &:hover {
    background: rgba(56, 189, 248, 0.2);
    border-color: #38bdf8;
    transform: translateY(-2px);
  }
}
</style>

