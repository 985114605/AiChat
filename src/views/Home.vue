<template>
  <div id="app" class="app-root">
    <header class="app-header">
      <div class="logo-area">
        <div class="logo-mark">AI</div>
        <div class="logo-text">
          <h1>云知星语 - 云端知识，星语相伴</h1>
          <p>百科、写码、图像分析、自定义人格，哄哄追追模拟器，你的得力AI智能助手噢~</p>
        </div>
      </div>
      <div class="header-right">
        <span class="status-dot"></span>
        <span class="status-text">模型已就绪，随时开始对话</span>
      </div>
    </header>

    <nav class="ai-tabs" ref="aiTabs">
      <button
        v-for="item in aiTypes"
        :key="item.type"
        :class="['ai-tab', { active: activeType === item.type, 'is-switching': switchingType }]"
        :disabled="switchingType"
        @click="switchType(item.type)"
        ref="aiTab"
      >
        <span class="ai-tab-title">{{ item.title }}</span>
        <span class="ai-tab-desc">{{ item.desc }}</span>
      </button>
      <div class="ai-tabs-indicator" :style="indicatorStyle"></div>
    </nav>

    <main class="layout">
      <section class="session-panel">
        <div class="session-header">
          <div class="session-title-wrap">
            <h2 class="session-title">会话列表</h2>
            <p class="session-subtitle">同一窗口记忆，新建会话开始新的主题</p>
          </div>
          <button
            class="btn-primary"
            :disabled="creatingSession || switchingType"
            @click="handleCreateSession"
          >
            新建会话
          </button>
        </div>
        <!-- 会话列表增加丝滑过渡效果：切换模块或加载时轻微淡出/下移 -->
        <div
          class="session-list"
          v-if="sessions.length"
          :class="{ 'session-list-switching': switchingType || loadingMessages }"
        >
          <div
            v-for="s in sessions"
            :key="s.id"
            :class="['session-item', { active: currentSession && currentSession.id === s.id }]"
            @click="handleSessionItemClick(s, $event)"
          >
            <div class="session-item-main">
              <div class="session-item-title-wrapper">
                <input
                  v-if="editingSessionId === s.id"
                  v-model="editingTitle"
                  class="session-item-title-input"
                  @blur="handleSaveTitle(s.id, $event)"
                  @keyup.enter="handleSaveTitle(s.id, $event)"
                  @keyup.esc="cancelEditTitle"
                  ref="titleInput"
                />
                <div v-else class="session-item-title">{{ s.title }}</div>
              </div>
              <div class="session-item-meta">
                <span class="session-item-time">{{ formatTime(s.updateTime || s.createTime) }}</span>
                <span v-if="s.type === 'game' && s.gameDifficulty" class="session-item-difficulty">
                  {{ getDifficultyText(s.gameDifficulty) }}
                </span>
              </div>
            </div>
            <div class="session-item-menu-trigger" @click.stop="toggleSessionMenu(s.id, $event)" @mousedown.stop>
              <span>⋯</span>
            </div>
            <transition name="menu-fade">
              <div 
                v-if="activeMenuSessionId == s.id" 
                class="session-item-menu" 
                :style="getMenuStyle(s.id)"
                @click.stop
              >
                <div class="session-menu-item" @click="handleRenameSession(s.id, s.title)">
                  <svg class="session-menu-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                  <span>重命名</span>
                </div>
                <div class="session-menu-item session-menu-item-delete" @click="handleDeleteSession(s.id)">
                  <svg class="session-menu-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M3 6h18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                  <span>删除</span>
                </div>
              </div>
            </transition>
          </div>
        </div>
        <div v-else class="session-empty">
          <p>还没有任何对话，点击右上角「新建会话」开始吧～</p>
        </div>
        <!-- 个人信息栏 -->
        <div class="user-info-bar" @click="showUserMenu = !showUserMenu">
          <div class="user-avatar-wrapper">
            <img v-if="userAvatar" :src="userAvatar" :alt="userName" class="user-avatar-img" />
            <div v-else class="user-avatar-default">{{ userInitial }}</div>
          </div>
          <span class="user-name">{{ userName || '用户' }}</span>
          <div class="user-menu-arrow" :class="{ open: showUserMenu }">▼</div>
        </div>
        <!-- 用户菜单下拉框 -->
        <transition name="menu-slide-up">
          <div v-if="showUserMenu" class="user-menu-dropdown">
            <div class="user-menu-item item-1" @click="openSettings('profile')">
              <span>个人信息</span>
            </div>
            <div class="user-menu-item item-2" @click="openSettings('password')">
              <span>修改密码</span>
            </div>
            <div class="user-menu-item logout item-3" @click="handleLogout">
              <span>退出登录</span>
            </div>
          </div>
        </transition>
      </section>

      <section class="chat-panel">
        <!-- 切换模块时的加载遮罩 -->
        <div v-if="switchingType" class="chat-loading-mask">
          <div class="chat-loading-spinner">
            <div class="spinner-dot"></div>
            <div class="spinner-dot"></div>
            <div class="spinner-dot"></div>
          </div>
          <div class="chat-loading-text">正在切换模块…</div>
        </div>
        <!-- 加载消息时的遮罩 -->
        <div v-if="loadingMessages && !switchingType" class="chat-loading-mask">
          <div class="chat-loading-spinner">
            <div class="spinner-dot"></div>
            <div class="spinner-dot"></div>
            <div class="spinner-dot"></div>
          </div>
          <div class="chat-loading-text">正在加载对话内容…</div>
        </div>
        <!-- 主要内容区域，切换时添加丝滑过渡效果 -->
        <div class="chat-content-wrapper" :class="{ 'chat-content-switching': switchingType }">
        <div class="chat-header">
          <div class="chat-ai-info">
            <div class="ai-avatar" :class="getAvatarClass">{{ gameAvatarText }}</div>
            <div>
              <h2 class="chat-ai-name">{{ currentAi.title }}</h2>
              <p class="chat-ai-desc">
                {{ getChatDescription() }}
              </p>
            </div>
          </div>
          <div class="chat-session-meta" v-if="currentSession">
            <span>会话 ID：{{ currentSession.id }}</span>
          </div>
        </div>

        <div v-if="activeType === 'persona'" class="persona-config" v-show="!currentSession || !currentSession.systemPrompt">
          <div class="persona-config-header">
            <div class="persona-config-title-wrap">
              <h3>人格设定</h3>
              <div class="persona-config-subtitle">为这个会话定制一个专属身份和说话风格</div>
            </div>
          </div>
          <div class="persona-config-body">
            <div class="persona-config-tip">
              <div class="persona-tip-title">可以从这些角度来设定：</div>
              <ul class="persona-tip-list">
                <li>职业 / 角色：温柔的英语老师、严格的面试官、理性的心理咨询师</li>
                <li>说话风格：幽默风趣、严谨冷静、温柔耐心、毒舌直接</li>
                <li>擅长领域：前端 / Java / 绘画 / 写作 / 情绪支持等</li>
              </ul>
            </div>
            <div class="persona-fields">
              <div class="persona-field">
                <div class="persona-field-label">角色名称</div>
                <input
                  v-model="personaForm.title"
                  class="input-line"
                  placeholder="例如：温柔的英语老师"
                />
              </div>
              <div class="persona-field">
                <div class="persona-field-label">人格描述</div>
                <textarea
                  v-model="personaForm.prompt"
                  class="textarea-block"
                  rows="3"
                  placeholder="用几句话描述 TA 的性格、说话方式、背景故事和擅长领域..."
                ></textarea>
              </div>
            </div>
          </div>
          <div class="persona-actions">
            <button class="btn-secondary" @click="resetPersonaForm">重置</button>
            <button
              class="btn-primary"
              :disabled="!personaForm.title.trim() || !personaForm.prompt.trim() || isAiResponding"
              @click="createPersonaSession"
            >
              保存并开始聊天
            </button>
          </div>
        </div>

        <div v-if="activeType === 'game'" class="game-config" v-show="!currentSession || !gameReady">
          <div class="game-config-header">
            <div class="game-config-title-wrap">
              <h3>游戏设置</h3>
              <div class="game-config-subtitle">选择难度、模式、对象和情境，开始你的情感之旅</div>
            </div>
          </div>
          <div class="game-config-body">
            <div class="game-fields">
              <div class="game-field">
                <div class="game-field-label">选择难度</div>
                <select v-model="gameForm.difficulty" class="select-line">
                  <option value="simple">简单</option>
                  <option value="normal">普通</option>
                  <option value="hard">困难</option>
                  <option value="hell">地狱</option>
                </select>
              </div>
              <div class="game-field">
                <div class="game-field-label">选择模式</div>
                <select v-model="gameForm.mode" class="select-line" @change="gameForm.scenario = ''">
                  <option value="哄哄">哄哄模式</option>
                  <option value="追追">追追模式</option>
                </select>
              </div>
              <div class="game-field">
                <div class="game-field-label">选择你的对象</div>
                <select v-model="gameForm.target" class="select-line">
                  <option value="男友">男友</option>
                  <option value="女友">女友</option>
                </select>
              </div>
              <div class="game-field">
                <div class="game-field-label">选择情境（可选）</div>
                <select v-model="gameForm.scenario" class="select-line">
                  <option value="">请选择情境或自定义</option>
                  <option v-for="s in gameScenarios[gameForm.mode]" :key="s" :value="s">{{ s }}</option>
                  <option value="__custom__">自定义情境</option>
                </select>
                <input
                  v-if="gameForm.scenario === '__custom__'"
                  v-model="gameForm.customScenario"
                  class="input-line"
                  placeholder="请输入自定义情境"
                  style="margin-top: 8px;"
                />
              </div>
            </div>
          </div>
          <div class="game-actions">
            <button class="btn-secondary" @click="resetGameForm">重置</button>
            <button class="btn-primary" @click="createGameSession">开始游戏</button>
          </div>
        </div>

        <div v-if="activeType === 'game' && currentSession && gameReady" class="game-progress-bar">
          <div class="progress-label">
            <span>{{ currentSession.gameMode === '追追' ? '好感度' : '愤怒值' }}</span>
            <span class="progress-value">{{ gameValue }}/100</span>
          </div>
          <div class="progress-track">
            <div
              class="progress-fill"
              :class="currentSession.gameMode === '追追' ? 'progress-love' : 'progress-anger'"
              :style="{ width: gameValue + '%' }"
            ></div>
          </div>
        </div>

        <div class="chat-body" ref="chatBody">
          <div v-if="messages.length === 0" class="chat-empty">
            <p>👇 请选择左侧会话或新建会话，然后向 {{ currentAi.title }} 提问</p>
            <ul>
              <li v-for="tip in currentAi.tips" :key="tip">{{ tip }}</li>
            </ul>
          </div>

          <div
            v-for="m in messages"
            :key="m.id"
            :class="['chat-message', m.role === 'user' ? 'from-user' : 'from-ai']"
          >
            <div class="avatar-wrap">
              <div
                v-if="m.role === 'assistant'"
                class="avatar ai-avatar"
                :class="getAvatarClass"
              >
                {{ gameAvatarText }}
              </div>
              <div v-else class="user-message-avatar-wrapper">
                <img v-if="userAvatar" :src="userAvatar" :alt="userName" class="user-message-avatar-img" />
                <div v-else class="user-message-avatar-default">{{ userInitial }}</div>
              </div>
            </div>
            <div class="bubble-wrap">
              <div v-if="m.role === 'assistant' && (!m.content || m.content.length === 0)" class="bubble typing-bubble">
                <span class="dot"></span><span class="dot"></span><span class="dot"></span>
              </div>
              <div v-else class="bubble" v-html="formatContent(m.content)"></div>
              <div class="meta">
                <span class="time">
                  {{ m.role === 'assistant' && (!m.content || m.content.length === 0) ? '正在思考...' : formatTime(m.createTime) }}
                </span>
              </div>
              <div v-if="m.imageUrls" class="image-list">
                <img
                  v-for="url in parseImageUrls(m.imageUrls)"
                  :key="url"
                  :src="url"
                  class="image-thumb"
                />
              </div>
            </div>
          </div>
        </div>

        <footer class="chat-input-area">
          <div v-if="activeType === 'vision'" class="upload-row">
            <label class="upload-btn">
              上传图片
              <input type="file" accept="image/*" @change="handleFileChange" hidden>
            </label>
            <div class="upload-preview" v-if="uploadFiles.length">
              <div class="upload-chip">
                <span class="name">{{ uploadFiles[0].name }}</span>
                <button class="remove" @click="removeUpload(0)">×</button>
              </div>
            </div>
          </div>

          <div class="input-row">
            <textarea
              ref="textareaInput"
              v-model="inputText"
              class="textarea-input"
              :placeholder="getInputPlaceholder()"
              :disabled="isAiResponding || !personaReady || !gameReady || isGameOver"
              @keydown.enter.exact.prevent="handleSend"
              @keydown.enter.shift.stop
              @input="adjustTextareaHeight"
            ></textarea>
            <button class="btn-primary send-btn" :disabled="isAiResponding || !canSend || !personaReady || !gameReady || isGameOver" @click="handleSend">
              发送
            </button>
          </div>
        </footer>
        </div>
      </section>
    </main>

    <!-- 设置弹窗 -->
    <div v-if="showSettingsModal" class="settings-modal-overlay" @click="closeSettings">
      <div class="settings-modal" @click.stop>
        <div class="settings-modal-header">
          <h2>系统设置</h2>
          <button class="settings-close-btn" @click="closeSettings">×</button>
        </div>
        <div class="settings-modal-body">
          <div class="settings-sidebar">
            <div class="settings-nav-item" :class="{ active: settingsActiveTab === 'profile' }" @click="settingsActiveTab = 'profile'">
              <span>个人信息</span>
            </div>
            <div class="settings-nav-item" :class="{ active: settingsActiveTab === 'password' }" @click="settingsActiveTab = 'password'">
              <span>修改密码</span>
            </div>
          </div>
          <div class="settings-content">
            <!-- 个人信息 -->
            <UserProfileSettings v-if="settingsActiveTab === 'profile'" @close="closeSettings" />
            <!-- 修改密码 -->
            <ChangePasswordSettings v-if="settingsActiveTab === 'password'" @close="closeSettings" />
          </div>
        </div>
      </div>
    </div>

    <!-- 删除确认对话框 -->
    <transition name="dialog-fade">
      <div v-if="showDeleteConfirm" class="delete-confirm-overlay" @click="cancelDelete">
        <div class="delete-confirm-dialog" @click.stop>
          <div class="delete-confirm-icon">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 9v4m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <div class="delete-confirm-title">确认删除</div>
          <div class="delete-confirm-message">你确认要删除该会话记录吗？删除后无法恢复。</div>
          <div class="delete-confirm-actions">
            <button class="delete-confirm-btn delete-confirm-btn-cancel" @click="cancelDelete">取消</button>
            <button class="delete-confirm-btn delete-confirm-btn-confirm" @click="confirmDelete">确认删除</button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script>
