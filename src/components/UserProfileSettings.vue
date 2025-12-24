<template>
  <div class="user-profile-settings">
    <!-- 加载遮罩：用户信息未就绪前只显示加载动画，避免空表单闪现 -->
    <div v-if="loading" class="settings-loading-overlay">
      <div class="settings-loading-spinner">
        <div class="spinner-dot"></div>
        <div class="spinner-dot"></div>
        <div class="spinner-dot"></div>
      </div>
      <div class="settings-loading-text">正在加载个人信息…</div>
    </div>

    <div v-else class="settings-content-wrapper">
      <h3 class="settings-section-title">个人信息</h3>
      
      <!-- 头像 -->
      <div class="settings-field">
      <label class="settings-label">头像</label>
      <div class="avatar-upload-area">
        <div class="avatar-preview-wrapper">
          <img v-if="avatarPreview" :src="avatarPreview" alt="头像" class="avatar-preview" />
          <div v-else class="avatar-preview-default">{{ nameInitial }}</div>
        </div>
        <label class="avatar-upload-btn">
          <input type="file" accept="image/*" @change="handleAvatarChange" hidden />
          更换头像
        </label>
      </div>
    </div>

    <!-- 用户名 -->
    <div class="settings-field">
      <label class="settings-label">用户名</label>
      <input
        v-model="formData.name"
        type="text"
        class="settings-input"
        placeholder="请输入用户名"
        @blur="validateName"
      />
      <div v-if="nameError" class="field-error">{{ nameError }}</div>
    </div>

    <!-- 账号 -->
    <div class="settings-field">
      <label class="settings-label">账号</label>
      <input
        v-model="formData.username"
        type="text"
        class="settings-input"
        placeholder="请输入账号"
        @blur="validateUsername"
      />
      <div v-if="usernameError" class="field-error">{{ usernameError }}</div>
    </div>

    <!-- 邮箱 -->
    <div class="settings-field">
      <label class="settings-label">邮箱</label>
      <div class="email-field-row">
        <input
          v-model="formData.email"
          type="email"
          class="settings-input"
          placeholder="请输入邮箱"
          :disabled="true"
        />
        <button class="btn-secondary email-change-btn" @click="showEmailChangeModal = true">变更</button>
      </div>
      <div v-if="emailError" class="field-error">{{ emailError }}</div>
    </div>

      <!-- 保存按钮 -->
      <div class="settings-actions" @keyup.enter="handleSave">
        <button class="btn-primary" @click="handleSave" :disabled="saving">保存</button>
        <button class="btn-secondary" @click="handleCancel">取消</button>
      </div>
    </div>

    <!-- 邮箱变更弹窗 -->
    <div v-if="showEmailChangeModal" class="email-change-modal-overlay" @click="closeEmailChangeModal">
      <div class="email-change-modal" @click.stop>
        <!-- 第一步：验证当前邮箱 -->
        <div v-if="emailChangeStep === 1">
          <div class="email-change-header">
            <h3>验证当前邮箱</h3>
            <button class="email-change-close" @click="closeEmailChangeModal">×</button>
          </div>
          <div class="email-change-body" @keyup.enter="verifyCurrentEmail">
            <div class="email-display-wrapper">
              <div class="email-display-icon">📧</div>
              <div class="email-display">{{ maskEmail(formData.email) }}</div>
            </div>
            <div class="email-change-field">
              <input
                v-model="emailChangeForm.code"
                type="text"
                class="settings-input email-code-input"
                placeholder="请输入4位验证码"
                maxlength="4"
                @keyup.enter="verifyCurrentEmail"
              />
              <button
                class="btn-secondary send-code-btn"
                @click="sendEmailCode"
                :disabled="sendingCode || countdown > 0"
              >
                {{ countdown > 0 ? `${countdown}秒` : '发送验证码' }}
              </button>
            </div>
            <div v-if="emailChangeError" class="field-error email-error">{{ emailChangeError }}</div>
          </div>
          <div class="email-change-footer" @keyup.enter="verifyCurrentEmail">
            <button class="btn-secondary" @click="closeEmailChangeModal">取消</button>
            <button class="btn-primary" @click="verifyCurrentEmail" :disabled="verifyingCurrentEmail">
              {{ verifyingCurrentEmail ? '验证中...' : '下一步' }}
            </button>
          </div>
        </div>

        <!-- 第二步：输入新邮箱 -->
        <div v-if="emailChangeStep === 2">
          <div class="email-change-header">
            <h3>输入新邮箱</h3>
            <button class="email-change-close" @click="closeEmailChangeModal">×</button>
          </div>
          <div class="email-change-body" @keyup.enter="confirmChangeEmail">
            <div class="settings-field">
              <label class="settings-label">新邮箱</label>
              <input
                v-model="emailChangeForm.newEmail"
                type="email"
                class="settings-input"
                placeholder="请输入新邮箱地址"
                @blur="validateNewEmail"
              />
              <div v-if="newEmailError" class="field-error">{{ newEmailError }}</div>
            </div>
            <div class="email-change-field">
              <input
                v-model="emailChangeForm.newEmailCode"
                type="text"
                class="settings-input email-code-input"
                placeholder="请输入4位验证码"
                maxlength="4"
                @keyup.enter="confirmChangeEmail"
              />
              <button
                class="btn-secondary send-code-btn"
                @click="sendNewEmailCode"
                :disabled="sendingNewEmailCode || newEmailCountdown > 0 || !!newEmailError || !emailChangeForm.newEmail"
              >
                {{ newEmailCountdown > 0 ? `${newEmailCountdown}秒` : '发送验证码' }}
              </button>
            </div>
            <div v-if="emailChangeError" class="field-error email-error">{{ emailChangeError }}</div>
          </div>
          <div class="email-change-footer" @keyup.enter="confirmChangeEmail">
            <button class="btn-secondary" @click="emailChangeStep = 1">上一步</button>
            <button class="btn-primary" @click="confirmChangeEmail" :disabled="changingEmail || !!newEmailError">
              {{ changingEmail ? '提交中...' : '确认修改' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { getUserInfo, updateUserInfo, uploadAvatar, changeEmail } from '../services/userApi'
import { checkUnique, sendEmailCode } from '../services/authApi'

export default {
  name: 'UserProfileSettings',
  data () {
    return {
      formData: {
        name: '',
        username: '',
        email: '',
        img: ''
      },
      avatarPreview: '',
      defaultAvatar: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMjAiIGZpbGw9IiMzOGJkZjgiLz4KPHN2ZyB4PSIxMCIgeT0iMTAiIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCIgdmlld0JveD0iMCAwIDIwIDIwIiBmaWxsPSJub25lIj4KPHBhdGggZD0iTTEwIDEwQzEyLjc2MTQgMTAgMTUgNy43NjE0MiAxNSAxMEMxNSAxMi4yMzg2IDEyLjc2MTQgMTUgMTAgMTVDNy4yMzg1OCAxNSA1IDEyLjIzODYgNSAxMEM1IDcuNzYxNDIgNy4yMzg1OCA1IDEwIDVaIiBmaWxsPSIjMGYxNzJhIi8+Cjwvc3ZnPgo8L3N2Zz4K',
      nameError: '',
      usernameError: '',
      emailError: '',
      saving: false,
      showEmailChangeModal: false,
      emailChangeStep: 1, // 1: 验证当前邮箱, 2: 输入新邮箱
      emailChangeForm: {
        code: '', // 当前邮箱验证码
        newEmail: '', // 新邮箱
        newEmailCode: '' // 新邮箱验证码
      },
      emailChangeError: '',
      newEmailError: '',
      sendingCode: false,
      sendingNewEmailCode: false,
      countdown: 0,
      newEmailCountdown: 0,
      changingEmail: false,
      verifyingCurrentEmail: false,
      // 个人信息加载状态，控制加载动画与表单回显
      loading: true
    }
  },
  computed: {
    nameInitial () {
      const name = this.formData.name || '用户'
      const firstChar = name.charAt(0).toUpperCase()
      return firstChar || 'U'
    }
  },
  mounted () {
    this.loadUserInfo()
  },
  methods: {
    async loadUserInfo () {
      try {
        const res = await getUserInfo()
        if (res.data.code === 0) {
          const user = res.data.data
          this.formData.name = user.name || ''
          this.formData.username = user.username || ''
          this.formData.email = user.email || ''
          this.formData.img = user.img || ''
          this.avatarPreview = user.img || ''
          // 更新localStorage
          if (user.name) localStorage.setItem('name', user.name)
          if (user.img) localStorage.setItem('avatar', user.img)
        }
      } catch (e) {
        console.error('加载用户信息失败', e)
      } finally {
        this.loading = false
      }
    },
    handleAvatarChange (e) {
      const file = e.target.files[0]
      if (!file) return
      
      // 验证文件类型
      if (!file.type.startsWith('image/')) {
        this.$message.warning('请选择图片文件')
        return
      }
      
      // 验证文件大小（限制5MB）
      if (file.size > 5 * 1024 * 1024) {
        this.$message.warning('图片大小不能超过5MB')
        return
      }
      
      // 预览
      const reader = new FileReader()
      reader.onload = (e) => {
        this.avatarPreview = e.target.result
      }
      reader.readAsDataURL(file)
      
      // 上传头像
      this.uploadAvatar(file)
    },
    async uploadAvatar (file) {
      try {
        const formData = new FormData()
        formData.append('file', file)
        const res = await uploadAvatar(formData)
        if (res.data.code === 0) {
          this.formData.img = res.data.data.url
          this.avatarPreview = res.data.data.url
          localStorage.setItem('avatar', res.data.data.url)
          this.$message.success('头像上传成功')
        } else {
          this.$message.error(res.data.msg || '头像上传失败')
        }
      } catch (e) {
        console.error('上传头像失败', e)
        this.$message.error('头像上传失败')
      }
    },
    async validateName () {
      this.nameError = ''
      if (!this.formData.name || this.formData.name.trim() === '') {
        this.nameError = '用户名不能为空'
        return false
      }
      if (this.formData.name.length < 2) {
        this.nameError = '用户名至少2个字符'
        return false
      }
      return true
    },
    async validateUsername () {
      this.usernameError = ''
      if (!this.formData.username || this.formData.username.trim() === '') {
        this.usernameError = '账号不能为空'
        return false
      }
      if (this.formData.username.length < 4) {
        this.usernameError = '账号至少4个字符'
        return false
      }
      
      // 检查唯一性
      try {
        const res = await checkUnique('username', this.formData.username)
        if (res.data.code === 0 && res.data.data.duplicate) {
          const currentUsername = localStorage.getItem('username')
          if (this.formData.username !== currentUsername) {
            this.usernameError = '该账号已被使用'
            return false
          }
        }
      } catch (e) {
        console.error('检查账号唯一性失败', e)
      }
      return true
    },
    async handleSave () {
      if (!(await this.validateName()) || !(await this.validateUsername())) {
        return
      }
      
      this.saving = true
      try {
        const res = await updateUserInfo({
          name: this.formData.name,
          username: this.formData.username,
          img: this.formData.img
        })
        if (res.data.code === 0) {
          localStorage.setItem('name', this.formData.name)
          localStorage.setItem('username', this.formData.username)
          if (this.formData.img) {
            localStorage.setItem('avatar', this.formData.img)
          }
          this.$message.success('保存成功')
          this.$emit('close')
          // 通知父组件更新用户信息
          this.$parent.userName = this.formData.name
          this.$parent.userAvatar = this.formData.img || this.$parent.userAvatar
        } else {
          this.$message.error(res.data.msg || '保存失败')
        }
      } catch (e) {
        console.error('保存用户信息失败', e)
        this.$message.error('保存失败')
      } finally {
        this.saving = false
      }
    },
    handleCancel () {
      this.$emit('close')
    },
    maskEmail (email) {
      if (!email) return ''
      const parts = email.split('@')
      if (parts.length !== 2) return email
      const username = parts[0]
      const domain = parts[1]
      if (username.length <= 2) {
        return email
      }
      const masked = username.substring(0, 3) + '******' + username.substring(username.length - 2)
      return masked + '@' + domain
    },
    async sendEmailCode () {
      if (!this.formData.email) {
        this.emailChangeError = '邮箱不能为空'
        return
      }
      
      this.sendingCode = true
      this.emailChangeError = ''
      try {
        const res = await sendEmailCode(this.formData.email, 'change_email')
        if (res.data.code === 0) {
          this.$message.success('验证码已发送，请查收邮箱')
          this.startCountdown()
        } else {
          this.emailChangeError = res.data.msg || '发送验证码失败'
        }
      } catch (e) {
        console.error('发送验证码失败', e)
        this.emailChangeError = '发送验证码失败'
      } finally {
        this.sendingCode = false
      }
    },
    startCountdown () {
      this.countdown = 60
      const timer = setInterval(() => {
        this.countdown--
        if (this.countdown <= 0) {
          clearInterval(timer)
        }
      }, 1000)
    },
    async verifyCurrentEmail () {
      if (!this.emailChangeForm.code || this.emailChangeForm.code.length !== 4) {
        this.emailChangeError = '请输入4位验证码'
        return
      }
      
      this.verifyingCurrentEmail = true
      this.emailChangeError = ''
      try {
        const res = await changeEmail({
          email: this.formData.email,
          code: this.emailChangeForm.code
        })
        if (res.data && res.data.code === 0) {
          this.$message.success('当前邮箱验证成功')
          // 进入第二步：输入新邮箱
          this.emailChangeStep = 2
          // 保留当前邮箱验证码，后续可能需要
        } else {
          this.emailChangeError = (res.data && res.data.msg) || '验证码错误'
        }
      } catch (e) {
        console.error('验证当前邮箱失败', e)
        this.emailChangeError = '验证失败，请稍后重试'
      } finally {
        this.verifyingCurrentEmail = false
      }
    },
    validateNewEmail () {
      this.newEmailError = ''
      if (!this.emailChangeForm.newEmail) {
        this.newEmailError = '新邮箱不能为空'
        return
      }
      if (!/^[A-Za-z0-9+_.-]+@(.+)$/.test(this.emailChangeForm.newEmail)) {
        this.newEmailError = '邮箱格式不正确'
        return
      }
      if (this.emailChangeForm.newEmail === this.formData.email) {
        this.newEmailError = '新邮箱不能与当前邮箱相同'
        return
      }
    },
    async sendNewEmailCode () {
      this.validateNewEmail()
      if (this.newEmailError) {
        return
      }
      
      this.sendingNewEmailCode = true
      this.emailChangeError = ''
      try {
        const res = await sendEmailCode(this.emailChangeForm.newEmail, 'change_email')
        if (res.data && res.data.code === 0) {
          this.$message.success('验证码已发送到新邮箱，请查收')
          this.startNewEmailCountdown()
        } else {
          this.emailChangeError = (res.data && res.data.msg) || '发送验证码失败'
        }
      } catch (e) {
        console.error('发送新邮箱验证码失败', e)
        this.emailChangeError = '发送验证码失败，请稍后重试'
      } finally {
        this.sendingNewEmailCode = false
      }
    },
    startNewEmailCountdown () {
      this.newEmailCountdown = 60
      const timer = setInterval(() => {
        this.newEmailCountdown--
        if (this.newEmailCountdown <= 0) {
          clearInterval(timer)
        }
      }, 1000)
    },
    async confirmChangeEmail () {
      this.validateNewEmail()
      if (this.newEmailError) {
        return
      }
      if (!this.emailChangeForm.newEmailCode || this.emailChangeForm.newEmailCode.length !== 4) {
        this.emailChangeError = '请输入4位验证码'
        return
      }
      
      this.changingEmail = true
      this.emailChangeError = ''
      try {
        const res = await changeEmail({
          email: this.formData.email, // 当前邮箱（用于标识，后端可能不需要）
          newEmail: this.emailChangeForm.newEmail,
          newEmailCode: this.emailChangeForm.newEmailCode
        })
        if (res.data && res.data.code === 0) {
          this.$message.success('邮箱修改成功')
          // 更新本地邮箱显示
          this.formData.email = this.emailChangeForm.newEmail
          this.closeEmailChangeModal()
          // 重新加载用户信息
          await this.loadUserInfo()
          this.$emit('update-user-info')
        } else {
          this.emailChangeError = (res.data && res.data.msg) || '修改邮箱失败'
        }
      } catch (e) {
        console.error('修改邮箱失败', e)
        this.emailChangeError = '修改邮箱失败，请稍后重试'
      } finally {
        this.changingEmail = false
      }
    },
    closeEmailChangeModal () {
      this.showEmailChangeModal = false
      this.emailChangeStep = 1
      this.emailChangeForm.code = ''
      this.emailChangeForm.newEmail = ''
      this.emailChangeForm.newEmailCode = ''
      this.emailChangeError = ''
      this.newEmailError = ''
      this.countdown = 0
      this.newEmailCountdown = 0
      this.sendingCode = false
      this.sendingNewEmailCode = false
      this.changingEmail = false
      this.verifyingCurrentEmail = false
    }
  }
}
</script>

<style scoped>
.user-profile-settings {
  color: #e5e7eb;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  position: relative;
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

/* 加载动画样式 */
.settings-loading-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at top, rgba(15, 23, 42, 0.96), rgba(15, 23, 42, 0.98));
  z-index: 10;
}

.settings-loading-spinner {
  display: flex;
  gap: 6px;
  margin-bottom: 10px;
}

.settings-loading-spinner .spinner-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #38bdf8;
  animation: profile-blink 1.1s infinite ease-in-out;
}

