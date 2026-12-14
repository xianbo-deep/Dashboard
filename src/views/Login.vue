<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  UserRound,
  LockKeyhole,
  ArrowUpRight,
} from '@lucide/vue'
import { login } from '@/api/monitor'
import { saveSession } from '@/api/session'
import { site } from '@/utils'
import { ui } from '@/composables/resource'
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
      e.response?.status === 401
        ? '账号或密码不正确，请重新输入。'
        : '登录失败，请检查网络或稍后重试。'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <main class="login" :class="{ dark: ui.dark }">
    <section class="poster">
      <header class="brand"><img src="/orbit.svg" alt="" />Orbit</header>
      <div class="art" aria-hidden="true">
        <svg viewBox="-450 -450 900 900" fill="none">
          <g transform="rotate(-36)" stroke="currentColor">
            <ellipse rx="553" ry="326" />
            <ellipse rx="599" ry="354" stroke-dasharray="2 8" stroke-width="2" />
            <ellipse rx="639" ry="382" stroke-opacity=".6" />
            <circle cx="-450" cy="-189.5" r="6" fill="white" />
            <circle cx="407" cy="220.7" r="5" fill="white" />
          </g>
          <ellipse transform="rotate(35)" rx="600" ry="244" stroke="white" stroke-width="1.5" />
        </svg>
        <picture>
          <source media="(max-width: 800px)" srcset="../assets/orbit-glass-mobile.webp" />
          <img src="../assets/orbit-glass.webp" alt="" fetchpriority="high" />
        </picture>
        <svg viewBox="-450 -450 900 900" fill="none">
          <path
            transform="rotate(35)"
            d="M-600 0A600 244 0 0 0 600 0"
            stroke="white"
            stroke-width="1.5"
          />
          <circle transform="rotate(35)" cx="78" cy="242" r="6" fill="white" />
        </svg>
      </div>
      <svg
        class="waves"
        viewBox="0 0 640 200"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <path
          v-for="n in 36"
          :key="n"
          stroke="currentColor"
          stroke-width=".8"
          :d="`M-10 ${20 + n * 3} C200 ${-60 + n * 4}, 376 ${300 - n * 5}, 670 ${50 + n * 2}`"
        />
      </svg>
    </section>
    <section class="access">
      <a class="link" :href="site.href" target="_blank" rel="noopener">
        <span class="truncate">{{ site.host }}</span
        ><ArrowUpRight />
      </a>
      <form @submit.prevent="submit">
        <h1>欢迎回来</h1>
        <p>登录 Orbit，查看你的站点数据</p>
        <label for="user">账号</label>
        <div class="field">
          <UserRound />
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
          <LockKeyhole />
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
      <footer>© {{ new Date().getFullYear() }} Orbit Analytics</footer>
    </section>
  </main>
</template>