import MarkdownIt from 'markdown-it'
import { createSession, listSessions, listMessages, sendChat, uploadImages, initGameFirstMessage, initPersonaFirstMessage, renameSession, deleteSession } from '../services/chatApi'
import { getUserInfo } from '../services/userApi'
import UserProfileSettings from '../components/UserProfileSettings.vue'
import ChangePasswordSettings from '../components/ChangePasswordSettings.vue'

export default {
  name: 'Home',
  components: {
    UserProfileSettings,
    ChangePasswordSettings
  },
  data () {
    return {
      aiTypes: [
        { type: 'encyclopedia', title: '百科全书 AI', desc: '上知天文，下知地理', longDesc: '全领域通用问答助手，适合查资料、问知识、写作构思等场景。', avatarText: '百科', tips: ['例如：黑洞是怎么形成的？', '给我讲讲三国时期的关键战役。', '帮我设计一条云南 7 天旅行路线。'] },
        { type: 'code', title: '代码大师', desc: '写代码 / 查问题', longDesc: '精通前后端与工程实践的代码 AI，支持代码编写、bug 分析与重构建议。', avatarText: '代码', tips: ['帮我用 Vue2 写一个带分页的表格组件。', '这段报错怎么解决？贴上错误日志一起发给我。', '请用 Java 写一个基于 Spring Boot 的登录接口。'] },
        { type: 'vision', title: '图片分析大师', desc: '看图说话 / 抓细节', longDesc: '支持多张图片上传，从构图、内容到风格进行全面分析。', avatarText: '图片', tips: ['上传一张界面截图，让我帮你做 UI 体验点评。', '上传产品照片，让我写一段营销文案。', '上传报表截图，让我帮你总结关键结论。'] },
        { type: 'persona', title: '自定义人格', desc: '随心设定角色', longDesc: '你可以设定任何安全合规的角色人格，和它长期持续对话。', avatarText: '角色', tips: ['设定一个严谨但幽默的物理学家，陪我练习提问和思考。', '设定一个面试官，帮我模拟 Java 后端面试。', '设定一个温柔的心理咨询师，和我聊聊压力管理。'] },
        { type: 'game', title: '哄哄追追模拟器', desc: '情感对话游戏', longDesc: '通过对话提升好感度或降低愤怒值，体验真实的情感互动。', avatarText: '❤️', tips: ['选择合适的难度和模式，开始你的情感之旅。', '注意观察对方情绪，选择合适的回应方式。', '真诚和体贴是成功的关键。'] }
      ],
      activeType: 'encyclopedia',
      sessions: [],
      currentSession: null,
      messages: [],
      inputText: '',
      uploadFiles: [],
      loadingMessages: false,
      switchingType: false, // 正在切换AI模块
      isAiResponding: false,
      creatingSession: false, // 是否正在创建/切换新会话，防止连点
      markdown: null,
      indicatorLeft: 0,
      indicatorWidth: 0,
      personaForm: {
        title: '',
        prompt: ''
      },
      gameForm: {
        difficulty: 'normal',
        mode: '哄哄',
        target: '女友',
        scenario: '',
        customScenario: ''
      },
      gameScenarios: {
        哄哄: [
          '因为公司加班，导致你很晚回家，Ta生气啦！',
          '周末约会你迟到了两个小时，Ta生气啦！',
          '你因为打游戏而忽略了你的对象，Ta生气啦！',
          '因为在人群之中看了其他帅哥/美女一眼，Ta生气啦！',
          '忘记了你对象的生日，Ta不理你了！',
          '你们两个正在闹分手，请挽回你的对象。'
        ],
        追追: [
          '咖啡馆中，你们正在约会。',
          '现在正是周末，你们相约一起来看电影。',
          '你们彼此路过，你勇敢上去打招呼。',
          'Ta摔倒了，你正要去扶Ta。',
          '你们是网友，无话不谈。',
          '你们十年没见面了，如今再次又相遇了。'
        ]
      },
      // 用户信息
      userName: localStorage.getItem('name') || '',
      userAvatar: localStorage.getItem('avatar') || '',
      showUserMenu: false,
      showSettingsModal: false,
      settingsActiveTab: 'profile', // profile, password
      victoryDialogVisible: false,
      // 会话菜单相关
      activeMenuSessionId: null,
      editingSessionId: null,
      editingTitle: '',
      originalTitle: '', // 保存原始标题用于比较
      menuPosition: { top: 0, right: 0 },
      // 删除确认对话框
      showDeleteConfirm: false,
      pendingDeleteSessionId: null
    }
  },
  computed: {
    currentAi () {
      return this.aiTypes.find(i => i.type === this.activeType) || this.aiTypes[0]
    },
    indicatorStyle () {
      return {
        width: this.indicatorWidth + 'px',
        transform: `translateX(${this.indicatorLeft}px)`
      }
    },
    personaReady () {
      if (this.activeType !== 'persona') return true
      return !!(this.currentSession && this.currentSession.systemPrompt)
    },
    gameReady () {
      if (this.activeType !== 'game') return true
      if (!this.currentSession) return false
      return !!(this.currentSession.gameDifficulty && this.currentSession.gameMode && this.currentSession.gameTarget)
    },
    gameValue () {
      if (this.activeType !== 'game' || !this.currentSession) return null
      // 如果gameValue是0，需要明确判断，因为0是falsy值
      if (this.currentSession.gameValue !== undefined && this.currentSession.gameValue !== null) {
        return this.currentSession.gameValue
      }
      return this.currentSession.gameMode === '追追' ? 10 : 90
    },
    gameStatus () {
      if (this.activeType !== 'game' || !this.currentSession) return null
      return this.currentSession.gameStatus || 'playing'
    },
    userInitial () {
      const name = this.userName || '用户'
      // 获取第一个字符，如果是中文取第一个字符，如果是英文取首字母大写
      const firstChar = name.charAt(0).toUpperCase()
      return firstChar || 'U'
    },
    isGameOver () {
      return this.gameStatus === 'failed' || this.gameStatus === 'victory'
    },
    gameAvatarText () {
      if (this.activeType === 'game' && this.currentSession && this.currentSession.gameTarget) {
        return this.currentSession.gameTarget === '男友' ? '👨' : '👩'
      }
      return (this.currentAi && this.currentAi.avatarText) || 'AI'
    },
    getAvatarClass () {
      if (this.activeType === 'game' && this.currentSession && this.currentSession.gameTarget) {
        return this.currentSession.gameTarget === '男友' 
          ? 'ai-avatar-game ai-avatar-game-male' 
          : 'ai-avatar-game ai-avatar-game-female'
      }
      return 'ai-avatar-' + (this.activeType || 'encyclopedia')
    },
    canSend () {
      if (this.activeType === 'vision') {
          return !!this.inputText.trim() || this.uploadFiles.length > 0
      }
      return !!this.inputText.trim()
    }
  },
  created () {
    this.markdown = new MarkdownIt({
      html: false,
      linkify: true,
      breaks: true
    })
    try {
      const savedType = window.localStorage.getItem('aichat-active-type')
      if (savedType && this.aiTypes.some(t => t.type === savedType)) {
        this.activeType = savedType
      }
    } catch (e) {
      console.warn('restore activeType from localStorage failed', e)
    }
    // 加载用户信息
    this.loadUserInfo()
    this.loadingMessages = true
    this.fetchSessions()
      .finally(() => {
        this.loadingMessages = false
        this.$nextTick(this.updateIndicator)
      })
  },
  mounted () {
    const el = this.$refs.chatBody
    if (el) {
      el.addEventListener('click', this.handleCodeCopyClick)
    }
    window.addEventListener('resize', this.updateIndicator)
    // 点击外部关闭菜单
    document.addEventListener('click', this.handleClickOutside)
    // 初始化 textarea 高度
    this.$nextTick(() => {
      this.adjustTextareaHeight()
    })
  },
  beforeDestroy () {
    const el = this.$refs.chatBody
    if (el) {
      el.removeEventListener('click', this.handleCodeCopyClick)
    }
    window.removeEventListener('resize', this.updateIndicator)
    document.removeEventListener('click', this.handleClickOutside)
  },
  methods: {
    async switchType (type) {
      // 如果正在切换中，忽略新的点击，防止频繁切换导致状态错乱/界面“卡住”
      if (this.switchingType) return
      if (this.activeType === type) return
      
      // 立即显示加载状态，隐藏内容
      this.switchingType = true
      
      // 等待下一个tick，确保加载遮罩显示
      await this.$nextTick()
      
      try {
        window.localStorage.setItem('aichat-active-type', type)
      } catch (e) {
        console.warn('save activeType to localStorage failed', e)
      }
      
      // 先清空数据，避免显示旧内容
      this.currentSession = null
      this.messages = []
      this.inputText = ''
      this.uploadFiles = []
      this.victoryDialogVisible = false
      if (type === 'persona') {
        this.resetPersonaForm()
      }
      
      // 更新activeType
      this.activeType = type
      
      // 再等待一个tick，确保activeType更新后DOM重新渲染
      await this.$nextTick()
      
      // 加载数据
      try {
        await this.fetchSessions()
        this.$nextTick(this.updateIndicator)
      } finally {
        // 数据加载完成后，隐藏加载状态
        this.switchingType = false
      }
    },
    async fetchSessions () {
      try {
        const list = await listSessions(this.activeType)
        this.sessions = list || []
        if (this.sessions.length && !this.currentSession) {
          await this.loadSession(this.sessions[0])
        }
      } catch (e) {
        console.error(e)
      }
    },
    async loadSession (session) {
      this.currentSession = session
      this.loadingMessages = true
      try {
        const list = await listMessages(session.id)
        this.messages = list || []
        this.$nextTick(this.scrollToBottom)
        // 如果加载的会话是空的，且是自定义人格或游戏模式，触发初始化消息（AI先说话）
        // 注意：游戏模式只有在gameReady为true时才自动初始化消息
        if ((!this.messages || this.messages.length === 0) && 
            (session.type === 'persona' || session.type === 'game')) {
          if (session.type === 'persona') {
            await this.initPersonaFirstMessage()
          } else if (session.type === 'game') {
            // 只有在游戏设置完成（gameReady为true）时才自动初始化消息
            // 等待下一个tick，确保gameReady计算属性已更新
            await this.$nextTick()
            if (this.gameReady) {
              await this.initGameFirstMessage()
            }
          }
        }
      } catch (e) {
        console.error(e)
      } finally {
        this.loadingMessages = false
      }
    },
    updateIndicator () {
      const tabs = this.$refs.aiTab
      const container = this.$refs.aiTabs
      if (!tabs || !container) return
      const index = this.aiTypes.findIndex(i => i.type === this.activeType)
      const safeIndex = index >= 0 ? index : 0
      const currentTab = Array.isArray(tabs) ? tabs[safeIndex] : tabs
      if (!currentTab) return
      const tabRect = currentTab.getBoundingClientRect()
      const containerRect = container.getBoundingClientRect()
      this.indicatorLeft = tabRect.left - containerRect.left
      this.indicatorWidth = tabRect.width
    },
    async handleCreateSession () {
      // 防抖：如果已经在创建/查找会话，就直接返回
      if (this.creatingSession) return
      this.creatingSession = true
      try {
        if (this.activeType === 'persona') {
          this.currentSession = null
          this.messages = []
          this.resetPersonaForm()
          return
        }
        // 如果当前会话存在且没有消息，直接使用当前会话
        if (this.currentSession && (!this.messages || this.messages.length === 0)) {
          return
        }
        // 先检查是否已经存在空的会话（没有聊天记录的会话）
        const emptySession = await this.findEmptySession()
        if (emptySession) {
          // 如果找到空会话，直接跳转到该会话
          await this.loadSession(emptySession)
          return
        }
        // 如果没有空会话，才创建新会话
        await this.createGenericSession()
      } finally {
        this.creatingSession = false
      }
    },
    async findEmptySession () {
      // 遍历当前AI类型下的所有会话，查找第一个没有消息的会话
      for (const session of this.sessions) {
        // 跳过当前会话，因为已经在上面检查过了
        if (this.currentSession && session.id === this.currentSession.id) {
          continue
        }
        try {
          const messages = await listMessages(session.id)
          if (!messages || messages.length === 0) {
            // 找到空会话，返回它
            return session
          }
        } catch (e) {
          // 如果获取消息失败，跳过这个会话
          console.warn(`获取会话 ${session.id} 的消息失败:`, e)
          continue
        }
      }
      // 没有找到空会话
      return null
    },
    async createGenericSession () {
      try {
        const payload = { type: this.activeType }
        const session = await createSession(payload)
        this.sessions.unshift(session)
        await this.loadSession(session)
      } catch (e) {
        console.error(e)
      }
    },
    resetPersonaForm () {
      this.personaForm.title = ''
      this.personaForm.prompt = ''
    },
    async createPersonaSession () {
      const title = this.personaForm.title.trim()
      const prompt = this.personaForm.prompt.trim()
      if (!title) {
        this.$message.warning('请先填写角色名称')
        return
      }
      if (!prompt) {
        this.$message.warning('请先填写人格设定说明')
        return
      }
      try {
        const payload = {
          type: 'persona',
          title,
          systemPrompt: prompt
        }
        const session = await createSession(payload)
        session.systemPrompt = payload.systemPrompt
        this.sessions.unshift(session)
        this.currentSession = session
        this.messages = []
        await this.initPersonaFirstMessage()
        this.resetPersonaForm()
      } catch (e) {
        console.error(e)
      }
    },
    async initPersonaFirstMessage () {
      if (!this.currentSession || this.currentSession.type !== 'persona') return
      // 设置AI正在响应，禁用输入框
      this.isAiResponding = true
      try {
        // 先插入一个思考中的占位气泡，保证在网络请求期间也有「正在思考」效果
        const thinkingMsg = {
          id: 'ai-init-thinking-' + Date.now(),
          role: 'assistant',
          content: '',
          imageUrls: null,
          createTime: new Date().toISOString()
        }
        this.messages.push(thinkingMsg)
        const thinkingIndex = this.messages.length - 1
        this.$nextTick(this.scrollToBottom)

        const resp = await initPersonaFirstMessage(this.currentSession.id)
        if (resp.messages && resp.messages.length > 0) {
          // 如果返回的是消息列表，优先对首条助手消息做打字动画，展示“正在思考”气泡
          this.messages = resp.messages
          const aiIndex = this.messages.findIndex(m => m.role === 'assistant' && m.content)
          if (aiIndex !== -1) {
            const fullText = this.messages[aiIndex].content || ''
            this.$set(this.messages[aiIndex], 'content', '')
            this.$nextTick(() => {
              this.scrollToBottom()
              this.startTypewriter(aiIndex, fullText)
            })
            return // startTypewriter结束后会自动解除禁用
          }
          // 没有可动画的助手消息，直接滚动并解除禁用
          this.$nextTick(this.scrollToBottom)
          this.isAiResponding = false
        } else if (resp.answer) {
          // 如果返回的是答案，复用占位气泡，使用打字效果显示
          const messageIndex = thinkingIndex
          this.$nextTick(() => {
            this.scrollToBottom()
            // 使用打字效果显示AI的初始化消息
            this.startTypewriter(messageIndex, resp.answer)
          })
          return // 打字效果完成后会自动设置 isAiResponding = false
        }
        // 如果没有返回消息，也要解除禁用
        this.isAiResponding = false
      } catch (e) {
        console.error(e)
        this.isAiResponding = false
      }
    },
    async handleSend () {
      if (!this.canSend) return
      if (!this.currentSession) {
        await this.createGenericSession()
      }
      if (!this.currentSession) return
      this.isAiResponding = true
      const text = this.inputText.trim()
      const files = this.activeType === 'vision' ? this.uploadFiles.slice() : []
      this.inputText = ''
      this.uploadFiles = []
      // 重置 textarea 高度
      this.$nextTick(() => {
        const textarea = this.$refs.textareaInput
        if (textarea) {
          textarea.style.height = 'auto'
        }
      })
      const now = new Date()
      const userMsg = {
        id: 'user-' + now.getTime(),
        role: 'user',
        content: text,
        imageUrls: null,
        createTime: now.toISOString()
      }
      if (!this.messages) {
        this.messages = []
      }
      this.messages.push(userMsg)
      const userIndex = this.messages.length - 1
      this.$nextTick(() => {
        this.scrollToBottom()
        this.$forceUpdate()
      })
      const aiMsg = {
        id: 'ai-' + now.getTime(),
        role: 'assistant',
        content: '',
        imageUrls: null,
        createTime: now.toISOString()
      }
      this.messages.push(aiMsg)
      const aiIndex = this.messages.length - 1
      this.$nextTick(() => {
        this.scrollToBottom()
        this.$forceUpdate()
      })
      try {
        let imageUrls = []
        if (this.activeType === 'vision' && files.length) {
          const res = await uploadImages(files)
          imageUrls = res.urls || []
          if (imageUrls.length) {
            this.$set(this.messages[userIndex], 'imageUrls', JSON.stringify(imageUrls))
          }
        }
        const payload = {
          sessionId: this.currentSession.id,
          type: this.activeType,
          content: text,
          imageUrls: imageUrls
        }
        const timeout = 120000
        const resp = await sendChat(payload, timeout)
        const answer = resp && resp.answer ? resp.answer : ''
        if (this.activeType === 'game' && resp) {
          await this.handleGameResponse(resp)
        }
        if (resp && resp.sessionTitle && this.currentSession) {
          this.currentSession.title = resp.sessionTitle
          const sessionInList = this.sessions.find(s => s.id === this.currentSession.id)
          if (sessionInList) {
            this.$set(sessionInList, 'title', resp.sessionTitle)
          }
        }
        this.startTypewriter(aiIndex, answer)
      } catch (e) {
        console.error(e)
        try {
          const latestMessages = await listMessages(this.currentSession.id)
          if (latestMessages && latestMessages.length > this.messages.length) {
            this.messages = latestMessages
            this.$nextTick(this.scrollToBottom)
            if (this.currentSession && latestMessages.length > 0) {
              const sessions = await listSessions(this.activeType)
              const updatedSession = sessions.find(s => s.id === this.currentSession.id)
              if (updatedSession && updatedSession.title !== this.currentSession.title) {
                this.currentSession.title = updatedSession.title
                const sessionInList = this.sessions.find(s => s.id === this.currentSession.id)
                if (sessionInList) {
                  this.$set(sessionInList, 'title', updatedSession.title)
                }
              }
            }
            const lastMessage = latestMessages[latestMessages.length - 1]
            if (lastMessage && lastMessage.role === 'assistant' && lastMessage.content) {
              this.isAiResponding = false
            }
          } else {
            if (this.messages[aiIndex]) {
              this.$set(this.messages[aiIndex], 'content', 'AI 服务暂时不可用，请稍后重试。')
            }
            this.isAiResponding = false
          }
        } catch (reloadError) {
          console.error('重新加载消息失败', reloadError)
          if (this.messages[aiIndex]) {
            this.$set(this.messages[aiIndex], 'content', 'AI 服务暂时不可用，请稍后重试。')
          }
          this.isAiResponding = false
        }
      }
    },
    handleFileChange (e) {
      const files = Array.from(e.target.files || [])
      if (files.length > 0) {
        this.uploadFiles = [files[0]]
      }
      e.target.value = ''
    },
    removeUpload (index) {
      this.uploadFiles.splice(index, 1)
    },
    scrollToBottom () {
      const el = this.$refs.chatBody
      if (el) {
        el.scrollTop = el.scrollHeight
      }
    },
    adjustTextareaHeight () {
      this.$nextTick(() => {
        const textarea = this.$refs.textareaInput
        if (textarea) {
          // 重置高度以获取正确的 scrollHeight
          textarea.style.height = 'auto'
          // 计算新高度，但不超过最大高度
          const maxHeight = 200 // 与 CSS 中的 max-height 保持一致
          const newHeight = Math.min(textarea.scrollHeight, maxHeight)
          textarea.style.height = newHeight + 'px'
        }
      })
    },
    formatTime (value) {
      if (!value) return ''
      const date = typeof value === 'string' ? new Date(value) : new Date(value)
      if (Number.isNaN(date.getTime())) return ''
      const y = date.getFullYear()
      const m = String(date.getMonth() + 1).padStart(2, '0')
      const d = String(date.getDate()).padStart(2, '0')
      const hh = String(date.getHours()).padStart(2, '0')
      const mm = String(date.getMinutes()).padStart(2, '0')
      return `${y}-${m}-${d} ${hh}:${mm}`
    },
    parseImageUrls (json) {
      try {
        const arr = JSON.parse(json)
        return Array.isArray(arr) ? arr : []
      } catch (e) {
        return []
      }
    },
    formatContent (text) {
      if (!text) return ''
      if (!this.markdown) {
        return text.replace(/\n/g, '<br/>')
      }
      let html = this.markdown.render(text)
      html = html.replace(
        /<pre><code class="([^"]*)">/g,
        '<div class="code-block"><div class="code-block-header"><span class="code-lang">$1</span><button class="code-copy-btn" type="button">复制</button></div><pre><code class="$1">'
      )
      html = html.replace(/<\/code><\/pre>/g, '</code></pre></div>')
      return html
    },
    handleCodeCopyClick (event) {
      const target = event.target
      if (!target || !target.classList.contains('code-copy-btn')) return
      const block = target.closest('.code-block')
      if (!block) return
      const codeEl = block.querySelector('pre > code')
      if (!codeEl) return
      const text = codeEl.innerText || codeEl.textContent || ''
      if (!text) return
      const doFeedback = () => {
        const oldText = target.innerText
        target.innerText = '已复制'
        target.disabled = true
        setTimeout(() => {
          target.innerText = oldText
          target.disabled = false
        }, 1500)
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(doFeedback).catch(() => {})
      } else {
        const textarea = document.createElement('textarea')
        textarea.value = text
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        try {
          document.execCommand('copy')
          doFeedback()
        } catch (e) {
          console.error(e)
        }
        document.body.removeChild(textarea)
      }
    },
    startTypewriter (messageIndex, fullText) {
      if (!fullText) {
        this.isAiResponding = false
        return
      }
      const step = 4
      let current = 0
      let timer = null
      const update = () => {
        if (!this.messages[messageIndex]) {
          if (timer) {
            clearInterval(timer)
          }
          this.isAiResponding = false
          return
        }
        const next = fullText.slice(current, current + step)
        const currentContent = this.messages[messageIndex].content || ''
        this.$set(this.messages[messageIndex], 'content', currentContent + next)
        current += step
        this.$nextTick(this.scrollToBottom)
        if (current >= fullText.length) {
          if (timer) {
            clearInterval(timer)
          }
          this.isAiResponding = false
        }
      }
      update()
      timer = setInterval(update, 10)
    },
    getInputPlaceholder () {
      if (this.isAiResponding) {
        return '请等对方回答完毕...'
      }
      if (this.activeType === 'persona' && !this.personaReady) {
        return '请先完成上方人格设定，再开始聊天～'
      }
      if (this.activeType === 'game' && !this.gameReady) {
        return '请先完成上方游戏设置，再开始聊天～'
      }
      if (this.activeType === 'game' && this.isGameOver) {
        return this.gameStatus === 'victory' ? '游戏胜利！' : '游戏失败！'
      }
      return `和 ${this.currentAi.title} 聊点什么？按 Enter 发送，Shift+Enter 换行`
    },
    getChatDescription () {
      if (this.activeType === 'game' || this.activeType === 'persona') {
        return this.currentAi.longDesc
      }
      if (this.currentSession && this.currentSession.title) {
        const defaultTitles = {
          encyclopedia: '百科全书会话',
          code: '代码助手会话',
          vision: '图片分析会话',
          persona: '自定义人格会话',
          game: '哄哄追追模拟器会话'
        }
        const defaultTitle = defaultTitles[this.activeType] || ''
        if (this.currentSession.title !== defaultTitle) {
          return this.currentSession.title
        }
      }
      return this.currentAi.longDesc
    },
    getDifficultyText (difficulty) {
      const map = {
        simple: '简单',
        normal: '普通',
        hard: '困难',
        hell: '地狱'
      }
      return map[difficulty] || difficulty
    },
    resetGameForm () {
      this.gameForm.difficulty = 'normal'
      this.gameForm.mode = '哄哄'
      this.gameForm.target = '女友'
      this.gameForm.scenario = ''
      this.gameForm.customScenario = ''
    },
    async createGameSession () {
      const scenario = this.gameForm.scenario === '__custom__' 
        ? this.gameForm.customScenario.trim() 
        : this.gameForm.scenario
      if (!scenario) {
        this.$message.warning('请选择或输入情境')
        return
      }
      try {
        const payload = {
          type: 'game',
          title: `${this.gameForm.mode}模式 - ${this.gameForm.target}`,
          gameDifficulty: this.gameForm.difficulty,
          gameMode: this.gameForm.mode,
          gameTarget: this.gameForm.target,
          gameScenario: scenario
        }
        const session = await createSession(payload)
        this.sessions.unshift(session)
        this.currentSession = session
        this.messages = []
        await this.initGameFirstMessage()
      } catch (e) {
        console.error(e)
      }
    },
    async initGameFirstMessage () {
      if (!this.currentSession || this.currentSession.type !== 'game') return
      // 设置AI正在响应，禁用输入框
      this.isAiResponding = true
      try {
        // 先插入一个思考中的占位气泡，保证在网络请求期间也有「正在思考」效果
        const thinkingMsg = {
          id: 'game-init-thinking-' + Date.now(),
          role: 'assistant',
          content: '',
          imageUrls: null,
          createTime: new Date().toISOString()
        }
        this.messages.push(thinkingMsg)
        const thinkingIndex = this.messages.length - 1
        this.$nextTick(this.scrollToBottom)

        const resp = await initGameFirstMessage(this.currentSession.id)
        if (resp.gameValue !== undefined) {
          this.currentSession.gameValue = resp.gameValue
        }
        if (resp.gameStatus) {
          this.currentSession.gameStatus = resp.gameStatus
        }
        if (resp.messages && resp.messages.length > 0) {
          // 如果返回的是消息列表，优先对首条助手消息做打字动画，展示“正在思考”气泡
          this.messages = resp.messages
          const aiIndex = this.messages.findIndex(m => m.role === 'assistant' && m.content)
          if (aiIndex !== -1) {
            const fullText = this.messages[aiIndex].content || ''
            this.$set(this.messages[aiIndex], 'content', '')
            this.$nextTick(() => {
              this.scrollToBottom()
              this.startTypewriter(aiIndex, fullText)
            })
            return // startTypewriter结束后会自动解除禁用
          }
          // 没有可动画的助手消息，直接滚动并解除禁用
          this.$nextTick(this.scrollToBottom)
          this.isAiResponding = false
        } else if (resp.answer) {
          // 如果返回的是答案，复用占位气泡，使用打字效果显示
          const messageIndex = thinkingIndex
          this.$nextTick(() => {
            this.scrollToBottom()
            // 使用打字效果显示AI的初始化消息
            this.startTypewriter(messageIndex, resp.answer)
          })
          return // 打字效果完成后会自动设置 isAiResponding = false
        }
        // 如果没有返回消息，也要解除禁用
        this.isAiResponding = false
      } catch (e) {
        console.error(e)
        this.isAiResponding = false
      }
    },
    async handleGameResponse (resp) {
      if (resp.gameValue !== undefined) {
        this.currentSession.gameValue = resp.gameValue
      }
      if (resp.gameStatus) {
        this.currentSession.gameStatus = resp.gameStatus
      }
      if (resp.gameStatus === 'victory') {
        if (!this.currentSession.victoryNotified) {
          this.currentSession.victoryNotified = true
          this.$message.success('游戏胜利！')
          // 延迟一下让用户看到胜利提示
          setTimeout(async () => {
            const continueGame = window.confirm('是否继续游戏？')
            if (!continueGame) {
              this.currentSession = null
              this.messages = []
              await this.fetchSessions()
            }
          }, 1000)
        }
      } else if (resp.gameStatus === 'failed') {
        this.$message.error('游戏失败！')
      }
    },
    openSettings (tab) {
      this.showUserMenu = false
      this.settingsActiveTab = tab
      this.showSettingsModal = true
    },
    closeSettings () {
      this.showSettingsModal = false
    },
    handleLogout () {
      localStorage.removeItem('token')
      localStorage.removeItem('userId')
      localStorage.removeItem('username')
      localStorage.removeItem('name')
      localStorage.removeItem('avatar')
      this.$message.success('已退出登录')
      setTimeout(() => {
        window.location.replace('/#/login')
      }, 500)
    },
    async loadUserInfo () {
      try {
        const res = await getUserInfo()
        if (res.code === 0 && res.data) {
          const user = res.data
          this.userName = user.name || ''
          this.userAvatar = user.img || ''
          // 更新localStorage
          if (user.name) localStorage.setItem('name', user.name)
          if (user.img) localStorage.setItem('avatar', user.img)
        }
      } catch (e) {
        console.error('加载用户信息失败', e)
        // 如果加载失败，使用localStorage中的值
        this.userName = localStorage.getItem('name') || ''
        this.userAvatar = localStorage.getItem('avatar') || ''
      }
    },
    handleSessionItemClick (session, event) {
      // 如果点击的是菜单按钮或菜单本身，不触发加载会话
      if (event.target.closest('.session-item-menu-trigger') || event.target.closest('.session-item-menu')) {
        return
      }
      this.loadSession(session)
      this.activeMenuSessionId = null
    },
    toggleSessionMenu (sessionId, event) {
      if (event) {
        event.stopPropagation()
        event.preventDefault()
      }
      // 使用 == 而不是 === 来处理可能的类型不匹配
      if (this.activeMenuSessionId == sessionId) {
        this.activeMenuSessionId = null
      } else {
        this.activeMenuSessionId = sessionId
        // 计算菜单位置
        this.$nextTick(() => {
          this.updateMenuPosition(event)
        })
      }
    },
    updateMenuPosition (event) {
      const trigger = event.target.closest('.session-item-menu-trigger')
      if (trigger) {
        const rect = trigger.getBoundingClientRect()
        this.menuPosition = {
          top: rect.bottom + 4,
          right: window.innerWidth - rect.right
        }
      }
    },
    getMenuStyle (sessionId) {
      if (this.activeMenuSessionId == sessionId) {
        return {
          top: this.menuPosition.top + 'px',
          right: this.menuPosition.right + 'px'
        }
      }
      return {}
    },
    handleRenameSession (sessionId, currentTitle) {
      this.activeMenuSessionId = null
      this.editingSessionId = sessionId
      this.editingTitle = currentTitle
      this.originalTitle = currentTitle // 保存原始标题
      this.$nextTick(() => {
        const input = this.$refs.titleInput
        if (input && input.length > 0) {
          input[0].focus()
          input[0].select()
        }
      })
    },
    async handleSaveTitle (sessionId, event) {
      // 如果按了 Enter 键，阻止默认行为
      if (event && event.type === 'keyup' && event.key === 'Enter') {
        event.preventDefault()
        event.stopPropagation()
      }
      
      const newTitle = this.editingTitle ? this.editingTitle.trim() : ''
      
      // 如果标题为空，直接取消编辑，不报错
      if (newTitle === '') {
        this.cancelEditTitle()
        return
      }
      
      // 前端校验：如果新旧标题相同，直接取消编辑，不保存也不提示
      if (newTitle === this.originalTitle) {
        this.cancelEditTitle()
        return
      }
      
      try {
        await renameSession(sessionId, newTitle)
        // 更新本地数据
        const session = this.sessions.find(s => s.id === sessionId)
        if (session) {
          session.title = newTitle
        }
        if (this.currentSession && this.currentSession.id === sessionId) {
          this.currentSession.title = newTitle
        }
        this.$message.success('重命名成功')
        this.editingSessionId = null
        this.editingTitle = ''
        this.originalTitle = ''
      } catch (e) {
        console.error('重命名失败', e)
        this.$message.error(e.response?.data?.msg || '重命名失败')
        this.cancelEditTitle()
      }
    },
    cancelEditTitle () {
      this.editingSessionId = null
      this.editingTitle = ''
      this.originalTitle = ''
    },
    handleDeleteSession (sessionId) {
      this.activeMenuSessionId = null
      this.pendingDeleteSessionId = sessionId
      this.showDeleteConfirm = true
    },
    cancelDelete () {
      this.showDeleteConfirm = false
      this.pendingDeleteSessionId = null
    },
    async confirmDelete () {
      if (!this.pendingDeleteSessionId) {
        return
      }
      const sessionId = this.pendingDeleteSessionId
      this.showDeleteConfirm = false
      this.pendingDeleteSessionId = null
      
      try {
        await deleteSession(sessionId)
        // 从列表中移除
        const index = this.sessions.findIndex(s => s.id === sessionId)
        if (index !== -1) {
          this.sessions.splice(index, 1)
        }
        // 如果删除的是当前会话，清空当前会话和消息
        if (this.currentSession && this.currentSession.id === sessionId) {
          this.currentSession = null
          this.messages = []
        }
        this.$message.success('删除成功')
      } catch (e) {
        console.error('删除失败', e)
        this.$message.error(e.response?.data?.msg || '删除失败')
      }
    },
    handleClickOutside (event) {
      // 如果点击的不是菜单相关元素，关闭菜单
      if (!event.target.closest('.session-item-menu') && !event.target.closest('.session-item-menu-trigger')) {
        this.activeMenuSessionId = null
      }
    }
  }
}
</script>

