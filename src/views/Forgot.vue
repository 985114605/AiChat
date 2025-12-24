<template>
  <div class="forgot-page">
    <div class="hyperspeed-background">
      <Hyperspeed :effect-options="effectOptions" />
    </div>
    <div class="forgot-card">
      <button class="back-btn" @click="backToLogin">
        <i class="el-icon-arrow-left"></i>
        <span>返回</span>
      </button>
      <div class="forgot-header">
        <div class="title">找回密码</div>
        <div class="subtitle">请通过邮箱验证码重置您的密码</div>
      </div>

      <div class="form-panel" @keyup.enter="handleResetPassword">
        <div class="form-group">
          <label class="form-label">邮箱</label>
          <input
            v-model="forgotForm.email"
            type="email"
            placeholder="请输入绑定邮箱"
            class="form-input"
            @blur="validateEmail"
            @input="clearEmailError"
          />
          <div v-if="emailError" class="field-error">{{ emailError }}</div>
        </div>

        <div class="form-group code-group">
          <label class="form-label">邮箱验证码</label>
          <div class="input-wrapper">
            <input
              v-model="forgotForm.emailCode"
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

        <div class="form-group">
          <label class="form-label">新密码</label>
          <input
            v-model="forgotForm.newPassword"
            type="password"
            placeholder="请输入新密码"
            class="form-input"
            @blur="validateResetPassword"
            @input="handleResetPasswordInput"
          />
          <div class="password-strength" v-if="resetPasswordStrength > 0">
            <div class="strength-label">密码强度：</div>
            <div class="strength-bars">
              <div class="strength-bar" :class="'strength-' + resetPasswordStrength"></div>
            </div>
            <div class="strength-text">{{ getStrengthText(resetPasswordStrength) }}</div>
          </div>
          <div v-if="resetPasswordError" class="field-error">{{ resetPasswordError }}</div>
        </div>

        <div class="form-group">
          <label class="form-label">确认密码</label>
          <input
            v-model="forgotForm.confirmPassword"
            type="password"
            placeholder="请再次输入新密码"
            class="form-input"
            @blur="validateResetConfirm"
            @input="handleResetConfirmInput"
          />
          <div v-if="resetConfirmError" class="field-error">{{ resetConfirmError }}</div>
        </div>

        <div class="button-group" @keyup.enter="handleResetPassword">
          <button class="submit-btn" :disabled="loading" @click="handleResetPassword">
            <span v-if="!loading">确认重置</span>
            <span v-else>重置中...</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { sendForgotEmailCode, resetPassword } from '@/services/authApi'
import Hyperspeed from '@/components/Hyperspeed.vue'
import { hyperspeedPresets } from '@/components/HyperspeedPresets.js'

