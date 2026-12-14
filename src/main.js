import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './style.css'

// A persistent login may be cleared from another tab.
window.addEventListener('storage', (event) => {
  if (event.key !== 'token' || event.storageArea !== localStorage || sessionStorage.getItem('token'))
    return
  if (!event.newValue) router.replace('/login')
  else location.reload()
})

createApp(App).use(router).mount('#app')