<style>
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  padding: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  background: radial-gradient(circle at top left, #1f2933 0%, #020617 45%, #020617 100%);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

/* 移动端body优化 */
@media (max-width: 768px) {
  body {
    overflow-x: hidden;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    position: relative;
  }
  
  html {
    overflow-x: hidden;
    -webkit-overflow-scrolling: touch;
  }
}

.app-root {
  min-height: 100vh;
  height: 100vh;
  color: #e5e7eb;
  display: flex;
  flex-direction: column;
  padding: 16px 24px 24px;
  overflow: hidden;
  position: relative;
}

/* 移动端允许滚动 */
@media (max-width: 768px) {
  .app-root {
    height: auto;
    min-height: 100vh;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 10px 10px 14px;
    -webkit-overflow-scrolling: touch;
    background-attachment: fixed;
  }
  
  /* 移动端整体视觉优化 */
  .session-panel,
  .chat-panel {
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
    border: 1px solid rgba(51, 65, 85, 0.6);
  }
  
  /* AI功能卡片优化 */
  .ai-tab {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
    transition: all 0.2s ease;
  }
  
  .ai-tab.active {
    box-shadow: 0 4px 12px rgba(56, 189, 248, 0.4);
  }
  
  /* 按钮优化 */
  .btn-primary {
    box-shadow: 0 4px 12px rgba(56, 189, 248, 0.4);
    transition: all 0.2s ease;
  }
  
  .btn-primary:active {
    box-shadow: 0 2px 6px rgba(56, 189, 248, 0.3);
    transform: scale(0.98);
  }
  
  /* 输入框优化 */
  .textarea-input:focus,
  .input-line:focus,
  .select-line:focus {
    border-color: rgba(56, 189, 248, 0.8);
    box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.1);
  }
}