<style scoped>
.login {
  min-height: 100svh;
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(465px, 1fr);
  padding: clamp(15px, 1.5vw, 32px);
  background: var(--card);
  color: var(--text);
  position: relative;
}
.poster {
  isolation: isolate;
  position: relative;
  display: grid;
  place-items: center;
  border-radius: 26px;
  background:
    radial-gradient(ellipse at 12% 10%, #fff9, transparent 53%),
    radial-gradient(ellipse at 82% 62%, #79bfff85, transparent 57%),
    linear-gradient(150deg, #dcecff, #eaf2ff 42%, #b3d0ff 81%, #88adff);
  overflow: hidden;
}
.dark .poster {
  background:
    radial-gradient(ellipse at 66% 70%, #2b5bd3, transparent 70%), linear-gradient(#172c5c, #0a1432);
}
.poster::before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(#5682ef48 1px, transparent 1.3px) 50% 50% / 19px 19px;
  mask-image: linear-gradient(160deg, transparent 6%, black 50%, transparent 100%);
}
.brand {
  position: absolute;
  z-index: 2;
  top: clamp(24px, 3vw, 54px);
  left: clamp(24px, 3vw, 54px);
  font-size: 30px;
}
.brand img {
  width: 41px;
}
.art {
  width: min(83%, 71vh, 930px);
  aspect-ratio: 1;
  position: relative;
  color: #5088ec5e;
}
.art > * {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.art img {
  width: 100%;
  display: block;
  filter: drop-shadow(-6px 28px 22px #1643c930);
}
@media (prefers-reduced-motion: no-preference) {
  .art picture {
    animation: float 7s ease-in-out infinite alternate;
  }
  @keyframes float {
    to {
      transform: translateY(-1.8%) rotate(2deg);
    }
  }
}
.dark .art {
  color: #93cdff4f;
}
.waves {
  width: 100%;
  height: 26%;
  color: #ffffff70;
  position: absolute;
  z-index: -1;
  bottom: -4%;
}
.access {
  padding: 22px 3vw 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
}
.link {
  align-self: flex-end;
  max-width: 100%;
}
form {
  padding: 55px 0;
  width: min(100%, 380px);
}
h1 {
  font-size: clamp(31px, 2.55vw, 42px);
  line-height: 1.3;
}
p {
  margin: 12px 0 37px;
  color: var(--muted);
  font-size: 15px;
}
label {
  display: block;
  margin: 22px 0 9px;
  font-weight: 560;
}
.field {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 50px;
  padding: 0 9px 0 16px;
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
  border-radius: 12px;
  color: var(--muted);
}
.field:focus-within {
  color: var(--accent);
  border-color: var(--accent);
  box-shadow: 0 0 0 4px var(--tint);
}
.field input {
  flex: 1;
  height: 100%;
  background: transparent;
  border: none;
  outline: none;
  padding: 0;
  box-shadow: none;
  font-size: 14px;
}
.field input::placeholder {
  color: color-mix(in srgb, var(--muted) 80%, transparent);
}
.remember {
  display: flex;
  gap: 9px;
  align-items: center;
  cursor: pointer;
  font-size: 13px;
  font-weight: 450;
  color: var(--sub);
  margin: 19px 0 29px;
  width: fit-content;
}
.remember input {
  accent-color: var(--accent);
  width: 16px;
  height: 16px;
  margin: 0;
}
.primary {
  width: 100%;
  min-height: 50px;
  font-size: 15px;
  border-radius: 12px;
  gap: 12px;
  box-shadow: 0 6px 16px #2060f826;
}
.primary:disabled {
  opacity: 1;
  cursor: default;
}
.primary:enabled {
  box-shadow: 0 6px 20px #2060f846;
}
.primary:enabled svg {
  transition: transform 0.2s ease;
}
.primary:enabled:hover svg {
  transform: translateX(4px);
}
.primary svg {
  width: 18px;
  height: 18px;
}
[role='alert'] {
  margin-bottom: 16px;
}
footer {
  color: var(--muted);
  font-size: 12px;
}
@media (max-width: 800px) {
  .login {
    display: flex;
    flex-direction: column;
    padding: 12px;
  }
  .poster {
    height: clamp(145px, 30svh, 340px);
    border-radius: 19px;
  }
  .brand {
    top: 17px;
    left: 17px;
    font-size: 22px;
    gap: 6px;
  }
  .brand img {
    width: 31px;
  }
  .waves {
    height: 45%;
  }
  .art {
    width: min(58vw, 28svh);
    left: 6%;
    top: 3%;
  }
  .access {
    flex: 1;
    padding: 0 15px 12px;
    justify-content: space-evenly;
  }
  .link {
    position: absolute;
    top: 36px;
    right: 30px;
    max-width: 45%;
    font-size: 12px;
  }
  .field input {
    font-size: 16px;
  }
  h1 {
    font-size: 28px;
  }
  p {
    font-size: 14px;
    margin: 8px 0 25px;
  }
  form {
    padding: 24px 0 32px;
  }
  label {
    margin-top: 17px;
  }
  .remember {
    margin: 16px 0 22px;
  }
}
</style>
