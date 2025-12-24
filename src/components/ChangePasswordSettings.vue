<template>
  <div class="change-password-settings">
    <div class="settings-content-wrapper">
      <h3 class="settings-section-title">修改密码</h3>
      
      <!-- 旧密码 -->
      <div class="settings-field">
      <label class="settings-label">旧密码</label>
      <input
        v-model="formData.oldPassword"
        type="password"
        class="settings-input"
        placeholder="请输入旧密码"
        @blur="validateOldPassword"
      />
      <div v-if="oldPasswordError" class="field-error">{{ oldPasswordError }}</div>
    </div>

    <!-- 新密码 -->
    <div class="settings-field">
      <label class="settings-label">新密码</label>
      <input
        v-model="formData.newPassword"
        type="password"
        class="settings-input"
        placeholder="请输入新密码"
        @blur="validateNewPassword"
        @input="handlePasswordInput"
      />
      <div v-if="newPasswordError" class="field-error">{{ newPasswordError }}</div>
      <!-- 密码强度指示器 -->
      <div v-if="formData.newPassword && passwordStrengthLevel > 0" class="password-strength">
        <div class="strength-label">密码强度：</div>
        <div class="strength-bars">
          <div class="strength-bar" :class="'strength-' + passwordStrengthLevel"></div>
        </div>
        <div class="strength-text">{{ getStrengthText(passwordStrengthLevel) }}</div>
      </div>
    </div>

    <!-- 确认密码 -->
    <div class="settings-field">
      <label class="settings-label">确认密码</label>
      <input
        v-model="formData.confirmPassword"
        type="password"
        class="settings-input"
        placeholder="请再次输入新密码"
        @blur="validateConfirmPassword"
        @keyup.enter="handleSave"
      />
      <div v-if="confirmPasswordError" class="field-error">{{ confirmPasswordError }}</div>
    </div>

      <!-- 保存按钮 -->
      <div class="settings-actions" @keyup.enter="handleSave">
        <button class="btn-primary" @click="handleSave" :disabled="saving">保存</button>
        <button class="btn-secondary" @click="handleCancel">取消</button>
      </div>
    </div>
  </div>
</template>

<script>
import { changePassword } from '../services/userApi'

export default {
  name: 'ChangePasswordSettings',
  data () {
    return {
      formData: {
        oldPassword: '',
        newPassword: '',
        confirmPassword: ''
      },
      oldPasswordError: '',
      newPasswordError: '',
      confirmPasswordError: '',
      passwordStrengthLevel: 0, // 0, 1, 2, 3
      saving: false
    }
  },
  methods: {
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
    handlePasswordInput () {
      const pwd = this.formData.newPassword || ''
      if (!pwd) {
        this.passwordStrengthLevel = 0
        this.newPasswordError = ''
        return
      }
      this.passwordStrengthLevel = this.checkStrength(pwd)
      this.validateNewPassword(true)
    },
    validateOldPassword () {
      this.oldPasswordError = ''
      if (!this.formData.oldPassword || this.formData.oldPassword.trim() === '') {
        this.oldPasswordError = '请输入旧密码'
        return false
      }
      return true
    },
    validateNewPassword (isInput = false) {
      const pwd = this.formData.newPassword || ''
      this.newPasswordError = ''
      if (!pwd) {
        this.passwordStrengthLevel = 0
        if (!isInput) {
          this.newPasswordError = '请输入新密码'
        }
        return false
      }
      if (pwd.length < 8) {
        if (isInput || this.newPasswordError === '') {
          this.newPasswordError = '密码长度至少为8个字符'
        }
        this.passwordStrengthLevel = pwd ? this.checkStrength(pwd) : 0
        return false
      }
      if (pwd === this.formData.oldPassword) {
        this.newPasswordError = '新密码不能与旧密码相同'
        this.passwordStrengthLevel = this.checkStrength(pwd)
        return false
      }
      this.passwordStrengthLevel = this.checkStrength(pwd)
      return true
    },
    validateConfirmPassword () {
      this.confirmPasswordError = ''
      if (!this.formData.confirmPassword || this.formData.confirmPassword.trim() === '') {
        this.confirmPasswordError = '请再次输入新密码'
        return false
      }
      if (this.formData.confirmPassword !== this.formData.newPassword) {
        this.confirmPasswordError = '两次输入的密码不一致'
        return false
      }
      return true
    },
    async handleSave () {
      if (!(this.validateOldPassword() && this.validateNewPassword() && this.validateConfirmPassword())) {
        return
      }
      
      this.saving = true
      try {
        const res = await changePassword({
          oldPassword: this.formData.oldPassword,
          newPassword: this.formData.newPassword,
          confirmPassword: this.formData.confirmPassword
        })
        if (res.data && res.data.code === 0) {
          this.$message.success('密码修改成功')
          this.formData.oldPassword = ''
          this.formData.newPassword = ''
          this.formData.confirmPassword = ''
          this.$emit('close')
        } else {
          this.$message.error((res.data && res.data.msg) || '密码修改失败')
        }
      } catch (e) {
        console.error('修改密码失败', e)
        this.$message.error('修改密码失败')
      } finally {
        this.saving = false
      }
    },
    handleCancel () {
      this.formData.oldPassword = ''
      this.formData.newPassword = ''
      this.formData.confirmPassword = ''
      this.$emit('close')
    }
  }
}
</script>

<style scoped>
.change-password-settings {
  color: #e5e7eb;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}

.settings-content-wrapper {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  padding-right: 8px;
}

.settings-content-wrapper::-webkit-scrollbar {
  width: 6px;
}

.settings-content-wrapper::-webkit-scrollbar-track {
  background: rgba(15, 23, 42, 0.5);
  border-radius: 3px;
}

.settings-content-wrapper::-webkit-scrollbar-thumb {
  background: rgba(56, 189, 248, 0.5);
  border-radius: 3px;
}

.settings-content-wrapper::-webkit-scrollbar-thumb:hover {
  background: rgba(56, 189, 248, 0.7);
}

.settings-section-title {
  margin: 0 0 24px 0;
  font-size: 18px;
  font-weight: 600;
  color: #f3f4f6;
  border-bottom: 1px solid rgba(148, 163, 184, 0.3);
  padding-bottom: 15px;
}

.settings-field {
  margin-bottom: 20px;
}

.settings-label {
  display: block;
  margin-bottom: 8px;
  font-size: 13px;
  color: #d1d5db;
  font-weight: 500;
}

.settings-input {
  width: 100%;
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid rgba(148, 163, 184, 0.8);
  background: rgba(15, 23, 42, 0.9);
  color: #e5e7eb;
  font-size: 13px;
}

.settings-input:focus {
  outline: none;
  border-color: rgba(37, 99, 235, 0.8);
}

.field-error {
  margin-top: 6px;
  font-size: 12px;
  color: #f43f5e;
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

.settings-actions {
  display: flex;
  gap: 12px;
  margin-top: auto;
  padding-top: 24px;
  justify-content: flex-end;
}

.btn-primary, .btn-secondary {
  padding: 10px 20px;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-primary {
  background: linear-gradient(135deg, #38bdf8, #4f46e5);
  border: none;
  color: #0b1120;
  font-weight: 600;
}

.btn-primary:hover:not(:disabled) {
  opacity: 0.9;
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-secondary {
  background: transparent;
  border: 1px solid rgba(148, 163, 184, 0.8);
  color: #e5e7eb;
}

.btn-secondary:hover {
  background: rgba(30, 64, 175, 0.2);
  border-color: rgba(37, 99, 235, 0.8);
}
</style>