.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 18px;
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(56, 189, 248, 0.18), rgba(59, 130, 246, 0.18));
  border: 1px solid rgba(148, 163, 184, 0.4);
  box-shadow: 0 18px 45px rgba(15, 23, 42, 0.8);
}

.logo-area {
  display: flex;
  align-items: center;
  gap: 14px;
}

.logo-mark {
  width: 40px;
  height: 40px;
  border-radius: 14px;
  background: conic-gradient(from 180deg at 50% 50%, #38bdf8, #6366f1, #ec4899, #38bdf8);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  letter-spacing: 1px;
  color: #0b1120;
  box-shadow: 0 10px 30px rgba(56, 189, 248, 0.7);
}

.logo-text h1 {
  margin: 0;
  font-size: 20px;
}

.logo-text p {
  margin: 4px 0 0;
  font-size: 12px;
  color: #cbd5f5;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #bbf7d0;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background-color: #22c55e;
  box-shadow: 0 0 16px rgba(34, 197, 94, 0.9);
}

.ai-tabs {
  display: flex;
  margin-top: 16px;
  position: relative;
  overflow-x: auto;
  overflow-y: visible;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.ai-tabs::-webkit-scrollbar {
  display: none;
}

/* 移动端AI功能卡片横向滚动 */
@media (max-width: 768px) {
  .ai-tabs {
    margin-top: 12px;
    gap: 8px;
    padding-bottom: 4px;
  }
  
  .ai-tab {
    flex: 0 0 auto;
    min-width: 120px;
    padding: 8px 10px;
  }
  
  .ai-tab + .ai-tab {
    margin-left: 0;
  }
}

.ai-tab {
  padding: 10px 12px;
  border-radius: 14px;
  border: 1px solid rgba(148, 163, 184, 0.5);
  background: radial-gradient(circle at top left, rgba(15, 23, 42, 0.6), rgba(15, 23, 42, 0.95));
  color: #e5e7eb;
  text-align: left;
  cursor: pointer;
  transition: transform 0.2s ease-out, box-shadow 0.2s ease-out, border-color 0.2s ease-out, background 0.2s ease-out;
  flex: 1;
}

.ai-tab + .ai-tab {
  margin-left: 10px;
}

.ai-tab-title {
  display: block;
  font-size: 14px;
  font-weight: 600;
}

.ai-tab-desc {
  display: block;
  margin-top: 4px;
  font-size: 11px;
  color: #9ca3af;
}

.ai-tab:hover {
  transform: translateY(-2px);
  border-color: rgba(248, 250, 252, 0.9);
}

.ai-tab.active {
  background: linear-gradient(135deg, rgba(56, 189, 248, 0.2), rgba(59, 130, 246, 0.35));
  border-color: rgba(129, 230, 217, 0.9);
  box-shadow: 0 14px 28px rgba(37, 99, 235, 0.55);
}

.ai-tabs-indicator {
  position: absolute;
  left: 0;
  bottom: -2px;
  height: 2px;
  border-radius: 999px;
  background: linear-gradient(90deg, #38bdf8, #4f46e5);
  transition: transform 0.25s ease-out, width 0.25s ease-out;
  pointer-events: none;
}

.layout {
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr);
  gap: 16px;
  margin-top: 18px;
  flex: 1;
  min-height: 0;
}

.session-panel {
  background: radial-gradient(circle at top left, rgba(15, 23, 42, 0.9), rgba(15, 23, 42, 0.98));
  border-radius: 16px;
  padding: 14px 12px;
  border: 1px solid rgba(51, 65, 85, 0.9);
  box-shadow: 0 16px 35px rgba(15, 23, 42, 0.9);
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.session-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.session-title-wrap h2 {
  margin: 0;
  font-size: 15px;
}

.session-subtitle {
  margin: 3px 0 0;
  font-size: 11px;
  color: #9ca3af;
}

.btn-primary {
  background: linear-gradient(135deg, #38bdf8, #4f46e5);
  border: none;
  border-radius: 999px;
  color: #0b1120;
  padding: 6px 14px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 10px 25px rgba(56, 189, 248, 0.6);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  box-shadow: none;
}

.btn-secondary {
  background: transparent;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.8);
  color: #e5e7eb;
  padding: 6px 14px;
  font-size: 12px;
  cursor: pointer;
}

.session-list {
  margin-top: 4px;
  overflow-y: auto;
  overflow-x: visible;
  padding-right: 4px;
  /* 滚动条样式 - 参考 chat-body */
  scrollbar-width: thin;
  scrollbar-color: rgba(148, 163, 184, 0.6) transparent;
  position: relative;
  /* 模块/会话加载时的丝滑过渡 */
  transition: opacity 0.28s cubic-bezier(0.4, 0, 0.2, 1), transform 0.28s cubic-bezier(0.4, 0, 0.2, 1);
}

.session-list-switching {
  opacity: 0.6;
  transform: translateY(4px);
  pointer-events: none;
}

.session-list::-webkit-scrollbar {
  width: 6px;
}

.session-list::-webkit-scrollbar-track {
  background: transparent;
}

.session-list::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.35);
  border-radius: 999px;
  transition: background 0.2s ease;
}

.session-list:hover::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.85);
}

