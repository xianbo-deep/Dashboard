<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Eye, EyeOff, ArrowRight, LoaderCircle } from '@lucide/vue'
import { login } from '@/api/monitor'
import { saveSession } from '@/api/session'
import { site } from '@/utils'
const router = useRouter(),
  route = useRoute()
const username = ref(''),
  password = ref(''),
  remember = ref(false),
  visible = ref(false),
  busy = ref(false)
const error = ref('')
watch(
  () => route.query.expired,
  (expired) => {
    error.value = expired ? '登录已过期，请重新登录。' : ''
  },
  { immediate: true },
)
async function submit() {
  if (busy.value || !username.value.trim() || !password.value) return
  busy.value = true
  error.value = ''
  try {
    const account = username.value.trim()
    const value = await login(account, password.value)
    saveSession(value, account, remember.value)
    const next = route.query.next
    await router.replace(typeof next === 'string' && /^\/(?!\/)/.test(next) ? next : '/')
  } catch (e) {
    error.value =
      e.response?.status === 401 ? '账号或密码不正确，请重新输入。' : '登录失败，请检查网络或稍后重试。'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <main class="login dark">
    <div class="art" aria-hidden="true"></div>
    <header class="brand">
      <img src="/orbit.svg" alt="" />
      Orbit
    </header>
    <section>
      <form @submit.prevent="submit">
        <h1>欢迎回来</h1>
        <p>
          登录
          <b>{{ site.host }}</b>
          的站点分析后台
        </p>
        <label for="user">账号</label>
        <div class="field">
          <input
            id="user"
            v-model="username"
            autocomplete="username"
            placeholder="请输入账号"
            required
          />
        </div>
        <label for="password">密码</label>
        <div class="field">
          <input
            id="password"
            v-model="password"
            :type="visible ? 'text' : 'password'"
            autocomplete="current-password"
            placeholder="请输入密码"
            required
          />
          <button
            type="button"
            class="icon"
            @click="visible = !visible"
            :aria-label="visible ? '隐藏密码' : '显示密码'"
          >
            <component :is="visible ? EyeOff : Eye" />
          </button>
        </div>
        <label class="remember">
          <input type="checkbox" v-model="remember" />
          保持登录
        </label>
        <div role="alert" v-if="error" class="red">{{ error }}</div>
        <button class="primary" :disabled="busy || !username.trim() || !password">
          <LoaderCircle v-if="busy" class="spin" />
          {{ busy ? '正在登录' : '登录控制台' }}
          <ArrowRight v-if="!busy" />
        </button>
      </form>
    </section>
    <footer>© {{ new Date().getFullYear() }} Orbit Analytics</footer>
  </main>
</template>
<style scoped>
.login {
  min-height: 100svh;
  background: #0a0b0d;
  color: #f6f6f7;
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: clamp(24px, 4vw, 56px) clamp(40px, 8vw, 190px) 38px;
}
.art {
  position: absolute;
  z-index: -1;
  inset: 0 -9% 0 31%;
  background:
    linear-gradient(90deg, #0a0b0d, transparent 27%),
    url(../assets/horizon.webp) center/cover no-repeat;
  pointer-events: none;
}
.brand {
  font-size: 29px;
}
.brand img {
  width: 38px;
}
section {
  flex: 1;
  display: flex;
  align-items: center;
  padding: 64px 0;
}
form {
  width: min(34vw, 376px);
}
h1 {
  font-size: clamp(30px, 2.7vw, 43px);
  letter-spacing: -1.4px;
  font-weight: 600;
  line-height: 1.3;
}
p {
  color: #9a9b9f;
  margin: 12px 0 38px;
  font-size: 15px;
}
p b {
  font-weight: 550;
  color: #d2d3d5;
}
label {
  display: block;
  margin: 22px 0 9px;
  color: #e1e1e2;
  font-size: 14px;
  font-weight: 500;
}
.field {
  display: flex;
  align-items: center;
  height: 48px;
  padding: 0 8px 0 15px;
  background: #17181bec;
  border: 1px solid #343538;
  border-radius: 9px;
}
.field:focus-within {
  border-color: #ff7c40;
  box-shadow: 0 0 0 3px #ff7c4017;
}
.field input {
  flex: 1;
  border: 0;
  background: transparent;
  outline: none;
  box-shadow: none;
  padding: 0;
  height: 100%;
  font-size: 15px;
  color: #fff;
}
input::placeholder {
  color: #797a80;
}
.remember {
  display: flex;
  gap: 9px;
  align-items: center;
  cursor: pointer;
  font-size: 13px;
  color: #b7b9bf;
  margin: 18px 0 28px;
  width: fit-content;
}
.remember input {
  accent-color: #ff7639;
  width: 15px;
  height: 15px;
  margin: 0;
}
.primary {
  width: 100%;
  height: 48px;
  font-size: 15px;
  position: relative;
  border-radius: 9px;
  color: #180d06;
  background: linear-gradient(#ff8849, #ff7135);
  box-shadow: 0 1px 0 #ffad7e inset;
  font-weight: 650;
}
.primary:disabled {
  opacity: 1;
  cursor: default;
}
.primary:hover:not(:disabled) {
  filter: brightness(1.12);
}
.primary svg:last-child {
  position: absolute;
  right: 17px;
}
[role='alert'] {
  margin-bottom: 16px;
}
footer {
  font-size: 12px;
  color: #888b90;
}
@media (max-width: 900px) {
  .login {
    padding-inline: 6vw;
  }
  .art {
    left: 33%;
    right: -27%;
  }
  form {
    width: 39vw;
  }
}
@media (max-width: 680px) {
  .login {
    padding: 22px 26px 24px;
  }
  .art {
    inset: 0 0 auto;
    height: clamp(215px, 36svh, 340px);
    background:
      linear-gradient(180deg, #0a0b0d77, transparent 25%, transparent 57%, #0a0b0d 100%),
      url(../assets/horizon-mobile.webp) center 48% / cover;
  }
  section {
    align-items: start;
    justify-content: center;
    padding: clamp(140px, 23svh, 226px) 0 40px;
  }
  form {
    width: min(100%, 410px);
  }
  .brand {
    font-size: 23px;
  }
  .brand img {
    width: 30px;
  }
  h1 {
    font-size: 29px;
  }
  p {
    margin: 9px 0 24px;
    font-size: 14px;
  }
  footer {
    text-align: center;
  }
  label {
    margin-top: 16px;
  }
  .field input {
    font-size: 16px;
  }
}
</style>