.settings-loading-spinner .spinner-dot:nth-child(2) {
  animation-delay: 0.18s;
}

.settings-loading-spinner .spinner-dot:nth-child(3) {
  animation-delay: 0.36s;
}

.settings-loading-text {
  font-size: 13px;
  color: #cbd5f5;
}

@keyframes profile-blink {
  0%, 80%, 100% {
    opacity: 0.2;
    transform: translateY(0);
  }
  40% {
    opacity: 1;
    transform: translateY(-2px);
  }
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

.settings-input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.field-error {
  margin-top: 6px;
  font-size: 12px;
  color: #f43f5e;
}

.avatar-upload-area {
  display: flex;
  align-items: center;
  gap: 16px;
}

.avatar-preview-wrapper {
  width: 64px;
  height: 64px;
  flex-shrink: 0;
}

.avatar-preview {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid rgba(148, 163, 184, 0.6);
}

.avatar-preview-default {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: linear-gradient(135deg, #38bdf8, #6366f1, #ec4899);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-weight: 600;
  color: #ffffff;
  border: 2px solid rgba(148, 163, 184, 0.6);
  box-shadow: 0 4px 12px rgba(56, 189, 248, 0.4);
}

.avatar-upload-btn {
  padding: 8px 16px;
  border-radius: 8px;
  border: 1px solid rgba(148, 163, 184, 0.8);
  background: rgba(15, 23, 42, 0.9);
  color: #e5e7eb;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.avatar-upload-btn:hover {
  background: rgba(30, 64, 175, 0.4);
  border-color: rgba(37, 99, 235, 0.8);
}

.email-field-row {
  display: flex;
  gap: 10px;
}

.email-change-btn {
  flex-shrink: 0;
  padding: 10px 16px;
}

.settings-actions {
  display: flex;
  gap: 12px;
  margin-top: auto;
  padding-top: 24px;
  justify-content: flex-end;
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

/* 邮箱变更弹窗 */
.email-change-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.75);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.email-change-modal {
  width: 90%;
  max-width: 520px;
  background: linear-gradient(135deg, rgba(15, 23, 42, 0.98) 0%, rgba(30, 41, 59, 0.98) 100%);
  border-radius: 20px;
  border: 1px solid rgba(56, 189, 248, 0.3);
  box-shadow: 
    0 25px 50px -12px rgba(0, 0, 0, 0.9),
    0 0 0 1px rgba(56, 189, 248, 0.1),
    inset 0 1px 0 rgba(255, 255, 255, 0.05);
  overflow: hidden;
  animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  position: relative;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.email-change-modal::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, #38bdf8, #6366f1, #ec4899, #38bdf8);
  background-size: 200% 100%;
  animation: shimmer 3s linear infinite;
}

@keyframes shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

.email-change-header {
  padding: 24px 28px;
  background: linear-gradient(135deg, rgba(56, 189, 248, 0.1) 0%, rgba(99, 102, 241, 0.1) 100%);
  border-bottom: 1px solid rgba(56, 189, 248, 0.2);
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: relative;
}

.email-change-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #f3f4f6;
  background: linear-gradient(135deg, #38bdf8, #6366f1);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  letter-spacing: 0.3px;
}

.email-change-close {
  width: 36px;
  height: 36px;
  border: none;
  background: rgba(148, 163, 184, 0.1);
  color: #9ca3af;
  font-size: 20px;
  font-weight: 300;
  cursor: pointer;
  border-radius: 10px;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

.email-change-close:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #fca5a5;
  transform: rotate(90deg);
}

.email-change-body {
  padding: 32px 28px;
  min-height: 180px;
}

.email-display-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 32px;
  padding: 20px;
  background: linear-gradient(135deg, rgba(56, 189, 248, 0.1) 0%, rgba(99, 102, 241, 0.1) 100%);
  border-radius: 16px;
  border: 1px solid rgba(56, 189, 248, 0.25);
  position: relative;
  overflow: hidden;
}

.email-display-wrapper::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.1), transparent);
  animation: shine 3s infinite;
}