.session-item {
  padding: 8px 10px;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.15s ease-out;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.session-item:hover {
  background: rgba(30, 64, 175, 0.45);
}

.session-item:hover .session-item-menu-trigger {
  opacity: 1;
}

.session-item.active {
  background: linear-gradient(135deg, rgba(56, 189, 248, 0.15), rgba(59, 130, 246, 0.35));
}

.session-item-main {
  flex: 1;
  min-width: 0;
}

.session-item-title-wrapper {
  position: relative;
}

.session-item-title {
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.session-item-title-input {
  width: 100%;
  font-size: 13px;
  padding: 2px 4px;
  border-radius: 4px;
  border: 1px solid rgba(56, 189, 248, 0.6);
  background: rgba(15, 23, 42, 0.95);
  color: #e5e7eb;
  outline: none;
}

.session-item-title-input:focus {
  border-color: rgba(56, 189, 248, 0.9);
  box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.2);
}

.session-item-menu-trigger {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  color: #9ca3af;
  font-size: 18px;
  line-height: 1;
  opacity: 0;
  transition: all 0.2s ease;
  cursor: pointer;
  flex-shrink: 0;
}

.session-item-menu-trigger:hover {
  background: rgba(148, 163, 184, 0.2);
  color: #e5e7eb;
}

.session-item-menu {
  position: fixed;
  background: rgba(15, 23, 42, 0.98);
  border: 1px solid rgba(51, 65, 85, 0.9);
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
  z-index: 10000;
  overflow: visible;
  backdrop-filter: blur(10px);
  min-width: 120px;
}

.session-menu-item {
  padding: 10px 14px;
  font-size: 13px;
  color: #e5e7eb;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 8px;
  position: relative;
  overflow: hidden;
}

.session-menu-item::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(56, 189, 248, 0.1);
  opacity: 0;
  transition: opacity 0.2s ease;
}

