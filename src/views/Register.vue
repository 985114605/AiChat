<template>
  <div class="register-page">
    <div class="hyperspeed-background">
      <Hyperspeed :effect-options="effectOptions" />
    </div>
    <div class="register-container">
      <div class="register-card">
        <div class="card-header">
          <h1 class="system-title">用户注册</h1>
          <p class="card-sub">创建您的账号</p>
        </div>

        <div class="register-form" @keyup.enter="handleRegister">
          <div class="form-group">
            <label class="form-label">账号</label>
            <input
              v-model="ruleForm.username"
              type="text"
              placeholder="请输入账号"
              class="form-input"
              @blur="validateFieldUnique('username', ruleForm.username)"
              @input="clearFieldError('username')"
            />
            <div v-if="fieldErrors.username" class="field-error">{{ fieldErrors.username }}</div>
          </div>

          <div class="form-group">
            <label class="form-label">用户名</label>
            <input
              v-model="ruleForm.name"
              type="text"
              placeholder="请输入用户名"
              class="form-input"
            />
          </div>

          <div class="form-group">
            <label class="form-label">密码</label>
            <input
              v-model="ruleForm.password"
              type="password"
              placeholder="请输入密码"
              class="form-input"
              @blur="validatePassword"
              @input="handlePasswordInput"
            />
            <div class="password-strength" v-if="passwordStrengthLevel > 0">
              <div class="strength-label">密码强度：</div>
              <div class="strength-bars">
                <div class="strength-bar" :class="'strength-' + passwordStrengthLevel"></div>
              </div>
              <div class="strength-text">{{ getStrengthText(passwordStrengthLevel) }}</div>
            </div>
            <div v-if="passwordError" class="field-error">{{ passwordError }}</div>
          </div>

          <div class="form-group">
            <label class="form-label">确认密码</label>
            <input
              v-model="ruleForm.confirmPassword"
              type="password"
              placeholder="请再次输入密码"
              class="form-input"
              @blur="validateRepetition"
              @input="handleRepetitionInput"
            />
            <div v-if="repetitionError" class="field-error">{{ repetitionError }}</div>
          </div>

          <div class="form-group">
            <label class="form-label">邮箱</label>
            <input
              v-model="ruleForm.email"
              type="email"
              placeholder="请输入邮箱地址"
              class="form-input"
              @blur="validateFieldUnique('email', ruleForm.email)"
              @input="clearFieldError('email')"
            />
            <div v-if="fieldErrors.email" class="field-error">{{ fieldErrors.email }}</div>
          </div>

          <div class="form-group code-group">
            <label class="form-label">邮箱验证码</label>
            <div class="input-wrapper">
              <input
                v-model="ruleForm.emailCode"
                type="text"
                placeholder="请输入邮箱验证码"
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

          <div class="button-group" @keyup.enter="handleRegister">
            <button class="submit-btn" :disabled="loading" @click="handleRegister">
              <span v-if="!loading">注册</span>
              <span v-else>注册中...</span>
            </button>
            <button class="cancel-btn" @click="goLogin">取消</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { register, sendEmailCode, checkUnique } from '@/services/authApi'
import Hyperspeed from '@/components/Hyperspeed.vue'
import { hyperspeedPresets } from '@/components/HyperspeedPresets.js'

