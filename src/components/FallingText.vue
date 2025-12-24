<template>
  <div
    ref="containerRef"
    class="falling-text-container"
    :class="{ 'cursor-pointer': trigger === 'click', ...$attrs.class }"
    v-bind="$attrs"
    @click="trigger === 'click' ? handleTrigger() : undefined"
    @mouseenter="trigger === 'hover' ? handleTrigger() : undefined"
  >
    <div
      ref="textRef"
      class="falling-text-inline"
      :style="{
        fontSize: fontSize,
        lineHeight: 1.4
      }"
    />
    <div class="falling-text-canvas" ref="canvasContainerRef" />
  </div>
</template>

<script>
import Matter from 'matter-js'

export default {
  name: 'FallingText',
  inheritAttrs: false,
  props: {
    text: {
      type: [String, Array],
      default: ''
    },
    highlightWords: {
      type: Array,
      default: () => []
    },
    trigger: {
      type: String,
      default: 'auto',
      validator: (value) => ['auto', 'scroll', 'click', 'hover'].includes(value)
    },
    backgroundColor: {
      type: String,
      default: 'transparent'
    },
    wireframes: {
      type: Boolean,
      default: false
    },
    gravity: {
      type: Number,
      default: 1
    },
    mouseConstraintStiffness: {
      type: Number,
      default: 0.2
    },
    fontSize: {
      type: String,
      default: '1rem'
    }
  },
  data() {
    return {
      effectStarted: false,
      engine: null,
      render: null,
      runner: null,
      mouseConstraint: null,
      wordBodies: [],
      intersectionObserver: null,
      animationFrameId: null,
      isFollowingMouse: false
    }
  },
  watch: {
    text: {
      handler(newVal, oldVal) {
        // 只有在文本真正改变时才重新创建 HTML
        // 避免在组件重新渲染时重复执行
        if (JSON.stringify(newVal) !== JSON.stringify(oldVal)) {
          // 如果已经启动，需要重新启动物理引擎
          const wasStarted = this.effectStarted
          if (wasStarted) {
            this.cleanup()
            this.effectStarted = false
          }
          this.createTextHTML()
          if (wasStarted) {
            this.$nextTick(() => {
              this.effectStarted = true
            })
          }
        }
      },
      immediate: true
    },
    highlightWords: {
      handler() {
        this.createTextHTML()
      },
      deep: true,
      immediate: true
    },
    trigger: {
      handler(newVal, oldVal) {
        // 只有在 trigger 真正改变时才重置
        if (newVal !== oldVal && oldVal !== undefined) {
          this.effectStarted = false
          this.cleanup()
          this.setupTrigger()
        } else if (oldVal === undefined) {
          // 首次初始化时才设置
          this.setupTrigger()
        }
      },
      immediate: true
    },
    effectStarted(started) {
      if (started) {
        this.startPhysics()
      }
    },
    gravity() {
      // 重力改变时，只更新重力值，不重新创建物理引擎
      if (this.effectStarted && this.engine) {
        this.engine.world.gravity.y = this.gravity
      }
    },
    wireframes() {
      if (this.effectStarted) {
        this.cleanup()
        this.startPhysics()
      }
    },
    backgroundColor() {
      if (this.effectStarted) {
        this.cleanup()
        this.startPhysics()
      }
    },
    mouseConstraintStiffness() {
      // 鼠标约束刚度改变时，不需要重新创建物理引擎
      // 只需要在下次创建约束时使用新值
      // 如果已经启动，更新现有的约束
      if (this.effectStarted && this.mouseConstraint && this.mouseConstraint.constraint) {
        this.mouseConstraint.constraint.stiffness = this.mouseConstraintStiffness
      }
    }
  },
  mounted() {
    this.createTextHTML()
    // 只有在还没有启动时才设置触发器
    // trigger 的 watch 已经会在初始化时调用 setupTrigger，这里不需要重复调用
    // 但如果 watch 没有触发，这里作为备用
    if (!this.effectStarted && this.trigger === 'auto') {
      this.setupTrigger()
    }
  },
  beforeDestroy() {
    this.cleanup()
  },
  methods: {
    createTextHTML() {
      if (!this.$refs.textRef) return
      
      // 支持数组格式（多行文字）或字符串格式
      let lines = []
      if (Array.isArray(this.text)) {
        lines = this.text
      } else {
        // 如果是字符串，按 \n 分割
        lines = this.text.split('\n').filter(line => line.trim())
      }
      
      // 对于中文，按字符分割；对于英文，按单词分割
      const isChinese = /[\u4e00-\u9fa5]/.test(lines.join(''))
      
      const newHTML = lines.map((line, lineIndex) => {
        if (!line.trim()) return ''
        const items = isChinese ? line.split('') : line.split(' ')
        // 为不同行添加不同的 class，第一行是 title-line，第二行是 subtitle-line
        const lineClass = lineIndex === 0 ? 'falling-text-title-line' : 'falling-text-subtitle-line'
        // 根据行号设置样式
        const lineStyle = lineIndex === 0 
          ? 'color: #e5e7eb; font-size: 26px; font-weight: 700;'
          : 'color: #9ca3af; font-size: 14px; font-weight: normal;'
        const lineHTML = items
          .map((item, index) => {
            const isHighlighted = this.highlightWords.some(hw => item.includes(hw))
            return `<span class="falling-text-word ${lineClass} ${isHighlighted ? 'falling-text-highlight' : ''}" style="${lineStyle}">${item}${isChinese ? '' : ' '}</span>`
          })
          .join('')
        // 在两行之间添加间距，保持与原始状态一致
        // 原始状态：.system-title 有 margin-bottom: 6px，.card-sub 有 margin-top: 8px
        // 总间距应该是 6px + 8px = 14px，但实际显示时可能因为 line-height 等因素略有不同
        // 使用 14px 来确保间距一致
        if (lineIndex < lines.length - 1) {
          return lineHTML + '<br style="display: block; height: 14px; line-height: 14px; margin: 0; padding: 0; content: "";">'
        }
        return lineHTML
      }).join('')
      this.$refs.textRef.innerHTML = newHTML
    },
    setupTrigger() {
      if (this.trigger === 'auto') {
        // 如果已经启动过，不再重复启动
        if (this.effectStarted) {
          return
        }
        // 延迟启动，让 DOM 先渲染
        this.$nextTick(() => {
          setTimeout(() => {
            // 确保组件是可见的（v-show 显示时）
            if (this.$el && this.$el.offsetParent !== null) {
              if (this.$refs.textRef && this.$refs.textRef.querySelectorAll('.falling-text-word').length > 0) {
                // 只有在还没有启动时才启动
                if (!this.effectStarted) {
                  this.effectStarted = true
                }
              } else {
                // 如果文字元素还没有创建，再等待一下
                setTimeout(() => {
                  if (this.$refs.textRef && this.$refs.textRef.querySelectorAll('.falling-text-word').length > 0) {
                    if (!this.effectStarted) {
                      this.effectStarted = true
                    }
                  }
                }, 200)
              }
            }
          }, 100)
        })
        return
      }
      if (this.trigger === 'scroll' && this.$refs.containerRef) {
        this.intersectionObserver = new IntersectionObserver(
          ([entry]) => {
            if (entry.isIntersecting) {
              this.effectStarted = true
              this.intersectionObserver?.disconnect()
            }
          },
          { threshold: 0.1 }
        )
        this.intersectionObserver.observe(this.$refs.containerRef)
      }
    },
    handleTrigger() {
      // 如果已经启动，先清理再重新启动
      if (this.effectStarted) {
        this.cleanup()
        this.effectStarted = false
        this.$nextTick(() => {
          this.effectStarted = true
        })
      } else {
        this.effectStarted = true
      }
    },
    async startPhysics() {
      if (!this.$refs.containerRef || !this.$refs.canvasContainerRef || !this.$refs.textRef) {
        console.warn('FallingText: Missing refs')
        return
      }
      
      // 确保文字已经渲染
      await this.$nextTick()
      await new Promise(resolve => setTimeout(resolve, 100))
      
      const { Engine, Render, World, Bodies, Runner, Mouse, MouseConstraint } = Matter
      const containerRect = this.$refs.containerRef.getBoundingClientRect()
      const width = Math.max(containerRect.width || 200, 200)
      let height = Math.max(containerRect.height || 100, 100)
      
      // 在设置绝对定位之前，保存容器的原始高度
      // 确保容器高度不会因为文字变为绝对定位而缩小
      const originalHeight = height
      
      if (width <= 0 || height <= 0) {
        console.warn('FallingText: Invalid container size', width, height)
        return
      }
      
      // 设置容器的固定高度，保持原始高度不变
      if (this.$refs.containerRef) {
        this.$refs.containerRef.style.height = `${originalHeight}px`
        this.$refs.containerRef.style.minHeight = `${originalHeight}px`
      }
      
      console.log('FallingText: Starting physics', { width, height: originalHeight, text: this.text })
      
      this.engine = Engine.create()
      this.engine.world.gravity.y = this.gravity
      
      this.render = Render.create({
        element: this.$refs.canvasContainerRef,
        engine: this.engine,
        options: {
          width,
          height,
          background: this.backgroundColor,
          wireframes: this.wireframes
        }
      })
      
      const boundaryOptions = {
        isStatic: true,
        render: { fillStyle: 'transparent' }
      }
      
      const floor = Bodies.rectangle(width / 2, height + 25, width, 50, boundaryOptions)
      const leftWall = Bodies.rectangle(-25, height / 2, 50, height, boundaryOptions)
      const rightWall = Bodies.rectangle(width + 25, height / 2, 50, height, boundaryOptions)
      const ceiling = Bodies.rectangle(width / 2, -25, width, 50, boundaryOptions)
      
      // 等待 DOM 完全渲染，确保文字样式和宽度正确
      await this.$nextTick()
      // 增加等待时间，确保字体和样式完全应用
      await new Promise(resolve => setTimeout(resolve, 100))
      
      // 强制重新计算样式，确保文字宽度正确
      if (this.$refs.textRef) {
        const spans = this.$refs.textRef.querySelectorAll('.falling-text-word')
        spans.forEach(span => {
          // 强制浏览器重新计算样式
          span.offsetHeight
        })
      }
      
      // 过滤掉 <br> 标签，只获取文字元素
      const wordSpans = Array.from(this.$refs.textRef.querySelectorAll('.falling-text-word')).filter(span => {
        // 排除空内容或只包含空白字符的元素
        return span.textContent && span.textContent.trim().length > 0
      })
      if (wordSpans.length === 0) {
        console.warn('FallingText: No word spans found', this.$refs.textRef.innerHTML)
        return
      }
      
      console.log('FallingText: Found', wordSpans.length, 'word spans')
      
      // 先获取所有元素的原始位置和样式（在设置 absolute 之前）
      // 重要：必须在设置 position: absolute 之前获取位置，这样才能保证文字在原地掉落
      // 同时需要确保两行文字之间的间距与原始状态一致
      const firstLineElements = []
      const secondLineElements = []
      wordSpans.forEach(elem => {
        if (elem.classList.contains('falling-text-title-line')) {
          firstLineElements.push(elem)
        } else if (elem.classList.contains('falling-text-subtitle-line')) {
          secondLineElements.push(elem)
        }
      })
      
      // 计算第一行的底部位置和第二行的顶部位置，确保间距正确
      // 原始状态：.system-title 有 margin-bottom: 6px，.card-sub 有 margin-top: 8px
      // 总间距应该是 6px + 8px = 14px
      if (firstLineElements.length > 0 && secondLineElements.length > 0) {
        const firstLineLast = firstLineElements[firstLineElements.length - 1]
        const secondLineFirst = secondLineElements[0]
        const firstRect = firstLineLast.getBoundingClientRect()
        const secondRect = secondLineFirst.getBoundingClientRect()
        const actualSpacing = secondRect.top - firstRect.bottom
        const expectedSpacing = 14 // 6px + 8px
        // 如果间距不对，需要调整第二行元素的位置
        if (Math.abs(actualSpacing - expectedSpacing) > 1) {
          const adjustY = expectedSpacing - actualSpacing
          secondLineElements.forEach(elem => {
            elem.setAttribute('data-adjust-y', adjustY.toString())
          })
        }
      }
      
      const originalPositions = Array.from(wordSpans).map(elem => {
        // 获取元素相对于容器的位置（在设置 absolute 之前）
        // 确保在获取位置之前，文字已经完全渲染并且宽度正确
        const rect = elem.getBoundingClientRect()
        const containerRect = this.$refs.containerRef.getBoundingClientRect()
        
        // 检查是否需要调整 Y 位置以保持间距
        let adjustY = 0
        const adjustYAttr = elem.getAttribute('data-adjust-y')
        if (adjustYAttr) {
          adjustY = parseFloat(adjustYAttr)
        }
        
        // 确保宽度正确，避免文字缩短
        // 如果宽度异常小，使用文本内容的实际宽度
        let width = Math.max(rect.width, 10)
        if (width < 15 && elem.textContent) {
          // 创建一个临时元素来测量文本的实际宽度
          const temp = document.createElement('span')
          temp.style.visibility = 'hidden'
          temp.style.position = 'absolute'
          temp.style.fontSize = window.getComputedStyle(elem).fontSize
          temp.style.fontWeight = window.getComputedStyle(elem).fontWeight
          temp.style.fontFamily = window.getComputedStyle(elem).fontFamily
          temp.textContent = elem.textContent
          document.body.appendChild(temp)
          const textWidth = temp.getBoundingClientRect().width
          document.body.removeChild(temp)
          width = Math.max(textWidth, 10)
        }
        
        // 计算相对于容器的位置（中心点）
        const x = rect.left - containerRect.left + width / 2
        const y = rect.top - containerRect.top + rect.height / 2 + adjustY
        
        // 获取原始样式（在设置 absolute 之前）
        const computedStyle = window.getComputedStyle(elem)
        // 根据 class 判断应该使用的样式
        const isTitleLine = elem.classList.contains('falling-text-title-line')
        const isSubtitleLine = elem.classList.contains('falling-text-subtitle-line')
        
        // 根据 class 设置正确的样式
        let color, fontSize, fontWeight
        if (isTitleLine) {
          color = '#e5e7eb'
          fontSize = '26px'
          fontWeight = '700'
        } else if (isSubtitleLine) {
          color = '#9ca3af'
          fontSize = '14px'
          fontWeight = 'normal'
        } else {
          // 如果没有 class，使用 computedStyle
          color = computedStyle.color || '#e5e7eb'
          fontSize = computedStyle.fontSize || '1rem'
          fontWeight = computedStyle.fontWeight || 'normal'
        }
        
        return {
          elem,
          x: x,
          y: y,
          width: width,
          height: Math.max(rect.height, 10),
          color: color,
          fontSize: fontSize,
          fontWeight: fontWeight
        }
      })
      
      // 检查是否是 subtitle（通过检查 $attrs.class 或组件自身的 class）
      const hasSubtitleClass = (this.$attrs && this.$attrs.class && 
        (this.$attrs.class.includes('falling-text-subtitle') || 
         (typeof this.$attrs.class === 'string' && this.$attrs.class.includes('falling-text-subtitle')))) ||
        (this.$el && this.$el.classList && this.$el.classList.contains('falling-text-subtitle'))
      const wordZIndex = hasSubtitleClass ? '5' : '1'
      
      // 创建物理体和设置样式
      this.wordBodies = originalPositions.map(({ elem, x, y, width, height, color, fontSize, fontWeight }) => {
        // 先设置样式，确保颜色和大小正确（在设置绝对定位之前）
        elem.style.color = color
        elem.style.fontSize = fontSize
        elem.style.fontWeight = fontWeight
        
        // 然后设置绝对定位，保持原始位置
        elem.style.position = 'absolute'
        elem.style.left = `${x}px`
        elem.style.top = `${y}px`
        elem.style.transform = 'translate(-50%, -50%)'
        elem.style.zIndex = wordZIndex
        elem.style.userSelect = 'none'
        elem.style.webkitUserSelect = 'none'
        elem.style.mozUserSelect = 'none'
        elem.style.msUserSelect = 'none'
        // 默认不响应点击，只有拖动时才响应
        elem.style.pointerEvents = 'none'
        
        // 创建物理体
        const body = Bodies.rectangle(x, y, width, height, {
          render: { fillStyle: 'transparent' },
          restitution: 0.8,
          frictionAir: 0.01,
          friction: 0.2
        })
        
        // 给一个小的初始速度
        Matter.Body.setVelocity(body, {
          x: (Math.random() - 0.5) * 2,
          y: 0
        })
        
        Matter.Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.03)
        
        return { elem, body }
      })
      
      const mouse = Mouse.create(this.$refs.containerRef)
      
      // 点击切换跟随/脱离模式
      const container = this.$refs.containerRef
      
      const handleClick = (e) => {
        e.stopPropagation()
        
        if (this.isFollowingMouse) {
          // 当前在跟随模式，点击后脱离
          if (this.mouseConstraint) {
            World.remove(this.engine.world, this.mouseConstraint)
            this.mouseConstraint = null
          }
          // 禁用文字元素的 pointer-events
          this.wordBodies.forEach(({ elem }) => {
            if (elem) {
              elem.style.pointerEvents = 'none'
            }
          })
          this.isFollowingMouse = false
        } else {
          // 当前不在跟随模式，点击后跟随
          if (!this.mouseConstraint) {
            this.mouseConstraint = MouseConstraint.create(this.engine, {
              mouse,
              constraint: {
                stiffness: this.mouseConstraintStiffness,
                render: { visible: false }
              }
            })
            World.add(this.engine.world, this.mouseConstraint)
          }
          // 启用文字元素的 pointer-events
          this.wordBodies.forEach(({ elem }) => {
            if (elem) {
              elem.style.pointerEvents = 'auto'
            }
          })
          this.isFollowingMouse = true
        }
      }
      
      container.addEventListener('click', handleClick)
      
      // 保存事件处理器以便清理
      this._mouseHandlers = {
        click: handleClick
      }
      
      this.render.mouse = mouse
      
      World.add(this.engine.world, [
        floor,
        leftWall,
        rightWall,
        ceiling,
        ...this.wordBodies.map(wb => wb.body)
      ])
      
      // 注意：mouseConstraint 只在拖动时动态添加
      
      this.runner = Runner.create()
      Runner.run(this.runner, this.engine)
      Render.run(this.render)
      
      const updateLoop = () => {
        if (!this.engine || !this.effectStarted) {
          return
        }
        this.wordBodies.forEach(({ body, elem }) => {
          if (body && elem) {
            const { x, y } = body.position
            elem.style.left = `${x}px`
            elem.style.top = `${y}px`
            elem.style.transform = `translate(-50%, -50%) rotate(${body.angle}rad)`
          }
        })
        if (this.engine) {
          Matter.Engine.update(this.engine)
        }
        this.animationFrameId = requestAnimationFrame(updateLoop)
      }
      
      updateLoop()
      console.log('FallingText: Physics started with', this.wordBodies.length, 'bodies')
    },
    cleanup() {
      if (this.animationFrameId) {
        cancelAnimationFrame(this.animationFrameId)
        this.animationFrameId = null
      }
      
      if (this.render) {
        Matter.Render.stop(this.render)
        if (this.render.canvas && this.$refs.canvasContainerRef) {
          this.$refs.canvasContainerRef.removeChild(this.render.canvas)
        }
        this.render = null
      }
      
      if (this.runner && this.engine) {
        Matter.Runner.stop(this.runner)
        this.runner = null
      }
      
      if (this.engine) {
        Matter.World.clear(this.engine.world, false)
        Matter.Engine.clear(this.engine)
        this.engine = null
      }
      
      if (this.intersectionObserver) {
        this.intersectionObserver.disconnect()
        this.intersectionObserver = null
      }
      
      // 清理鼠标事件监听器
      if (this._mouseHandlers && this.$refs.containerRef) {
        const container = this.$refs.containerRef
        container.removeEventListener('click', this._mouseHandlers.click)
        this._mouseHandlers = null
      }
      
      // 注意：不要重置容器的高度，保持固定高度
      // 这样文字掉落时容器高度不会变化
      
      this.mouseConstraint = null
      this.wordBodies = []
      this.isFollowingMouse = false
    }
  }
}
</script>

<style scoped>
.falling-text-container {
  position: relative;
  z-index: 1;
  width: 100%;
  min-height: 1.4em;
  text-align: center;
  padding: 0;
  overflow: visible;
  display: inline-block;
  user-select: none;
  -webkit-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
}

.falling-text-inline {
  display: inline-block;
  line-height: 1.4;
}

.falling-text-inline br {
  display: block;
  height: 8px;
  line-height: 8px;
  margin: 0;
  padding: 0;
  content: '';
}

.falling-text-word {
  display: inline-block;
  margin: 0 2px;
  user-select: none;
  -webkit-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
  pointer-events: auto;
}

.falling-text-title-line {
  font-size: 26px;
  font-weight: 700;
  color: #e5e7eb;
}

.falling-text-subtitle-line {
  font-size: 14px;
  font-weight: normal;
  color: #9ca3af;
}

.falling-text-highlight {
  color: #10b981;
  font-weight: 700;
}

.falling-text-canvas {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 0;
}
</style>