.session-menu-item:hover::before {
  opacity: 1;
}

.session-menu-item:hover {
  background: rgba(30, 64, 175, 0.4);
}

.session-menu-item span {
  position: relative;
  z-index: 1;
}

.session-menu-item-delete {
  color: #f43f5e;
}

.session-menu-item-delete:hover {
  background: rgba(244, 63, 94, 0.2);
}

.session-menu-icon {
  width: 16px;
  height: 16px;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  fill: none;
  position: relative;
  z-index: 1;
  flex-shrink: 0;
}

/* 菜单淡入淡出动画 */
.menu-fade-enter-active,
.menu-fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.menu-fade-enter,
.menu-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

.menu-fade-enter-to,
.menu-fade-leave {
  opacity: 1;
  transform: translateY(0);
}

.session-item-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 2px;
}

.session-item-time {
  font-size: 11px;
  color: #9ca3af;
}

.session-item-difficulty {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 4px;
  background: rgba(244, 63, 94, 0.2);
  color: #f43f5e;
  border: 1px solid rgba(244, 63, 94, 0.4);
}

.session-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #6b7280;
}

.chat-panel {
  background: radial-gradient(circle at top left, rgba(15, 23, 42, 0.9), rgba(15, 23, 42, 0.98));
  border-radius: 16px;
  padding: 14px 14px 12px;
  border: 1px solid rgba(51, 65, 85, 0.9);
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.95);
  display: flex;
  flex-direction: column;
  min-height: 0;
  position: relative;
}

.chat-content-wrapper {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  /* 模块切换时的丝滑过渡 */
  transition: opacity 0.32s cubic-bezier(0.4, 0, 0.2, 1), transform 0.32s cubic-bezier(0.4, 0, 0.2, 1), filter 0.32s cubic-bezier(0.4, 0, 0.2, 1);
}

.chat-content-switching {
  opacity: 0.15;
  transform: translateY(8px);
  filter: blur(3px);
  pointer-events: none;
}

.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(30, 64, 175, 0.6);
  margin-bottom: 10px;
}

.chat-ai-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.ai-avatar {
  width: 40px;
  height: 40px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 600;
  color: #0b1120;
}

.ai-avatar-encyclopedia {
  background: linear-gradient(135deg, #38bdf8, #4f46e5);
}

.ai-avatar-code {
  background: linear-gradient(135deg, #22c55e, #16a34a);
}

.ai-avatar-vision {
  background: linear-gradient(135deg, #f97316, #ec4899);
}

.ai-avatar-persona {
  background: linear-gradient(135deg, #a855f7, #6366f1);
}

.ai-avatar-game {
  font-size: 24px;
  font-weight: 400;
  display: flex;
  align-items: center;
  justify-content: center;
}

.ai-avatar-game-male {
  background: linear-gradient(135deg, #3b82f6, #2563eb);
}

.ai-avatar-game-female {
  background: linear-gradient(135deg, #f43f5e, #ec4899);
}

.chat-ai-name {
  margin: 0;
  font-size: 15px;
}

.chat-ai-desc {
  margin: 3px 0 0;
  font-size: 12px;
  color: #9ca3af;
}

.chat-session-meta {
  font-size: 11px;
  color: #6b7280;
}

.persona-config {
  background: radial-gradient(circle at top left, rgba(30, 64, 175, 0.55), rgba(15, 23, 42, 0.95));
  border-radius: 16px;
  padding: 18px 22px 14px;
  margin: 16px auto 18px;
  border: 1px solid rgba(129, 140, 248, 0.8);
  width: min(980px, 72%);
  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.85);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.persona-config-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  font-size: 12px;
}

.persona-config-title-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.persona-config h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}

.persona-config-subtitle {
  font-size: 11px;
  color: #c7d2fe;
  opacity: 0.9;
}

.persona-config-body {
  display: grid;
  grid-template-columns: minmax(0, 210px) minmax(0, 1fr);
  gap: 8px 12px;
  align-items: flex-start;
}

.persona-config-tip {
  font-size: 11px;
  color: #e5e7eb;
  line-height: 1.5;
  padding-right: 6px;
}

.persona-tip-title {
  font-weight: 500;
  margin-bottom: 4px;
}

.persona-tip-list {
  padding-left: 14px;
  margin: 0;
}

.persona-tip-list li {
  margin-bottom: 2px;
}

.persona-fields {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.persona-field-label {
  font-size: 11px;
  color: #c7d2fe;
  margin-bottom: 3px;
}

.input-line {
  width: 100%;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid rgba(148, 163, 184, 0.8);
  background: rgba(15, 23, 42, 0.9);
  color: #e5e7eb;
  font-size: 12px;
  margin-bottom: 8px;
}

.textarea-block {
  width: 100%;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid rgba(148, 163, 184, 0.8);
  background: rgba(15, 23, 42, 0.9);
  color: #e5e7eb;
  font-size: 12px;
  resize: vertical;
}

.persona-actions {
  margin-top: 4px;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.chat-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 4px 2px 8px;
}

.chat-loading-mask {
  position: absolute;
  inset: 0;
  border-radius: 16px;
  background: radial-gradient(circle at top, rgba(15, 23, 42, 0.96), rgba(15, 23, 42, 0.98));
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 10;
}

.chat-loading-spinner {
  display: flex;
  gap: 6px;
  margin-bottom: 10px;
}

.spinner-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #38bdf8;
  animation: blink 1.1s infinite ease-in-out;
}

.spinner-dot:nth-child(2) {
  animation-delay: 0.18s;
}

.spinner-dot:nth-child(3) {
  animation-delay: 0.36s;
}

.chat-loading-text {
  font-size: 13px;
  color: #cbd5f5;
}

.chat-body {
  scrollbar-width: thin;
  scrollbar-color: rgba(148, 163, 184, 0.6) transparent;
}

.chat-body::-webkit-scrollbar {
  width: 6px;
}

.chat-body::-webkit-scrollbar-track {
  background: transparent;
}

.chat-body::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.35);
  border-radius: 999px;
}

.chat-body:hover::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.85);
}

.chat-empty {
  text-align: center;
  margin-top: 28px;
  font-size: 13px;
  color: #9ca3af;
}

.chat-empty ul {
  margin-top: 10px;
  padding-left: 0;
  list-style: none;
  font-size: 12px;
}

.chat-empty li {
  margin-bottom: 4px;
}

.chat-message {
  display: flex;
  margin-bottom: 10px;
}

.chat-message.from-user {
  flex-direction: row-reverse;
}

.avatar-wrap {
  flex-shrink: 0;
}

.avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
}

.user-avatar {
  background: linear-gradient(135deg, #22c55e, #14b8a6);
  color: #022c22;
}

.bubble-wrap {
  max-width: 76%;
  padding: 0 8px;
}

.bubble {
  border-radius: 14px;
  padding: 8px 10px;
  font-size: 15px;
  line-height: 1.6;
  word-break: break-word;
}

.bubble h1,
.bubble h2,
.bubble h3,
.bubble h4 {
  margin: 6px 0 4px;
  font-size: 13px;
  font-weight: 600;
}

.bubble p {
  margin: 2px 0;
}

.bubble ul,
.bubble ol {
  padding-left: 18px;
  margin: 4px 0;
}

.bubble code {
  background: rgba(15, 23, 42, 0.85);
  padding: 1px 4px;
  border-radius: 4px;
  font-size: 12px;
}

.bubble pre {
  margin: 6px 0;
  padding: 6px 8px;
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.95);
  overflow-x: auto;
  font-size: 12px;
}

.code-block {
  margin: 6px 0;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.98);
  border: 1px solid rgba(51, 65, 85, 0.9);
  overflow: hidden;
}

.code-block-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 8px;
  border-bottom: 1px solid rgba(30, 64, 175, 0.7);
  font-size: 11px;
  color: #9ca3af;
}

.code-lang {
  opacity: 0.75;
}

.code-copy-btn {
  border: none;
  border-radius: 999px;
  padding: 2px 10px;
  font-size: 11px;
  cursor: pointer;
  background: rgba(15, 23, 42, 0.9);
  color: #e5e7eb;
}

.code-copy-btn:hover:not(:disabled) {
  background: rgba(37, 99, 235, 0.85);
}

.code-copy-btn:disabled {
  opacity: 0.6;
  cursor: default;
}

.from-ai .bubble {
  background: rgba(15, 23, 42, 0.95);
  border: 1px solid rgba(56, 189, 248, 0.55);
}

.from-user .bubble {
  background: linear-gradient(135deg, #22c55e, #16a34a);
  color: #052e16;
}

.meta {
  margin-top: 3px;
  font-size: 11px;
  color: #6b7280;
}

.image-list {
  margin-top: 6px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.image-thumb {
  width: 80px;
  height: 80px;
  border-radius: 8px;
  object-fit: cover;
  border: 1px solid rgba(148, 163, 184, 0.6);
}

.typing-bubble {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #38bdf8;
  animation: blink 1.2s infinite ease-in-out;
}

.dot:nth-child(2) {
  animation-delay: 0.2s;
}

.dot:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes blink {
  0%, 80%, 100% {
    opacity: 0.1;
    transform: translateY(0);
  }
  40% {
    opacity: 1;
    transform: translateY(-2px);
  }
}

.chat-input-area {
  border-top: 1px solid rgba(30, 64, 175, 0.6);
  padding-top: 8px;
  margin-top: 6px;
  flex-shrink: 0;
}

.upload-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.upload-btn {
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px dashed rgba(148, 163, 184, 0.9);
  cursor: pointer;
}

.upload-preview {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.upload-chip {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(55, 65, 81, 0.9);
  font-size: 11px;
}

.upload-chip .remove {
  background: transparent;
  border: none;
  color: #9ca3af;
  cursor: pointer;
}

.input-row {
  display: flex;
  gap: 10px;
  align-items: flex-end;
}

.textarea-input {
  flex: 1;
  border-radius: 10px;
  border: 1px solid rgba(148, 163, 184, 0.9);
  padding: 8px 10px;
  background: rgba(15, 23, 42, 0.95);
  color: #e5e7eb;
  font-size: 13px;
  resize: none;
  min-height: 40px;
  max-height: 200px;
  line-height: 1.5;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(148, 163, 184, 0.6) transparent;
}

.textarea-input::-webkit-scrollbar {
  width: 6px;
}

.textarea-input::-webkit-scrollbar-track {
  background: transparent;
}

.textarea-input::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.35);
  border-radius: 999px;
  transition: background 0.2s ease;
}

.textarea-input:hover::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.85);
}

