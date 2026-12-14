function setupMirhalLanguage(onChange) {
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
