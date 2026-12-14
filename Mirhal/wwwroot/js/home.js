(() => {
const $ = (selector, scope = document) => scope.querySelector(selector)
const all = (selector, scope = document) => Array.from(scope.querySelectorAll(selector))
const motion = matchMedia('(prefers-reduced-motion: no-preference)')

let arabic = false

// A single logical list, plus one decorative copy covering the loop boundary.
function setupRunway(){
  const view = $('#type-runway')
  const line = $('.runway-line',view)
  const fleet = $('.runway-fleet',line)
  const toggle = $('.runway-toggle')
  const copy = fleet.cloneNode(true)
  copy.setAttribute('aria-hidden','true')
  line.append(copy)
  const period = 56000
  let glide,drag,rateFrame
  let inView = false,paused = false,keyboard = false,hovered = false
  let highlight = -1

  function playback(){
    if(!glide) return
    if(paused || keyboard || drag || !inView || document.hidden) glide.pause()
    else glide.play()
  }
  function changeSpeed(over){
    hovered = over
    if(!glide) return
    cancelAnimationFrame(rateFrame)
    const from = glide.playbackRate, to = over ? .45 : 1
    const start = performance.now()
    function fade(now){
      const t = Math.min(1,Math.max(0,(now-start)/340))
      const rate = from + (to-from) * t*t*(3-2*t)
      if(glide.updatePlaybackRate) glide.updatePlaybackRate(rate)
      else glide.playbackRate = rate
      if(t<1) rateFrame = requestAnimationFrame(fade)
    }
    rateFrame = requestAnimationFrame(fade)
  }
  function configure(){
    const time = glide?.currentTime || 0
    cancelAnimationFrame(rateFrame)
    glide?.cancel()
    glide = null
    drag = null
    const enabled = motion.matches && typeof line.animate === 'function'
    view.classList.remove('is-dragging')
    view.classList.toggle('is-looping',enabled)
    view.scrollLeft = 0
    toggle.hidden = !enabled
    if(!enabled) return
    // Both sets have the same width even when fonts load or the viewport changes.
    const end = arabic ? 'translateX(50%)' : 'translateX(-50%)'
    glide = line.animate([{transform:'translateX(0%)'},{transform:end}],
      {duration:period,iterations:Infinity,easing:'linear'})
    glide.currentTime = time
    glide.playbackRate = hovered ? .45 : 1
    playback()
  }
  function seek(time){
    glide.currentTime = ((time % period) + period) % period
  }
  // Highlight both instances so a stationary pointer never flickers at the join.
  function highlightType(item){
    const index = item ? Array.prototype.indexOf.call(item.parentElement.children,item) : -1
    if(index === highlight) return
    for(const row of [fleet,copy]){
      row.children[highlight]?.classList.remove('is-lit')
      row.children[index]?.classList.add('is-lit')
    }
    highlight = index
  }
  toggle.addEventListener('click',()=>{
    paused = !paused
    toggle.classList.toggle('is-paused',paused)
    playback()
  })
  view.addEventListener('pointerenter',event => {
    if(event.pointerType === 'mouse') changeSpeed(true)
  })
  view.addEventListener('pointerover',event => {
    if(event.pointerType === 'mouse') highlightType(event.target.closest('li'))
  })
  view.addEventListener('pointerleave',event => {
    if(event.pointerType === 'mouse'){
      highlightType(null)
      changeSpeed(false)
    }
  })
  view.addEventListener('pointerdown',event => {
    if(!glide || !event.isPrimary || event.button !== 0) return
    keyboard = false
    drag = {id:event.pointerId,x:event.clientX,time:glide.currentTime,width:fleet.getBoundingClientRect().width}
    view.setPointerCapture(drag.id)
    view.classList.add('is-dragging')
    playback()
  })
  view.addEventListener('pointermove',event => {
    if(!drag || drag.id !== event.pointerId) return
    const delta = (event.clientX-drag.x) / drag.width
    seek(drag.time + delta * period * (arabic ? 1 : -1))
  })
  view.addEventListener('lostpointercapture',event => {
    if(drag?.id !== event.pointerId) return
    drag = null
    view.classList.remove('is-dragging')
    if(event.pointerType === 'mouse') highlightType(document.elementFromPoint(event.clientX,event.clientY)?.closest('.runway-fleet li'))
    playback()
  })
  view.addEventListener('focus',()=>{
    keyboard = view.matches(':focus-visible') && !drag
    playback()
  })
  view.addEventListener('blur',()=>{ keyboard = false; playback() })
  view.addEventListener('keydown',event => {
    if(!['ArrowLeft','ArrowRight'].includes(event.key)) return
    event.preventDefault()
    if(!glide){
      view.scrollLeft += fleet.firstElementChild.offsetWidth * (event.key === 'ArrowRight' ? 1 : -1)
      return
    }
    keyboard = true
    playback()
    const forward = event.key === (arabic ? 'ArrowLeft' : 'ArrowRight')
    seek(glide.currentTime + (forward ? 1 : -1) * period / fleet.children.length)
  })
  const observer = new IntersectionObserver(([entry])=>{
    inView = entry.isIntersecting
    playback()
  })
  observer.observe(view)
  motion.addEventListener('change',configure)
  document.addEventListener('visibilitychange',playback)
  configure()
  return configure
}
const configureRunway = setupRunway()


const header = $('header')
const menu = $('.menu')
function toggleMenu(open) {
  header.classList.toggle('open',open)
  menu.setAttribute('aria-expanded', String(open))
  if(open) $('#nav a').focus({preventScroll:true})
}
matchMedia('(min-width:1060px)').addEventListener('change',()=>toggleMenu(false))
menu.onclick = () => toggleMenu(!header.classList.contains('open'))
document.addEventListener('click', e => {
  if(!e.target.closest('.menu') && (!header.contains(e.target) || e.target.closest('a'))) toggleMenu(false)
})
document.addEventListener('focusin',e => {
  if (!e.target.closest('#nav,.menu')) toggleMenu(false)
})
document.addEventListener('keydown',e => {
  if(e.key === 'Escape' && header.classList.contains('open')){
    toggleMenu(false)
    menu.focus()
  }
})


setupMirhalLanguage(useArabic => {
  const changed = arabic !== useArabic
  arabic = useArabic
  $('#nav').ariaLabel = arabic ? 'التنقل الرئيسي' : 'Main'
  $('.foot nav').ariaLabel = arabic ? 'تذييل الصفحة' : 'Footer'
  toggleMenu(false)
  if (changed) configureRunway()
})

// Keep the native Enter / Space behavior of each disclosure.
const questions = all('.faq summary')
questions.forEach((question,i) => question.addEventListener('keydown',event => {
  const target = {ArrowUp:i-1,ArrowDown:i+1,Home:0,End:questions.length-1}[event.key]
  if(target == null || event.altKey || event.ctrlKey || event.metaKey) return
  event.preventDefault()
  questions[(target + questions.length) % questions.length].focus()
}))

// CSS handles travel and release. Only the depth of the covered panels is animated.
function setupRentalSteps() {
  const section = $('#how')
  const bar = $('.how-bar',section)
  const list = $('.steps',section)
  const slots = all('li',list)
  const layers = slots.slice(0,-1).map(slot => {
    const card = $('.step-card',slot)
    const shade = document.createElement('span')
    shade.className = 'step-shade'
    shade.setAttribute('aria-hidden','true')
    card.append(shade)
    return {card,shade}
  })
  let frame = 0
  let visible = false
  function draw(){
    frame = 0
    if(!section.dataset.stack || !motion.matches) return
    const tops = slots.map(slot => slot.getBoundingClientRect().top)
    const height = slots[0].offsetHeight
    // An incoming card closes exactly one slot of space. Measure the live
    // gaps so fast scrolling, reversing and jumping to an anchor agree.
    let depth = 0
    for(let i=layers.length-1;i>=0;i--){
      const progress = Math.max(0,Math.min(1,1 - (tops[i+1] - tops[i]) / height))
      depth += progress * progress * (3 - 2 * progress)
      if(layers[i].depth === depth) continue
      layers[i].depth = depth
      layers[i].card.style.transform = depth ? 'scale(' + (1 - .037 * depth) + ')' : ''
      layers[i].shade.style.opacity = String(.205 * depth)
    }
  }
  function queue(){
    if(!frame && visible && section.dataset.stack) frame = requestAnimationFrame(draw)
  }
  function layout(){
    if(!motion.matches){
      section.removeAttribute('data-stack')
      layers.forEach(layer => {
        layer.depth = null
        layer.card.style.transform = ''
        layer.shade.style.opacity = ''
      })
      return
    }
    const titleHeight = bar.getBoundingClientRect().height
    const cardHeight = slots[0].getBoundingClientRect().height
    section.style.setProperty('--bar-height', titleHeight + 'px')
    section.style.setProperty('--card-height', cardHeight + 'px')
    section.dataset.stack = 'full'
    if(parseFloat(getComputedStyle(slots[0]).top) + cardHeight > innerHeight - 12){
      section.dataset.stack = 'cards'
      if(parseFloat(getComputedStyle(slots[0]).top) + cardHeight > innerHeight - 8){
        section.removeAttribute('data-stack')
        layers.forEach(layer => {
          layer.depth = null
          layer.card.style.transform = ''
          layer.shade.style.opacity = ''
        })
      }
    }
    queue()
  }
  const size = new ResizeObserver(layout)
  size.observe(bar)
  size.observe(slots[0])
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    section.classList.toggle('nearby',visible)
    if(visible){
      addEventListener('scroll',queue,{passive:true})
      queue()
    }else removeEventListener('scroll',queue)
  },{rootMargin:'200px 0px'})
  view.observe(section)
  addEventListener('resize',layout)
  motion.addEventListener('change',layout)
  layout()
}
setupRentalSteps()

