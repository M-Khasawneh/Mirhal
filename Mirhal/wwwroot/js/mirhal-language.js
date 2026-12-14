// Loaded in the head of both public layouts, before the first stylesheet.
const mirhalTheme = (() => {
  const root = document.documentElement
  const system = matchMedia('(prefers-color-scheme: dark)')
  const key = 'mirhal.theme'
  let choice, button

  function read(){
    try { choice = localStorage.getItem(key) } catch {}
  }
  function label(){
    if(!button) return
    const dark = root.dataset.theme === 'dark'
    const arabic = root.lang === 'ar'
    button.setAttribute('aria-label', dark
      ? (arabic ? 'التبديل إلى الوضع الفاتح' : 'Switch to light mode')
      : (arabic ? 'التبديل إلى الوضع الداكن' : 'Switch to dark mode'))
  }
  function apply(){
    const theme = choice === 'dark' || choice === 'light' ? choice : system.matches ? 'dark' : 'light'
    if(root.dataset.theme !== theme) root.dataset.theme = theme
    label()
  }
  read()
  apply()
  system.addEventListener('change',apply)
  window.addEventListener('storage',event => {
    if(event.key === key || event.key === null){read();apply()}
  })
  window.addEventListener('pageshow',event => {
    if(event.persisted){read();apply()}
  })

  function mount(language){
    const tools = document.createElement('div')
    tools.className = 'site-tools'
    button = document.createElement('button')
    button.type = 'button'
    button.className = 'theme-toggle'
    button.innerHTML = `
      <svg class="i theme-moon" aria-hidden="true" viewBox="0 0 24 24">
        <path d="M21 14.1A9.25 9.25 0 0 1 9.9 3a9.3 9.3 0 1 0 11.1 11.1Z"/>
      </svg>
      <svg class="i theme-sun" aria-hidden="true" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="4"/><path d="M12 1.5V4m0 16v2.5M1.5 12H4m16 0h2.5M4.6 4.6l1.8 1.8m11.2 11.2 1.8 1.8M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8"/>
      </svg>`
    language.before(tools)
    tools.append(language,button)
    button.addEventListener('click',()=>{
      choice = root.dataset.theme === 'dark' ? 'light' : 'dark'
      try { localStorage.setItem(key,choice) } catch {}
      apply()
    })
  }
  return {mount,label}
})()

function setupMirhalLanguage(onChange) {
  mirhalTheme.mount(document.querySelector('.lang'))
  let arabic = false
  const translations = []
  for (const [key,attr] of [['ar','textContent'],['label','ariaLabel'],['alt','alt'],['placeholder','placeholder']]) {
    for (const el of document.querySelectorAll('[data-' + key + ']')) translations.push([el,attr,el[attr],el.dataset[key]])
  }
  function setLanguage(useArabic){
    arabic = useArabic
    document.documentElement.dir = arabic ? 'rtl' : 'ltr'
    document.documentElement.lang = arabic ? 'ar' : 'en'
    translations.forEach(([el,attr,en,ar]) => {el[attr] = arabic ? ar : en})
    document.querySelector('.lang span').textContent = arabic ? 'English' : 'العربية'
    document.querySelector('.lang span').lang = arabic ? 'en' : 'ar'
    mirhalTheme.label()
    onChange(arabic)
  }
  // Private browsing and local files can restrict persistent storage.
  try {
    arabic = localStorage.getItem('mirhal.language') === 'ar'
  } catch {}
  setLanguage(arabic)
  document.querySelector('.lang').onclick = () => {
    setLanguage(!arabic)
    try { localStorage.setItem('mirhal.language',arabic ? 'ar' : 'en') } catch {}
  }
}
