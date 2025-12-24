<template>
  <div id="app">
    <transition :name="transitionName" mode="out-in">
      <router-view :key="$route.path"></router-view>
    </transition>
  </div>
</template>

<script>
export default {
  name: 'App',
  data() {
    return {
      transitionName: 'fade'
    }
  },
  watch: {
    $route(to, from) {
      // 从登录页跳转到首页时使用特殊的过渡效果
      if (from.path === '/login' && to.path === '/') {
        this.transitionName = 'blur-fade'
      } else {
        this.transitionName = 'fade'
      }
    }
  }
}
</script>

<style scoped>
#app {
  min-height: 100vh;
  height: 100vh;
  width: 100vw;
  overflow: hidden;
}

/* 移动端允许滚动 */
@media (max-width: 768px) {
  #app {
    height: auto;
    min-height: 100vh;
    overflow-y: auto;
    overflow-x: hidden;
    -webkit-overflow-scrolling: touch;
  }
}

/* 通用页面淡入淡出 + 轻微位移：让页面切换更“顺滑”一点 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease-out, transform 0.25s ease-out;
}

.fade-enter {
  opacity: 0;
  transform: translateY(8px) scale(0.98);
}

.fade-enter-to {
  opacity: 1;
  transform: translateY(0) scale(1);
}

.fade-leave {
  opacity: 1;
  transform: translateY(0) scale(1);
}

.fade-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.98);
}

/* 模糊淡入淡出过渡（登录到首页），时间稍微缩短一点避免拖沓 */
.blur-fade-enter-active {
  transition: all 0.6s cubic-bezier(0.4, 0, 0.2, 1);
}

.blur-fade-leave-active {
  transition: all 0.45s cubic-bezier(0.4, 0, 0.2, 1);
}

.blur-fade-enter {
  opacity: 0;
  filter: blur(18px);
  transform: scale(1.03);
}

.blur-fade-enter-to {
  opacity: 1;
  filter: blur(0);
  transform: scale(1);
}

.blur-fade-leave {
  opacity: 1;
  filter: blur(0);
  transform: scale(1);
}

.blur-fade-leave-to {
  opacity: 0;
  filter: blur(12px);
  transform: scale(0.99);
}
</style>
