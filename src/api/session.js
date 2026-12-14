export const token = () => sessionStorage.getItem('token') || localStorage.getItem('token')
export const username = () =>
  sessionStorage.getItem('orbit.name') || localStorage.getItem('orbit.name') || 'Admin'
export function clearSession() {
  for (const storage of [localStorage, sessionStorage]) {
    for (const key of ['token', 'orbit.name', 'user']) storage.removeItem(key)
  }
}
export function saveSession(value, name, remember) {
  clearSession()
  const storage = remember ? localStorage : sessionStorage
  storage.setItem('token', value)
  storage.setItem('orbit.name', name)
}
