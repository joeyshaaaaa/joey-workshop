// Resolve the system preference before first paint. Only remember the appearance in this tab.
(() => {
  const media = matchMedia('(prefers-color-scheme: dark)')
  const names = {system:'跟随系统',light:'浅色',dark:'深色'}
  let mode = 'system'
  try {
    const value = sessionStorage.getItem('workshop-appearance')
    if (Object.hasOwn(names, value)) mode = value
  } catch { /* Storage can be disabled. */ }
  function apply() {
    const dark = mode === 'system' ? media.matches : mode === 'dark'
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]').content = dark ? '#191e1d' : '#fcfaf2'
    const button = document.getElementById('theme')
    if (!button) return
    button.querySelector('span').textContent = names[mode]
    const nextMode = mode === 'system' ? (dark ? 'light' : 'dark') : (dark === media.matches ? 'system' : dark ? 'light' : 'dark')
    button.setAttribute('aria-label', '当前'+names[mode]+'，切换到'+names[nextMode])
    button.title = button.getAttribute('aria-label')
    button.querySelector('use').setAttribute('href', dark ? '#moon' : '#sun')
    button.onclick = () => {
      mode = nextMode
      try { sessionStorage.setItem('workshop-appearance', mode) } catch { /* in-memory */ }
      apply()
    }
  }
  apply()
  media.addEventListener?.('change', apply)
  document.addEventListener('DOMContentLoaded', apply, {once:true})
})()