@keyframes shine {
  0% {
    left: -100%;
  }
  100% {
    left: 100%;
  }
}

.email-display-icon {
  font-size: 32px;
  margin-bottom: 12px;
  filter: drop-shadow(0 2px 4px rgba(56, 189, 248, 0.3));
}

.email-display {
  text-align: center;
  font-size: 17px;
  color: #e0e7ff;
  font-weight: 600;
  letter-spacing: 0.8px;
  font-family: 'Courier New', monospace;
}

.email-code-input {
  font-size: 18px;
  font-weight: 600;
  text-align: center;
  letter-spacing: 8px;
  font-family: 'Courier New', monospace;
}

.email-code-input::placeholder {
  letter-spacing: 0;
  font-size: 14px;
  font-weight: normal;
  font-family: inherit;
}

.email-error {
  text-align: center;
  padding: 10px;
  background: rgba(239, 68, 68, 0.1);
  border-radius: 8px;
  border: 1px solid rgba(239, 68, 68, 0.3);
  margin-top: 8px;
}

.email-change-field {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}

.email-change-field .settings-input {
  flex: 1;
  padding: 12px 16px;
  font-size: 14px;
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid rgba(148, 163, 184, 0.4);
  transition: all 0.2s ease;
}

.email-change-field .settings-input:focus {
  border-color: rgba(56, 189, 248, 0.8);
  background: rgba(15, 23, 42, 0.95);
  box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.1);
}