export default {
  name: 'RegisterPage',
  components: {
    Hyperspeed
  },
  data () {
    return {
      loading: false,
      effectOptions: hyperspeedPresets.one,
      ruleForm: {
        username: '',
        name: '',
        password: '',
        confirmPassword: '',
        email: '',
        emailCode: ''
      },
      passwordError: '',
      repetitionError: '',
      passwordStrengthLevel: 0,
      emailCodeCountdown: 0,
      emailCountdownTimer: null,
      emailSending: false,
      fieldErrors: {
        username: '',
        email: ''
      }
    }
  },
  computed: {
    emailCanSend () {
      return !this.emailSending && this.emailCodeCountdown === 0 && this.ruleForm.email
    }
  },
  beforeDestroy () {
    if (this.emailCountdownTimer) {
      clearInterval(this.emailCountdownTimer)
    }
  },
  methods: {
    clearFieldError (fieldType) {
      if (this.fieldErrors[fieldType]) {
        this.$set(this.fieldErrors, fieldType, '')
      }
    },
    async validateFieldUnique (fieldType, fieldValue) {
      if (!fieldValue || !fieldValue.trim()) {
        this.clearFieldError(fieldType)
        return
      }
      try {
        const res = await checkUnique(fieldType, fieldValue.trim())
        if (res.data && res.data.code === 0) {
          const duplicate = res.data.duplicate === true
          const message = duplicate ? (res.data.msg || '该值已被其他账号使用') : ''
          this.$set(this.fieldErrors, fieldType, message)
        } else {
          this.$set(this.fieldErrors, fieldType, (res.data && res.data.msg) || '校验失败，请稍后重试')
        }
      } catch (e) {
        this.$set(this.fieldErrors, fieldType, '校验失败，请稍后重试')
      }
    },
    handlePasswordInput () {
      const pwd = this.ruleForm.password || ''
      if (!pwd) {
        this.passwordStrengthLevel = 0
        this.passwordError = ''
        return
      }
      this.passwordStrengthLevel = this.checkStrength(pwd)
      this.validatePassword(true)
    },
    handleRepetitionInput () {
      this.validateRepetition(true)
    },
    checkStrength (pwd) {
      let score = 0
      if (pwd.length >= 8) score++
      if (/[A-Z]/.test(pwd)) score++
      if (/[a-z]/.test(pwd)) score++
      if (/\d/.test(pwd)) score++
      if (/[^A-Za-z0-9]/.test(pwd)) score++
      if (score >= 4) return 3
      if (score === 3) return 2
      return 1
    },
    getStrengthText (level) {
      if (level === 3) return '强'
      if (level === 2) return '中'
      if (level === 1) return '弱'
      return ''
    },
    validatePassword (isInput = false) {
      const pwd = this.ruleForm.password || ''
      if (!pwd) {
        this.passwordError = ''
        this.passwordStrengthLevel = 0
        return false
      }
      if (pwd.length < 8) {
        if (isInput || this.passwordError === '') {
          this.passwordError = '密码长度至少为8个字符'
        }
        this.passwordStrengthLevel = pwd ? this.checkStrength(pwd) : 0
        return false
      }
      this.passwordError = ''
      this.passwordStrengthLevel = this.checkStrength(pwd)
      return true
    },
    validateRepetition (isInput = false) {
      const rep = this.ruleForm.confirmPassword || ''
      if (!rep) {
        this.repetitionError = ''
        return false
      }
      if (rep.length < 8) {
        if (isInput || this.repetitionError === '') {
          this.repetitionError = '密码长度至少为8个字符'
        }
        return false
      }
      if (rep !== (this.ruleForm.password || '')) {
        this.repetitionError = '密码和重复密码不一致'
        return false
      }
      this.repetitionError = ''
      return true
    },
    async sendEmailCode () {
      if (!this.ruleForm.email) {
        this.$message.warning('请先输入邮箱地址')
        return
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.ruleForm.email)) {
        this.$message.warning('请输入正确的邮箱地址')
        return
      }
      // 先校验邮箱唯一性
      await this.validateFieldUnique('email', this.ruleForm.email)
      if (this.fieldErrors.email) {
        this.$message.error(this.fieldErrors.email)
        return
      }
      if (!this.emailCanSend) return

      this.emailSending = true
      try {
        const res = await sendEmailCode(this.ruleForm.email, 'register')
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
    hasActiveFieldErrors () {
      return Object.keys(this.fieldErrors).some(key => this.fieldErrors[key])
    },
    async handleRegister () {
      if (this.loading) return

      // 验证必填字段
      if (!this.ruleForm.username) {
        this.$message.warning('账号不能为空')
        return
      }
      if (!this.ruleForm.name) {
        this.$message.warning('用户名不能为空')
        return
      }
      if (!this.validatePassword(true) || !this.validateRepetition(true)) {
        this.$message.warning('请修正密码后再提交')
        return
      }
      if (this.hasActiveFieldErrors()) {
        this.$message.warning('请先处理红色提示后再提交')
        return
      }
      if (!this.ruleForm.email) {
        this.$message.warning('邮箱不能为空')
        return
      }
      if (!this.ruleForm.emailCode) {
        this.$message.warning('请输入邮箱验证码')
        return
      }

      this.loading = true
      try {
        const res = await register(this.ruleForm)
        if (res.data && res.data.code === 0) {
          this.$message.success('注册成功，请登录')
          // 跳转到登录页面
          this.$router.push('/login')
        } else {
          this.$message.error(res.data.msg || '注册失败')
        }
      } catch (e) {
        this.$message.error('注册失败，请稍后再试')
      } finally {
        this.loading = false
      }
    },
    goLogin () {
      this.$router.push('/login')
    }
  }
}
</script>

<style scoped>
.register-page {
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

.register-container {
  width: 100%;
  max-width: 500px;
  position: relative;
  z-index: 1;
}

.register-card {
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
}

.card-sub {
  font-size: 14px;
  color: #9ca3af;
  margin: 0;
}

.register-form {
  .form-group {
    margin-bottom: 20px;

    .form-label {
      display: block;
      font-size: 13px;
      font-weight: 600;
      color: #d1d5db;
      margin-bottom: 6px;
    }

    .form-input {
      width: 100%;
      height: 48px;
      line-height: 48px;
      padding: 0 14px;
      border: 2px solid rgba(148, 163, 184, 0.5);
      border-radius: 12px;
      background: rgba(15, 23, 42, 0.6);
      font-size: 14px;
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
      .input-wrapper {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .code-input {
        flex: 1;
      }
    }
  }

  .field-error {
    font-size: 12px;
    color: #ef4444;
    margin-top: 4px;
  }

  .password-strength {
    display: flex;
    align-items: center;
    margin-top: 6px;
    padding-left: 2px;
  }

  .strength-label {
    font-size: 13px;
    color: #9ca3af;
    margin-right: 8px;
  }

  .strength-bars {
    flex: 1;
    max-width: 100px;
    height: 4px;
    background: rgba(148, 163, 184, 0.3);
    border-radius: 2px;
    overflow: hidden;
  }

  .strength-bar {
    height: 100%;
    border-radius: 2px;
    transition: width 0.3s ease, background-color 0.3s ease;
  }

  .strength-1 {
    width: 33%;
    background-color: #f56c6c;
  }

  .strength-2 {
    width: 66%;
    background-color: #e6a23c;
  }

  .strength-3 {
    width: 100%;
    background-color: #67c23a;
  }

  .strength-text {
    margin-left: 8px;
    font-size: 12px;
    color: #38bdf8;
  }

  .send-email-code-btn {
    height: 48px;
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
    white-space: nowrap;

    &:hover:not(:disabled) {
      transform: scale(1.05);
    }

    &:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
  }

  .button-group {
    display: flex;
    gap: 12px;
    margin-top: 24px;

    .submit-btn,
    .cancel-btn {
      flex: 1;
      height: 52px;
      border-radius: 16px;
      font-size: 15px;
      font-weight: 600;
      transition: all 0.3s ease;
      cursor: pointer;
    }

    .submit-btn {
      background: linear-gradient(135deg, #38bdf8, #4f46e5);
      border: none;
      color: #fff;
      box-shadow: 0 4px 14px rgba(56, 189, 248, 0.3);

      &:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(56, 189, 248, 0.4);
      }

      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
    }

    .cancel-btn {
      background: rgba(15, 23, 42, 0.6);
      border: 2px solid rgba(148, 163, 184, 0.5);
      color: #e5e7eb;

      &:hover {
        background: rgba(15, 23, 42, 0.8);
        border-color: #38bdf8;
      }
    }
  }
}
</style>