// Why Mirhal. Keep the location, car suggestion and print in sync.
function setupTrips() {
  const deck = $('.why-prints')
  const marker = $('.why-marker')
  const stops = all('.why-route [role=tab]')
  const prints = stops.map(stop => document.getElementById(stop.getAttribute('aria-controls')))
  const status = $('.why-status',deck)
  let active = stops.findIndex(stop => stop.getAttribute('aria-selected') === 'true')

  // Fan out the two prints behind the lead image once, as the stack enters view.
  const arrival = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    arrival.disconnect()
    if (!motion.matches) return
    prints.forEach(print => {
      if (print.inert) print.animate([{transform:'scale(.99)'},{transform:getComputedStyle(print).transform}],
        {duration:630,easing:'cubic-bezier(.22,.72,.21,1)'})
    })
  },{threshold:0.22})
  arrival.observe(deck)

  function chooseTrip(index,focusTab = false) {
    const next = (index + stops.length) % stops.length
    if (active === next) return
    const direction = (next - active + stops.length) % stops.length === 1 ? 1 : -1
    const print = prints[next]
    active = next
    marker.style.setProperty('--stop',next)
    stops.forEach((stop,i) => {
      const selected = i === active
      stop.setAttribute('aria-selected',String(selected))
      stop.tabIndex = selected ? 0 : -1
      prints[i].tabIndex = selected ? 0 : -1
      prints[i].inert = !selected
      if (selected) prints[i].removeAttribute('aria-hidden')
      else prints[i].setAttribute('aria-hidden','true')
      prints[i].getAnimations().forEach(animation => animation.cancel())
    })
    if(focusTab) stops[next].focus({preventScroll:true})
    status.textContent = $('figcaption',print).textContent.trim()
    if(motion.matches){
      const sign = arabic ? -direction : direction
      marker.getAnimations().filter(animation => !animation.transitionProperty).forEach(animation => animation.cancel())
      marker.animate([{translate:'0 0'},{translate:'0 -11px',offset:.38},{translate:'0 0'}],
        {duration:410,easing:'ease-out'})
      print.animate([
        {transform:'translateX(' + sign * 7 + '%) rotate(' + sign * 4 + 'deg) scale(.98)',opacity:0},
        {opacity:1,offset:.52},
        {transform:'none',opacity:1}
      ], {duration:440,easing:'cubic-bezier(.2,.68,.2,1)'})
    }
  }

  stops.forEach((stop,i) => {
    stop.addEventListener('click',() => chooseTrip(i))
    stop.addEventListener('keydown',event => {
      const step = arabic ? -1 : 1
      const targets = {Home:0,End:stops.length-1,ArrowRight:i+step,ArrowLeft:i-step}
      if (!(event.key in targets)) return
      event.preventDefault()
      chooseTrip(targets[event.key],true)
    })
  })
  $('.why-next',deck).addEventListener('click',() => chooseTrip(active + 1))

  // Handle horizontal swipes here. Vertical scrolling and pinch zoom stay native.
  let start = null
  deck.addEventListener('touchstart',event => {
    start = event.touches.length === 1 && !event.target.closest('button') ? event.touches[0] : null
  },{passive:true})
  deck.addEventListener('touchmove',event => {
    if(!start || !event.cancelable || event.touches.length !== 1) return
    const dx = Math.abs(event.touches[0].clientX - start.clientX)
    const dy = Math.abs(event.touches[0].clientY - start.clientY)
    if(dx > Math.max(6,dy * 1.4)) event.preventDefault()
  },{passive:false})
  deck.addEventListener('touchcancel',() => {start = null})
  deck.addEventListener('touchend',event => {
    if(!start || event.touches.length) return
    const end = event.changedTouches[0]
    const dx = end.clientX - start.clientX
    const dy = end.clientY - start.clientY
    start = null
    if(Math.abs(dx) > Math.max(35,Math.abs(dy)*1.4)) chooseTrip(active + Math.sign(dx)*(arabic ? 1 : -1))
  },{passive:true})
}
setupTrips()