export default {
  name: 'ForgotPage',
  components: {
    Hyperspeed
  },
  data () {
    return {
      loading: false,
      effectOptions: hyperspeedPresets.one,
      forgotForm: {
        email: '',
        emailCode: '',
        newPassword: '',
        confirmPassword: ''
      },
      emailError: '',
      resetPasswordError: '',
      resetConfirmError: '',
      resetPasswordStrength: 0,
      emailCodeCountdown: 0,
      emailCountdownTimer: null,
      emailSending: false
    }
  },
  computed: {
    emailCanSend () {
      return !this.emailSending && this.emailCodeCountdown === 0 && this.forgotForm.email
    }
  },
  beforeDestroy () {
    if (this.emailCountdownTimer) {
      clearInterval(this.emailCountdownTimer)
    }
  },
  methods: {
    backToLogin () {
      this.$router.push('/login')
    },
    clearEmailError () {
      this.emailError = ''
    },
    validateEmail () {
      const email = this.forgotForm.email
      if (!email) {
        this.emailError = ''
        return
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        this.emailError = '请输入正确的邮箱格式'
      } else {
        this.emailError = ''
      }
    },
    checkStrengthCommon (pwd) {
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
    handleResetPasswordInput () {
      const pwd = this.forgotForm.newPassword || ''
      if (!pwd) {
        this.resetPasswordStrength = 0
        this.resetPasswordError = ''
        return
      }
      this.resetPasswordStrength = this.checkStrengthCommon(pwd)
      this.validateResetPassword(true)
    },
    handleResetConfirmInput () {
      this.validateResetConfirm(true)
    },
    validateResetPassword (isInput = false) {
      const pwd = this.forgotForm.newPassword || ''
      if (!pwd) {
        this.resetPasswordError = ''
        this.resetPasswordStrength = 0
        return false
      }
      if (pwd.length < 8) {
        if (isInput || this.resetPasswordError === '') {
          this.resetPasswordError = '密码长度至少为8个字符'
        }
        this.resetPasswordStrength = this.checkStrengthCommon(pwd)
        return false
      }
      this.resetPasswordError = ''
      this.resetPasswordStrength = this.checkStrengthCommon(pwd)
      return true
    },
    validateResetConfirm (isInput = false) {
      const rep = this.forgotForm.confirmPassword || ''
      if (!rep) {
        this.resetConfirmError = ''
        return false
      }
      if (rep.length < 8) {
        if (isInput || this.resetConfirmError === '') {
          this.resetConfirmError = '密码长度至少为8个字符'
        }
        return false
      }
      if (rep !== (this.forgotForm.newPassword || '')) {
        this.resetConfirmError = '两次密码不一致'
        return false
      }
      this.resetConfirmError = ''
      return true
    },
    async sendEmailCode () {
      if (!this.forgotForm.email) {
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
        const res = await sendForgotEmailCode(this.forgotForm.email)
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
    async handleResetPassword () {
      if (this.loading) return

      // 验证表单
      if (!this.forgotForm.email) {
        this.$message.warning('邮箱不能为空')
        return
      }
      if (!this.forgotForm.emailCode) {
        this.$message.warning('请输入邮箱验证码')
        return
      }
      if (!this.validateResetPassword(true) || !this.validateResetConfirm(true)) {
        this.$message.warning('请修正密码后再提交')
        return
      }

      this.loading = true
      try {
        const res = await resetPassword(this.forgotForm)
        if (res.data && res.data.code === 0) {
          this.$message.success('密码重置成功，请登录')
          // 延迟跳转到登录页
          setTimeout(() => {
            this.$router.push('/login')
          }, 1500)
        } else {
          this.$message.error(res.data.msg || '重置密码失败')
        }
      } catch (e) {
        this.$message.error('重置密码失败，请稍后再试')
      } finally {
        this.loading = false
      }
    }
  }
}
</script>

<style scoped>
.forgot-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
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

.forgot-card {
  width: 100%;
  max-width: 520px;
  background: radial-gradient(circle at top left, rgba(15, 23, 42, 0.9), rgba(15, 23, 42, 0.98));
  border: 1px solid rgba(51, 65, 85, 0.9);
  border-radius: 18px;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.8);
  padding: 28px 32px 36px;
  position: relative;
  z-index: 1;
}

.back-btn {
  position: absolute;
  top: 14px;
  left: 14px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  background: transparent;
  border: none;
  color: #9ca3af;
  font-size: 15px;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(148, 163, 184, 0.1);
    color: #e5e7eb;
  }
}

.forgot-header {
  text-align: center;
  margin-bottom: 24px;
}

.title {
  font-size: 24px;
  font-weight: 700;
  color: #e5e7eb;
  margin: 0 0 6px 0;
}

.subtitle {
  font-size: 14px;
  color: #9ca3af;
  margin: 0;
}

.form-panel {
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
    margin-top: 24px;

    .submit-btn {
      width: 100%;
      height: 52px;
      border-radius: 16px;
      background: linear-gradient(135deg, #38bdf8, #4f46e5);
      border: none;
      color: #fff;
      font-size: 15px;
      font-weight: 600;
      box-shadow: 0 4px 14px rgba(56, 189, 248, 0.3);
      transition: all 0.3s ease;
      cursor: pointer;

      &:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(56, 189, 248, 0.4);
      }

      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
    }
  }
}
</style>