.send-code-btn {
  flex-shrink: 0;
  white-space: nowrap;
  padding: 12px 20px;
  font-size: 13px;
  background: linear-gradient(135deg, rgba(56, 189, 248, 0.2), rgba(99, 102, 241, 0.2));
  border: 1px solid rgba(56, 189, 248, 0.4);
  color: #7dd3fc;
  transition: all 0.2s ease;
}

.send-code-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(56, 189, 248, 0.3), rgba(99, 102, 241, 0.3));
  border-color: rgba(56, 189, 248, 0.6);
  color: #bae6fd;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(56, 189, 248, 0.2);
}

.send-code-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.email-change-footer {
  padding: 20px 28px;
  background: rgba(15, 23, 42, 0.5);
  border-top: 1px solid rgba(56, 189, 248, 0.2);
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.email-change-footer .btn-secondary {
  padding: 11px 24px;
  background: rgba(148, 163, 184, 0.1);
  border: 1px solid rgba(148, 163, 184, 0.3);
  color: #cbd5e1;
  font-weight: 500;
  transition: all 0.2s ease;
}

.email-change-footer .btn-secondary:hover {
  background: rgba(148, 163, 184, 0.2);
  border-color: rgba(148, 163, 184, 0.5);
  color: #e5e7eb;
}

.email-change-footer .btn-primary {
  padding: 11px 32px;
  min-width: 120px;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(56, 189, 248, 0.3);
  transition: all 0.2s ease;
}

.email-change-footer .btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(56, 189, 248, 0.4);
}
</style>