// Three sections of the same journey, measured in fractions of each gap.
// Use actual screen units for the path so the car's tangent stays correct on rotation.
function setupRoads(){
  const courses = {
    departure:[-.04,.16, .18,.67, .475,.89, .574,.47, .631,.228, .644,.204, .74,.25, .82,.288, .911,.615, 1.04,.74],
    pass:[1.04,.13, .91,.75, .613,.80, .49,.72, .371,.643, .55,.14, .392,.14, .24,.14, .165,.86, -.04,.49],
    coast:[-.04,.106, .135,-.01, .16,.84, .34,.84, .59,.84, .61,.64, .77,.68, .914,.716, .95,.92, 1.04,.945]
  }
  const compact = {
    departure:[-.075,.14, .16,.78, .428,.74, .526,.475, .645,.152, .68,.23, 1.075,.786],
    pass:[1.08,.13, .84,.84, .59,.79, .48,.7, .32,.57, .57,.2, .36,.2, .199,.2, .175,.76, -.08,.5],
    coast:[-.08,.255, .16,.22, .23,.722, .53,.687, .77,.659, .99,.15, 1.08,.38]
  }
  const roads = all('.journey').map(svg => ({
    svg, paths:all('.journey-edge,.journey-bed,.journey-ink,.journey-dashes',svg), ink:$('.journey-ink',svg),
    car:$('.journey-car',svg), sand:$('.journey-sand',svg), key:svg.dataset.road
  }))
  const clamp = v => Math.min(1,Math.max(0,v))
  let frame = 0
  function layout(road){
    const {svg,key,paths,ink,sand} = road
    const w = svg.clientWidth, h = svg.clientHeight - (key === 'coast' ? 16 : 0)
    if(!w || !h) return
    const knots = (w <= 980 ? compact : courses)[key]
    const xy = knots.map((v,i) => v*(i%2 ? h : w))
    const d = 'M'+xy[0]+' '+xy[1]+' C'+xy.slice(2).join(' ')
    for(const line of paths) line.setAttribute('d',d)
    if(sand){
      sand.setAttribute('d',d+' L'+xy.at(-2)+' 0 H'+xy[0]+' Z')
      $('.journey-paper',svg).setAttribute('d',d+' V'+h+' H'+xy[0]+' Z')
    }
    if(key === 'coast'){
      $('.journey-night',svg).setAttribute('d',d+' V'+(h+16)+' H'+xy[0]+' Z')
    }
    road.length = ink.getTotalLength()
    road.scale = Math.max(.57,Math.min(1.04,w/1550))
    road.last = null
  }
  function draw(road,progress){
    const {ink,car,length,scale} = road
    if(!length || road.last === progress) return
    road.last = progress
    if(!car){
      ink.style.strokeDashoffset = String(1-progress)
      return
    }
    const distance = length*(motion.matches ? progress : road.key === 'coast' ? .215 : .565)
    const p = ink.getPointAtLength(distance)
    const a = ink.getPointAtLength(Math.max(0,distance-1))
    const b = ink.getPointAtLength(Math.min(length,distance+1))
    const angle = Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI
    ink.style.strokeDashoffset = String(1-progress)
    car.setAttribute('transform','translate('+p.x+' '+p.y+') rotate('+angle+') scale('+scale+')')
  }
  // Page geometry only changes on layout. Scrolling needs a single scrollY read.
  function measure(){
    const screen = window.innerHeight
    const maxScroll = document.documentElement.scrollHeight - screen
    const top = scrollY
    for(const road of roads){
      const box = road.svg.getBoundingClientRect()
      road.start = top + box.top + box.height / 2 - screen * .94
      road.range = Math.max(1,Math.min(screen * .78,maxScroll - road.start))
    }
    queue()
  }
  function render(){
    frame = 0
    const y = scrollY
    for(const road of roads){
      if(road.range) draw(road,motion.matches ? clamp((y-road.start)/road.range) : 1)
    }
  }
  function queue(){
    if(!frame) frame = requestAnimationFrame(render)
  }
  function mode(){
    roads.forEach(road=>{ road.last = null })
    if(motion.matches) addEventListener('scroll',queue,{passive:true})
    else removeEventListener('scroll',queue)
    queue()
  }
  const size = new ResizeObserver(entries=>{
    for(const road of roads){
      if(entries.some(entry => entry.target === road.svg)) layout(road)
    }
    measure()
  })
  for(const road of roads) size.observe(road.svg)
  for(const part of all('main > section,footer')) size.observe(part)
  addEventListener('resize',measure)
  motion.addEventListener('change',mode)
  mode()
}
setupRoads()
})()