.send-btn {
  align-self: flex-end;
  padding: 8px 16px;
  height: 40px;
  white-space: nowrap;
  flex-shrink: 0;
  margin-bottom: 6px;
}

.game-config {
  background: rgba(15, 23, 42, 0.98);
  border: 1px solid rgba(30, 64, 175, 0.6);
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 16px;
  width: min(980px, 72%);
  margin-left: auto;
  margin-right: auto;
}

.game-config-header {
  margin-bottom: 20px;
}

.game-config-title-wrap h3 {
  font-size: 18px;
  font-weight: 600;
  color: #e5e7eb;
  margin: 0 0 6px 0;
}

.game-config-subtitle {
  font-size: 13px;
  color: #9ca3af;
}

.game-config-body {
  margin-bottom: 20px;
}

.game-fields {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.game-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.game-field-label {
  font-size: 13px;
  color: #d1d5db;
  font-weight: 500;
}

.select-line {
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid rgba(148, 163, 184, 0.9);
  background: rgba(15, 23, 42, 0.95);
  color: #e5e7eb;
  font-size: 13px;
  cursor: pointer;
}

.select-line:focus {
  outline: none;
  border-color: rgba(37, 99, 235, 0.8);
}

.game-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.game-progress-bar {
  background: rgba(15, 23, 42, 0.95);
  border: 1px solid rgba(30, 64, 175, 0.6);
  border-radius: 10px;
  padding: 12px 16px;
  margin-bottom: 12px;
}

.progress-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-size: 13px;
  color: #d1d5db;
}

.progress-value {
  font-weight: 600;
  color: #e5e7eb;
}

.progress-track {
  height: 24px;
  background: rgba(30, 41, 59, 0.9);
  border-radius: 12px;
  overflow: hidden;
  position: relative;
}

.progress-fill {
  height: 100%;
  border-radius: 12px;
  transition: width 0.3s ease;
  position: relative;
}

.progress-love {
  background: linear-gradient(90deg, #f43f5e, #ec4899);
}

.progress-anger {
  background: linear-gradient(90deg, #f59e0b, #ef4444);
}

.progress-fill::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  animation: shimmer 2s infinite;
}

@keyframes shimmer {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(100%);
  }
}

@media (max-width: 960px) {
  .layout {
    grid-template-columns: 1fr;
  }

  .session-panel {
    order: 2;
  }

  .chat-panel {
    order: 1;
  }

  .game-fields {
    grid-template-columns: 1fr;
  }
}

/* 移动端优化（手机浏览器） */
@media (max-width: 768px) {
  /* 头部优化 */
  .app-header {
    padding: 10px 12px;
    border-radius: 12px;
    flex-wrap: wrap;
    gap: 6px;
    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.6);
  }
  
  .logo-area {
    gap: 8px;
    flex: 1;
    min-width: 0;
  }
  
  .logo-mark {
    width: 32px;
    height: 32px;
    font-size: 12px;
    flex-shrink: 0;
  }
  
  .logo-text {
    min-width: 0;
    flex: 1;
  }
  
  .logo-text h1 {
    font-size: 14px;
    line-height: 1.3;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  
  .logo-text p {
    font-size: 10px;
    margin-top: 2px;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    line-height: 1.3;
  }
  
  .header-right {
    font-size: 10px;
    gap: 4px;
    width: 100%;
    justify-content: flex-start;
    margin-top: 2px;
    flex-shrink: 0;
  }
  
  .status-dot {
    width: 6px;
    height: 6px;
  }
  
  /* 布局优化 */
  .layout {
    margin-top: 10px;
    gap: 10px;
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }
  
  /* 会话面板优化 */
  .session-panel {
    order: 2;
    padding: 10px 8px;
    border-radius: 12px;
    max-height: 350px;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    flex-shrink: 0;
  }
  
  .session-header {
    margin-bottom: 8px;
    flex-wrap: wrap;
    gap: 8px;
  }
  
  .session-title-wrap h2 {
    font-size: 14px;
  }
  
  .session-subtitle {
    font-size: 10px;
    margin-top: 2px;
  }
  
  .btn-primary {
    padding: 5px 12px;
    font-size: 11px;
  }
  
  /* 聊天面板优化 */
  .chat-panel {
    order: 1;
    padding: 10px 8px 8px;
    border-radius: 12px;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  
  .chat-content-wrapper {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  
  .chat-header {
    padding: 8px 0;
    margin-bottom: 8px;
    flex-wrap: wrap;
    gap: 6px;
    flex-shrink: 0;
    border-bottom: 1px solid rgba(30, 64, 175, 0.4);
  }
  
  .chat-ai-info {
    gap: 8px;
  }
  
  .ai-avatar {
    width: 36px;
    height: 36px;
    font-size: 10px;
  }
  
  .chat-ai-name {
    font-size: 14px;
  }
  
  .chat-ai-desc {
    font-size: 11px;
    margin-top: 2px;
  }
  
  .chat-session-meta {
    font-size: 10px;
    width: 100%;
    text-align: right;
  }
  
  /* 聊天内容区域 */
  .chat-body {
    padding: 4px 2px 6px;
    flex: 1;
    min-height: 200px;
    max-height: none;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
  }
  
  .chat-message {
    margin-bottom: 8px;
  }
  
  .bubble-wrap {
    max-width: 80%;
    padding: 0 6px;
  }
  
  .bubble {
    padding: 6px 8px;
    font-size: 12px;
    border-radius: 12px;
  }
  
  .avatar {
    width: 28px;
    height: 28px;
    font-size: 11px;
  }
  
  .user-message-avatar-wrapper,
  .user-message-avatar-img,
  .user-message-avatar-default {
    width: 28px;
    height: 28px;
  }
  
  .user-message-avatar-default {
    font-size: 12px;
  }
  
  /* 输入区域优化 */
  .chat-input-area {
    padding-top: 8px;
    margin-top: 8px;
    border-top: 1px solid rgba(30, 64, 175, 0.4);
    flex-shrink: 0;
  }
  
  .input-row {
    gap: 8px;
  }
  
  .textarea-input {
    font-size: 14px;
    padding: 6px 8px;
    border-radius: 8px;
    min-height: 36px;
    max-height: 150px;
  }
  
  .send-btn {
    padding: 6px 14px;
    height: 36px;
    font-size: 12px;
    margin-bottom: 4px;
  }
  
  /* 人格配置和游戏配置优化 */
  .persona-config,
  .game-config {
    width: 100%;
    max-width: 100%;
    padding: 16px 14px;
    margin: 12px 0;
    border-radius: 12px;
    box-sizing: border-box;
    overflow: hidden;
  }
  
  .persona-config-header,
  .game-config-header {
    margin-bottom: 16px;
  }
  
  .persona-config-title-wrap h3,
  .game-config-title-wrap h3 {
    font-size: 16px;
    margin-bottom: 4px;
  }
  
  .persona-config-subtitle,
  .game-config-subtitle {
    font-size: 11px;
    line-height: 1.4;
  }
  
  .persona-config-body {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  
  .persona-config-tip {
    font-size: 10px;
    padding-right: 0;
  }
  
  .game-config-body {
    margin-bottom: 16px;
  }
  
  .game-fields {
    grid-template-columns: 1fr;
    gap: 14px;
    width: 100%;
  }
  
  .game-field {
    width: 100%;
    box-sizing: border-box;
  }
  
  .game-field-label {
    font-size: 12px;
    margin-bottom: 6px;
    color: #e5e7eb;
    font-weight: 500;
  }
  
  .select-line {
    width: 100%;
    max-width: 100%;
    padding: 10px 12px;
    font-size: 14px;
    box-sizing: border-box;
    -webkit-appearance: none;
    appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%239ca3af' d='M6 9L1 4h10z'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 12px center;
    background-size: 12px;
    padding-right: 36px;
  }
  
  .input-line {
    width: 100%;
    max-width: 100%;
    padding: 10px 12px;
    font-size: 14px;
    box-sizing: border-box;
    margin-bottom: 0;
  }
  
  .game-actions {
    display: flex;
    gap: 10px;
    justify-content: space-between;
    width: 100%;
    margin-top: 4px;
  }
  
  .game-actions .btn-secondary,
  .game-actions .btn-primary {
    flex: 1;
    padding: 10px 16px;
    font-size: 13px;
    white-space: nowrap;
  }
  
  /* 会话列表优化 */
  .session-item {
    padding: 6px 8px;
  }
  
  .session-item-title {
    font-size: 12px;
  }
  
  .session-item-time {
    font-size: 10px;
  }
  
  /* 用户信息栏优化 */
  .user-info-bar {
    padding: 8px 10px;
    margin-top: 8px;
  }
  
  .user-avatar-wrapper,
  .user-avatar-img,
  .user-avatar-default {
    width: 28px;
    height: 28px;
  }
  
  .user-avatar-default {
    font-size: 12px;
  }
  
  .user-name {
    font-size: 12px;
  }
  
  /* 设置弹窗优化 */
  .settings-modal {
    width: 95%;
    max-width: 95%;
    height: 90vh;
    max-height: 90vh;
    border-radius: 12px;
  }
  
  .settings-modal-header {
    padding: 16px 18px;
  }
  
  .settings-modal-header h2 {
    font-size: 16px;
  }
  
  .settings-sidebar {
    width: 140px;
    padding: 12px 0;
  }
  
  .settings-nav-item {
    padding: 10px 16px;
    font-size: 13px;
  }
  
  .settings-content {
    padding: 16px 18px;
  }
  
  /* 删除确认对话框优化 */
  .delete-confirm-dialog {
    min-width: 85%;
    max-width: 90%;
    padding: 24px 20px;
  }
  
  .delete-confirm-title {
    font-size: 18px;
  }
  
  .delete-confirm-message {
    font-size: 13px;
  }
  
  /* 游戏进度条优化 */
  .game-progress-bar {
    padding: 10px 12px;
    margin-bottom: 10px;
  }
  
  .progress-label {
    font-size: 12px;
  }
  
  .progress-track {
    height: 20px;
  }
  
  /* 图片预览优化 */
  .image-thumb {
    width: 60px;
    height: 60px;
  }
  
  /* 上传按钮优化 */
  .upload-btn {
    font-size: 11px;
    padding: 3px 8px;
  }
  
  /* 空状态优化 */
  .chat-empty {
    margin-top: 20px;
    font-size: 12px;
  }
  
  .chat-empty ul {
    font-size: 11px;
    margin-top: 8px;
  }
  
  .session-empty {
    font-size: 11px;
    padding: 20px 10px;
  }
  
  /* 触摸优化 - 增加点击区域 */
  .btn-primary,
  .btn-secondary,
  .ai-tab,
  .session-item,
  .user-info-bar {
    -webkit-tap-highlight-color: rgba(56, 189, 248, 0.3);
    touch-action: manipulation;
    min-height: 44px; /* iOS推荐的最小触摸目标 */
    display: flex;
    align-items: center;
    justify-content: center;
  }
  
  /* 按钮点击反馈 */
  .btn-primary:active {
    transform: scale(0.98);
  }
  
  .ai-tab:active {
    transform: scale(0.97);
  }
  
  /* 输入框优化 */
  .textarea-input,
  .input-line,
  .select-line {
    font-size: 16px; /* 防止iOS自动缩放 */
    -webkit-appearance: none;
    border-radius: 8px;
  }
  
  /* 会话列表滚动优化 */
  .session-list {
    -webkit-overflow-scrolling: touch;
    scrollbar-width: thin;
  }
  
  /* 聊天内容滚动优化 */
  .chat-body {
    -webkit-overflow-scrolling: touch;
  }
  
  /* 游戏进度条移动端优化 */
  .game-progress-bar {
    padding: 10px 12px;
    margin-bottom: 10px;
    border-radius: 8px;
  }
  
  .progress-label {
    font-size: 11px;
    margin-bottom: 6px;
  }
  
  .progress-track {
    height: 18px;
    border-radius: 9px;
  }
  
  /* 消息气泡移动端优化 */
  .bubble {
    word-wrap: break-word;
    word-break: break-word;
    hyphens: auto;
    font-size: 16px;
    line-height: 1.65;
  }
  
  /* 图片预览移动端优化 */
  .image-list {
    gap: 4px;
  }
  
  .image-thumb {
    width: 80px;
    height: 80px;
    border-radius: 6px;
  }
  
  /* 代码块移动端优化 */
  .code-block {
    margin: 4px 0;
    border-radius: 8px;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }
  
  .code-block pre {
    font-size: 11px;
    padding: 8px;
  }
  
  /* 用户菜单移动端优化 */
  .user-menu-dropdown {
    bottom: 55px;
    left: 8px;
    right: 8px;
    border-radius: 8px;
  }
  
  .user-menu-item {
    padding: 14px 16px;
    font-size: 14px;
    min-height: 48px;
  }
}

/* 个人信息栏样式 */
.session-panel {
  position: relative;
  display: flex;
  flex-direction: column;
}

.user-info-bar {
  margin-top: auto;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(30, 64, 175, 0.3);
  border: 1px solid rgba(148, 163, 184, 0.3);
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.user-info-bar:hover {
  background: rgba(30, 64, 175, 0.5);
  border-color: rgba(148, 163, 184, 0.6);
}

.user-avatar-wrapper {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
}

.user-avatar-img {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid rgba(148, 163, 184, 0.3);
}

.user-avatar-default {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, #38bdf8, #6366f1, #ec4899);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 600;
  color: #ffffff;
  border: 2px solid rgba(148, 163, 184, 0.3);
  box-shadow: 0 2px 8px rgba(56, 189, 248, 0.3);
}

/* 聊天消息中的用户头像 */
.user-message-avatar-wrapper {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
}

.user-message-avatar-img {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid rgba(148, 163, 184, 0.3);
}

.user-message-avatar-default {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, #38bdf8, #6366f1, #ec4899);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 600;
  color: #ffffff;
  border: 2px solid rgba(148, 163, 184, 0.3);
  box-shadow: 0 2px 8px rgba(56, 189, 248, 0.3);
}

.user-name {
  flex: 1;
  font-size: 13px;
  color: #e5e7eb;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-menu-arrow {
  font-size: 10px;
  color: #9ca3af;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  margin-left: auto;
}

.user-menu-arrow.open {
  transform: rotate(180deg);
  color: #38bdf8;
}

.user-menu-dropdown {
  position: absolute;
  bottom: 60px;
  left: 12px;
  right: 12px;
  background: rgba(15, 23, 42, 0.98);
  border: 1px solid rgba(51, 65, 85, 0.9);
  border-radius: 10px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
  z-index: 100;
  overflow: hidden;
  backdrop-filter: blur(10px);
}

/* 下拉菜单上拉动画 */
.menu-slide-up-enter-active {
  animation: slideUpFadeIn 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.menu-slide-up-leave-active {
  animation: slideUpFadeOut 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

/* 菜单项依次显示动画 - 从下到上 */
.menu-slide-up-enter-active .user-menu-item {
  opacity: 0;
  transform: translateY(20px);
}

.menu-slide-up-enter-active .user-menu-item.item-3 {
  animation: itemFadeInUp 0.4s cubic-bezier(0.4, 0, 0.2, 1) 0.1s forwards;
}

.menu-slide-up-enter-active .user-menu-item.item-2 {
  animation: itemFadeInUp 0.4s cubic-bezier(0.4, 0, 0.2, 1) 0.2s forwards;
}

.menu-slide-up-enter-active .user-menu-item.item-1 {
  animation: itemFadeInUp 0.4s cubic-bezier(0.4, 0, 0.2, 1) 0.3s forwards;
}

.menu-slide-up-leave-active .user-menu-item.item-1 {
  animation: itemFadeOutDown 0.3s cubic-bezier(0.4, 0, 0.2, 1) 0s forwards;
}

.menu-slide-up-leave-active .user-menu-item.item-2 {
  animation: itemFadeOutDown 0.3s cubic-bezier(0.4, 0, 0.2, 1) 0.1s forwards;
}

.menu-slide-up-leave-active .user-menu-item.item-3 {
  animation: itemFadeOutDown 0.3s cubic-bezier(0.4, 0, 0.2, 1) 0.2s forwards;
}

@keyframes slideUpFadeIn {
  from {
    opacity: 0;
    transform: translateY(20px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes slideUpFadeOut {
  from {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
  to {
    opacity: 0;
    transform: translateY(20px) scale(0.95);
  }
}

@keyframes itemFadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes itemFadeOut {
  from {
    opacity: 1;
    transform: translateY(0);
  }
  to {
    opacity: 0;
    transform: translateY(-10px);
  }
}

@keyframes itemFadeOutDown {
  from {
    opacity: 1;
    transform: translateY(0);
  }
  to {
    opacity: 0;
    transform: translateY(15px) scale(0.95);
  }
}

.user-menu-item {
  padding: 12px 16px;
  font-size: 13px;
  color: #e5e7eb;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.user-menu-item::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(56, 189, 248, 0.1);
  opacity: 0;
  transition: opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}

.user-menu-item:hover::before {
  opacity: 1;
}

.user-menu-item:hover {
  transform: translateX(4px);
  background: rgba(30, 64, 175, 0.4);
}

.user-menu-item span {
  position: relative;
  z-index: 1;
}

.user-menu-item.logout {
  color: #f43f5e;
}

.user-menu-item.logout:hover {
  background: rgba(244, 63, 94, 0.2);
}

/* 设置弹窗样式 */
.settings-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.settings-modal {
  width: 900px;
  height: 650px;
  background: radial-gradient(circle at top left, rgba(15, 23, 42, 0.98), rgba(15, 23, 42, 0.99));
  border-radius: 16px;
  border: 1px solid rgba(51, 65, 85, 0.9);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.8);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.settings-modal-header {
  padding: 20px 24px;
  border-bottom: 1px solid rgba(30, 64, 175, 0.6);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.settings-modal-header h2 {
  margin: 0;
  font-size: 18px;
  color: #e5e7eb;
}

.settings-close-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  color: #9ca3af;
  font-size: 24px;
  cursor: pointer;
  border-radius: 8px;
  transition: all 0.2s ease;
}

.settings-close-btn:hover {
  background: rgba(148, 163, 184, 0.2);
  color: #e5e7eb;
}

.settings-modal-body {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.settings-sidebar {
  width: 200px;
  border-right: 1px solid rgba(30, 64, 175, 0.6);
  padding: 16px 0;
  background: rgba(15, 23, 42, 0.95);
  position: relative;
}

.settings-nav-item {
  padding: 12px 20px;
  font-size: 14px;
  color: #9ca3af;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  border-left: 3px solid transparent;
  position: relative;
  overflow: hidden;
}

.settings-nav-item::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(30, 64, 175, 0.1);
  opacity: 0;
  transition: opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.settings-nav-item:hover::before {
  opacity: 1;
}

.settings-nav-item:hover {
  color: #e5e7eb;
  transform: translateX(2px);
}

.settings-nav-item.active {
  color: #38bdf8;
  background: rgba(30, 64, 175, 0.3);
  border-left-color: #38bdf8;
  transform: translateX(0);
}

.settings-nav-item.active::before {
  opacity: 0;
}

.settings-nav-item span {
  position: relative;
  z-index: 1;
  transition: color 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.settings-content {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
  position: relative;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.settings-content > * {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

/* 内容切换动画 */
.settings-content > * {
  animation: fadeInSlide 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

@keyframes fadeInSlide {
  from {
    opacity: 0;
    transform: translateX(10px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

/* 删除确认对话框样式 */
.delete-confirm-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10001;
}

.delete-confirm-dialog {
  background: radial-gradient(circle at top left, rgba(15, 23, 42, 0.98), rgba(15, 23, 42, 0.99));
  border: 1px solid rgba(51, 65, 85, 0.9);
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.8);
  padding: 32px;
  min-width: 400px;
  max-width: 500px;
  text-align: center;
}

.delete-confirm-icon {
  width: 64px;
  height: 64px;
  margin: 0 auto 20px;
  color: #f43f5e;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(244, 63, 94, 0.1);
  border-radius: 50%;
}

.delete-confirm-icon svg {
  width: 36px;
  height: 36px;
}

.delete-confirm-title {
  font-size: 20px;
  font-weight: 600;
  color: #e5e7eb;
  margin-bottom: 12px;
}

.delete-confirm-message {
  font-size: 14px;
  color: #9ca3af;
  line-height: 1.6;
  margin-bottom: 28px;
}

.delete-confirm-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
}

.delete-confirm-btn {
  padding: 10px 24px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
  min-width: 100px;
}

.delete-confirm-btn-cancel {
  background: rgba(148, 163, 184, 0.2);
  color: #e5e7eb;
  border: 1px solid rgba(148, 163, 184, 0.4);
}

.delete-confirm-btn-cancel:hover {
  background: rgba(148, 163, 184, 0.3);
  border-color: rgba(148, 163, 184, 0.6);
}

.delete-confirm-btn-confirm {
  background: linear-gradient(135deg, #f43f5e, #ec4899);
  color: #ffffff;
  box-shadow: 0 4px 12px rgba(244, 63, 94, 0.4);
}

.delete-confirm-btn-confirm:hover {
  background: linear-gradient(135deg, #e11d48, #db2777);
  box-shadow: 0 6px 16px rgba(244, 63, 94, 0.5);
  transform: translateY(-1px);
}

.delete-confirm-btn-confirm:active {
  transform: translateY(0);
}

/* 对话框淡入淡出动画 */
.dialog-fade-enter-active,
.dialog-fade-leave-active {
  transition: opacity 0.3s ease;
}

.dialog-fade-enter-active .delete-confirm-dialog,
.dialog-fade-leave-active .delete-confirm-dialog {
  transition: transform 0.3s ease, opacity 0.3s ease;
}

.dialog-fade-enter,
.dialog-fade-leave-to {
  opacity: 0;
}

.dialog-fade-enter .delete-confirm-dialog,
.dialog-fade-leave-to .delete-confirm-dialog {
  transform: scale(0.9) translateY(-10px);
  opacity: 0;
}

.dialog-fade-enter-to .delete-confirm-dialog,
.dialog-fade-leave .delete-confirm-dialog {
  transform: scale(1) translateY(0);
  opacity: 1;
}
</style>

