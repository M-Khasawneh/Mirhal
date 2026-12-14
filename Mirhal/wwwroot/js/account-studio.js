// The studio receives form state only. It never needs access to submitted data.
import * as T from '../lib/studio/scene.module.js'

const stage = document.querySelector('.studio')
const canvas = document.getElementById('showroom')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const darkTheme = () => document.documentElement.dataset.theme === 'dark'
const clamp = T.MathUtils.clamp

// A small linear HDR lighting map. Long softboxes and flags give continuous
// reflections across the curved bodywork, including during a camera turn.
function softboxes() {
  const width=512, height=256
  const data = new Float32Array(width*height*4)
  const strip = (x,a,b,edge) => T.MathUtils.smoothstep(x,a-edge,a) * (1-T.MathUtils.smoothstep(x,b,b+edge))
  for(let y=0;y<height;y++){
    for(let x=0;x<width;x++){
      const u=x/width, v=y/height
      const ceiling = 3.5*strip(v,.78,.89,.035)
      const key = 5.2*strip(v,.605,.71,.018)*(strip(u,.05,.38,.01)+strip(u,.54,.91,.008))
      const band = 3*strip(v,.52,.545,.008)*(strip(u,.12,.44,.012)+strip(u,.64,.87,.012))
      const red = 1.45*strip(v,.49,.595,.02)*(strip(u,.44,.52,.02)+strip(u,.9,.99,.012))
      const grey = .03 + .13*v + ceiling + key + band
      const k=(y*width+x)*4
      data[k]=grey+red
      data[k+1]=grey*.98+red*.018
      data[k+2]=grey*1.02+red*.08
      data[k+3]=1
    }
  }
  const map=new T.DataTexture(data,width,height,T.RGBAFormat,T.FloatType)
  map.mapping=T.EquirectangularReflectionMapping
  map.needsUpdate=true
  return map
}

// The floor samples a mirrored pass of the actual GLB. Mip levels soften
// the reflection with distance. Wheel contact and light pools follow the car.
function studioFloor(reflection){
  const uniforms={
    mirror:{value:reflection}, dark:{value:1}, yaw:{value:0}, headlights:{value:0},
    center:{value:new T.Vector3()}, leftCar:{value:new T.Vector3()}, rightCar:{value:new T.Vector3()},
    brakes:{value:0}, fleet:{value:0}, second:{value:0}, hazard:{value:0}
  }
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms,
    vertexShader:`
      varying vec3 world;
      varying vec4 projected;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;
        projected=projectionMatrix*viewMatrix*p;
        gl_Position=projected;
      }`,
    fragmentShader:`
      uniform sampler2D mirror;
      uniform vec3 center,leftCar,rightCar;
      uniform float dark,yaw,headlights,brakes,fleet,second,hazard;
      varying vec3 world;
      varying vec4 projected;
      float pool(vec2 p,vec2 width){
        p/=width;
        return exp(-dot(p,p));
      }
      float shadow(vec2 p){
        vec2 wheel=abs(p-vec2(0.,.08))-vec2(.98,1.40);
        vec2 base=(p-vec2(0.,.12))/vec2(1.14,2.11);
        float core=exp(-dot(base*base,base*base));
        return min(.99,.48*pool(p,vec2(1.48,2.25))+.73*core+
          .76*pool(wheel,vec2(.25,.38))+.62*pool(wheel,vec2(.15,.14)));
      }
      void main(){
        vec2 coord=world.xz;
        float s=sin(yaw),c=cos(yaw);
        vec2 p=mat2(c,-s,s,c)*(coord-center.xz);
        vec2 uv=.5+.5*projected.xy/projected.w;
        float spread=max(0.,coord.y-1.45);
        vec4 bounce=textureLod(mirror,uv,1.65+min(4.,spread*1.75));
        float light=pool(coord+vec2(.8,1.4),vec2(4.4,3.));
        float shade=shadow(p);
        shade=max(shade,fleet*shadow(mat2(.852,.523,-.523,.852)*(coord-leftCar.xz)));
        shade=max(shade,second*shadow(mat2(.852,-.523,.523,.852)*(coord-rightCar.xz)));
        vec3 tile=mix(vec3(.63,.59,.56)+light*.23,vec3(.014,.014,.02)+light*.052,dark);
        tile+=vec3(.205,.003,.012)*pool(vec2(abs(coord.x)-3.1,coord.y+2.),vec2(1.5,1.7))*(.14+dark);
        vec2 beams=vec2(abs(p.x)-.74,p.y);
        tile+=vec3(.3,.41,.54)*headlights*pool(beams-vec2(.0,3.4),vec2(.58,1.3));
        tile+=vec3(.58,.002,.01)*brakes*pool(beams+vec2(.0,2.45),vec2(.72,.95));
        tile+=vec3(.52,.12,.0)*hazard*pool(vec2(beams.x,abs(p.y)-2.6),vec2(.65,.75));
        tile=mix(tile,bounce.rgb,clamp(bounce.a*(.34+.13*dark)*exp(-.94*spread),0.,1.));
        tile*=1.-shade*.96;
        float edge=smoothstep(-4.7-3.*fleet,-.6-2.*fleet,coord.y)*(1.-smoothstep(3.,5.5,coord.y));
        gl_FragColor=vec4(tile,edge);
        #include <colorspace_fragment>
      }`
  })
  const floor=new T.Mesh(new T.PlaneGeometry(50,50),mat)
  floor.rotation.x=-Math.PI/2
  floor.renderOrder=-1
  return floor
}

function glowTexture(){
  const c=document.createElement('canvas')
  c.width=c.height=128
  const ctx=c.getContext('2d'), gradient=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [stop,a] of [[0,1],[.08,.78],[.24,.33],[.57,.09],[1,0]])gradient.addColorStop(stop,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=gradient
  ctx.fillRect(0,0,128,128)
  return new T.CanvasTexture(c)
}
function carRig(model,paint,glow){
  const car=new T.Group()
  const body=model.clone(true)
  car.add(body)
  const materials=new Map()
  body.traverse(mesh=>{
    if(!mesh.isMesh)return
    const original=mesh.material
    const name=original.name
    if(!materials.has(original)){
      const m=original.clone()
      if(name.startsWith('Paint 1')){
        m.color.set(paint)
        m.roughness=.195
        m.metalness=.81
        m.clearcoat=.64
        m.clearcoatRoughness=.12
        m.normalScale.setScalar(.085)
      }
      if(name.startsWith('Paint 2')){m.color.set(0x252832);m.roughness=.28}
      if(name==='Glass'){
        // Tinted thin glass avoids an extra screen refraction pass per car.
        m.transmission=0
        m.transparent=true
        m.opacity=.79
        m.depthWrite=false
        m.side=T.FrontSide
        m.color.set(0x19202a)
        m.roughness=.085
        m.ior=1.54
      }
      if(name==='Interior 3 Carmine')m.color.set(0x842231)
      if(m.emissiveMap||m.emissiveIntensity>1)m.emissiveIntensity=0
      materials.set(original,m)
    }
    mesh.material=materials.get(original)
  })
  const named=name=>[...materials.values()].find(mat=>mat.name===name)
  const front=named('Headlight'),rear=named('Brakelight'),indicator=named('Signallight'),dash=named('Dashboard')
  front.color.set(0x979ba2)
  rear.color.set(0x890519)
  // Remove the source asset's 30-degree steering lock for the parked lineup.
  for(const side of ['L','R']){
    body.getObjectByName('WheelFront'+side).rotateOnWorldAxis(new T.Vector3(0,0,1),.46)
  }
  const door=body.getObjectByName('BodyDoorLColor1')
  const pivot=door.quaternion.clone()
  const zAxis=new T.Vector3(0,0,1)
  function flare(x,y,z,w,h,color){
    const light=new T.Sprite(new T.SpriteMaterial({
      map:glow,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false
    }))
    light.position.set(x,y,z)
    light.scale.set(w,h,1)
    car.add(light)
    return light.material
  }
  const whites=[],reds=[],ambers=[]
  for(const side of [-1,1]){
    whites.push(flare(side*.65,.66,2.17,1.42,.59,0xbad9ff),flare(side*.65,.66,2.17,2.1,.085,0xe1eeff))
    reds.push(flare(side*.53,.96,-1.67,1.39,.45,0xff1834))
    for(const end of [2.2,-1.66])ambers.push(flare(side*.75,end>0?.65:.87,end,.96,.38,0xff8518))
  }
  function update(angle,beam,brake,cabin,open,pulse){
    car.rotation.y=-angle
    door.quaternion.copy(pivot)
    door.rotateOnAxis(zAxis,-open*.96)
    front.emissive.set(pulse>.01?0xff7812:0xbad9ff)
    front.emissiveIntensity=beam*6+pulse*3
    rear.emissiveIntensity=brake*5+pulse
    indicator.emissiveIntensity=pulse*4
    dash.emissiveIntensity=cabin*2
    for(const mat of whites)mat.opacity=beam*clamp(Math.cos(angle)*2,0,1)
    for(const mat of reds)mat.opacity=brake*clamp(-Math.cos(angle)*2,0,1)
    for(const mat of ambers)mat.opacity=pulse
  }
  return {car,update}
}


async function createStudio(){
  const opts={alpha:true,antialias:true,powerPreference:'low-power',premultipliedAlpha:true}
  const viewport=window.visualViewport
  if(viewport){
    const keyboard=()=>stage.classList.toggle('keyboard',viewport.height<innerHeight*.76)
    viewport.addEventListener('resize',keyboard)
    keyboard()
  }
  // Start the single GLB request while the browser paints the form and first
  // frame. Creating a WebGL context can block on a cold graphics driver.
  async function contextAfterPaint(){
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    return canvas.getContext('webgl2',opts)
  }
  const loader=new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder)
  const [{scene:model},gl]=await Promise.all([
    loader.loadAsync(canvas.dataset.vehicle),
    contextAfterPaint()
  ])
  if(!gl){stage.classList.add('unavailable');return}
  const renderer=new T.WebGLRenderer({canvas,context:gl,...opts})
  renderer.toneMapping=T.ACESFilmicToneMapping
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(35,1,.2,60)
  scene.environment=softboxes()
  const mirror=new T.WebGLRenderTarget(384,384,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const floor=studioFloor(mirror.texture)
  const uniforms=floor.material.uniforms
  const key=new T.DirectionalLight(0xfff4ea,2.25)
  key.position.set(3,5,4)
  const rim=new T.DirectionalLight(0xff263f,3)
  rim.position.set(-1,1,-3)
  const hemi=new T.HemisphereLight(0xe2ebff,0x65565b,.61)
  const fleet=new T.Group()
  scene.add(key,rim,hemi,fleet,floor)
  const glow=glowTexture()
  const registration=document.getElementById('account').dataset.view==='register'
  const lead=carRig(model,registration?0x990b23:0x424b59,glow)
  const companions=[]
  fleet.add(lead.car)
  function companyCar(index){
    if(!companions[index]){
      const other=carRig(model,index?0x343b4a:0x9299a1,glow)
      fleet.add(other.car)
      companions[index]=other
    }
    return companions[index]
  }
  // Let the browser present the form while shader programs compile.
  await renderer.compileAsync(scene,camera)
  // All inputs steer one interruptible spring. There is no idle render loop.
  let budget=1580000,slow=0,frames=0,last=0,raf=0,visible=true,lost=false
  let dragging=false,offset=0,dragStart=0,baseAngle=0
  const target={angle:.91,zoom:0,lights:0,rear:0,cabin:0,door:0,one:0,two:0,dark:Number(darkTheme())}
  // Start at the exact pose of the opening frame, with no idle camera sweep.
  const state={...target}
  let blink=0,blinkError=false
  function request(){
    if(!raf&&visible&&!lost&&!document.hidden)raf=requestAnimationFrame(render)
  }
  function resize(){
    const width=stage.clientWidth,height=stage.clientHeight
    if(!width||!height)return
    const dpr=Math.min(1.8,window.devicePixelRatio,Math.sqrt(budget/(width*height)))
    renderer.setPixelRatio(dpr)
    renderer.setSize(width,height,false)
    mirror.setSize(Math.ceil(width*dpr*.43),Math.ceil(height*dpr*.43))
    request()
  }
  function render(time){
    raf=0
    if(!visible||document.hidden||lost)return
    const elapsed=last?time-last:16
    last=time
    let moving=false
    for(const prop in target){
      const desired=target[prop]+(prop==='angle'?offset:0)
      const diff=desired-state[prop]
      const k=prop==='angle'&&!dragging?5.3:prop==='door'?5:8
      if(reduced.matches||Math.abs(diff)<.001)state[prop]=desired
      else{
        state[prop]+=diff*(1-Math.exp(-Math.min(elapsed,95)*k/1000))
        moving=true
      }
    }
    const t=Math.max(0,time-blink)/(blinkError?750:840)
    const pulse=blink&&t<1?Math.sin(Math.PI*t)**2:0
    if(blink&&t<1)moving=true
    else blink=0
    const {angle,zoom,lights,rear,cabin,door,one,two,dark}=state
    const beam=lights+pulse*(blinkError?-lights:.55)
    const alarm=blinkError?pulse:0
    lead.update(angle,beam,rear,cabin,door,alarm)
    lead.car.position.x=(one-two)*1.90
    uniforms.center.value.copy(lead.car.position)
    for(const [i,amount] of [one,two].entries()){
      if(!amount&&!companions[i])continue
      const rig=companyCar(i)
      rig.car.visible=amount>0
      if(!rig.car.visible)continue
      const side=i?1:-1
      rig.car.position.set(side*((i?3.14:2.45+.69*two)+(1-amount)*5),0,-(i?2.75:1.35+1.4*two)-(1-amount)*2)
      const anchor=i?uniforms.rightCar:uniforms.leftCar
      anchor.value.copy(rig.car.position)
      rig.update(.55*side,.52*amount,0,0,0,0)
    }
    const aspect=canvas.clientWidth/canvas.clientHeight
    const width=(5.54-.33*zoom+.42*door+one*2.60+two*.96)*Math.max(1,aspect/1.53)
    const distance=7.55+one*2.5+two*1.35
    camera.position.set(0,1.80+1.08*one+.28*two,distance)
    camera.lookAt(-.18*Math.sin(angle)*(1-one),.61,0)
    camera.fov=2*Math.atan(width/(2*aspect*distance))*180/Math.PI
    camera.setViewOffset(canvas.width,canvas.height,0,-canvas.height*.066,canvas.width,canvas.height)
    renderer.toneMappingExposure=1.07-.17*dark
    scene.environmentIntensity=.82-.16*dark
    rim.intensity=.7+1.6*dark
    uniforms.dark.value=dark
    uniforms.yaw.value=angle
    uniforms.headlights.value=beam
    uniforms.brakes.value=rear
    uniforms.hazard.value=alarm
    uniforms.fleet.value=one
    uniforms.second.value=two
    floor.visible=false
    fleet.scale.y=-1
    renderer.setRenderTarget(mirror)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    fleet.scale.y=1
    floor.visible=true
    renderer.render(scene,camera)
    if(!stage.classList.contains('live')){
      stage.classList.remove('unavailable')
      stage.classList.add('live')
    }
    if(moving){
      if(elapsed>39)slow++
      if(++frames===10){
        if(slow>=6&&budget>370000){
          budget=Math.max(370000,canvas.width*canvas.height*.61)
          resize()
        }
        frames=slow=0
      }
      request()
    }else last=0
  }
  function aim(next,reset){
    Object.assign(target,next)
    if(reset&&!dragging){
      offset=0
      state.angle=target.angle+Math.atan2(Math.sin(state.angle-target.angle),Math.cos(state.angle-target.angle))
    }
    request()
  }
  function flash(error){
    if(reduced.matches)return
    blinkError=error
    blink=performance.now()
    request()
  }
  canvas.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return
    canvas.setPointerCapture(event.pointerId)
    dragStart=event.clientX
    baseAngle=offset
    dragging=true
  })
  canvas.addEventListener('pointermove',event=>{
    if(!dragging||!canvas.hasPointerCapture(event.pointerId))return
    offset=baseAngle-(event.clientX-dragStart)*5.3/canvas.clientWidth
    request()
  })
  canvas.addEventListener('lostpointercapture',()=>{dragging=false})
  new ResizeObserver(resize).observe(stage)
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    if(visible){last=0;request()}
  }).observe(stage)
  new MutationObserver(()=>aim({dark:Number(darkTheme())})).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
  document.addEventListener('visibilitychange',()=>{last=0;request()})
  reduced.addEventListener('change',()=>{blink=0;request()})
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    lost=true
    stage.classList.remove('live')
    stage.classList.add('unavailable')
  })
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;resize()})
  resize()
  return {aim,flash}
}


// Only interaction metadata leaves this adapter. Keep MVC and its installed
// validators responsible for values, errors, submission and redirects.
function connectForms(studio){
  if(!studio)return
  const root=document.getElementById('account')
  const login=root.querySelector('#login')
  const company=root.querySelector('#company')
  const steps=[...root.querySelectorAll('[data-register-step]')]
  let lastFocus,previousForm,previousStep,ready=false,timer,typing=false
  let validationAt=-Infinity
  function invalid(){
    if(performance.now()-validationAt<850)return
    validationAt=performance.now()
    studio.flash(true)
  }
  function refresh(){
    const business=company&&!company.closest('[hidden]')
    const form=login||(business?company:root.querySelector('#customer'))
    if(!form)return
    const step=business?steps.findIndex(el=>!el.hidden):0
    if(step<0)return
    const active=document.activeElement
    const focus=active?.matches('.reveal')?document.getElementById(active.getAttribute('aria-controls')):active
    const password=focus?.matches('.password input,.confirm input')&&form.contains(focus)
    const privacy=password&&focus.type==='password'
    const email=focus?.matches('input[type=email]')&&form.contains(focus)
    const fields=[...(business?steps[step]:form).querySelectorAll('input[required],select[required]')]
    const filled=fields.filter(el=>el.validity.valid&&!el.matches('.input-validation-error,[aria-invalid=true]')).length
    const progress=filled/Math.max(1,fields.length)
    const changed=form!==previousForm||step!==previousStep
    if(changed||progress<1)ready=false
    if(!typing&&progress===1&&(!business||step===2)){
      // File selection is already checked by register.js before it hides the input.
      // Isolate the result lists so a preview cannot change the form's error state.
      const validator=window.jQuery?.(form).data('validator')
      const check=validator&&Object.assign(Object.create(validator),{
        errorList:[],successList:[],errorMap:{},submitted:{}
      })
      const valid=business||Boolean(check&&fields.every(el=>check.check(el)===true))
      if(valid&&!ready)studio.flash(false)
      ready=valid
    }
    const fleet=business&&step>0
    const angle=fleet ? (step===1 ? .56 : .24) :
      privacy ? 2.38 : password ? .92 : ready ? 1.06 : email ? .7 : login ? .91 : .91-progress*.17
    studio.aim({
      angle,lights:privacy ? 0 : ready ? .98 : email ? .94 : .68*progress,
      rear:privacy ? 1 : ready ? .7 : 0,cabin:ready?1:progress*.6,door:ready&&!fleet?1:0,
      zoom:email ? .85 : privacy ? .26 : progress*.45,one:fleet?1:0,two:step===2?1:0
    },changed||focus!==lastFocus||password)
    previousForm=form
    previousStep=step
    lastFocus=focus
  }
  // Buttons do not automatically take focus in every browser.
  root.addEventListener('click',event=>{
    const button=event.target.closest('.reveal')
    if(button&&document.activeElement!==button)button.focus({preventScroll:true})
  })
  root.addEventListener('focusin',refresh)
  root.addEventListener('focusout',()=>queueMicrotask(refresh))
  root.addEventListener('input',()=>{
    clearTimeout(timer)
    typing=true
    timer=setTimeout(()=>{typing=false;refresh()},420)
  })
  root.addEventListener('change',()=>{clearTimeout(timer);typing=false;refresh()})
  root.addEventListener('invalid',invalid,true)
  window.jQuery?.(root.querySelectorAll('form')).on('invalid-form.mirhalScene',invalid)
  new MutationObserver(changes=>{
    if(changes.some(c=>c.attributeName==='aria-invalid'&&c.oldValue!=='true'&&c.target.getAttribute('aria-invalid')==='true'))invalid()
    refresh()
  }).observe(root,{subtree:true,attributeOldValue:true,attributeFilter:['type','hidden','aria-invalid','aria-selected']})
  if(root.querySelector('.input-validation-error,.validation-summary-errors,.login-alert-error'))studio.flash(true)
  refresh()
}

createStudio().then(connectForms).catch(()=>{
  // The live form and the patterned brand panel do not depend on WebGL.
  stage.classList.remove('live')
  stage.classList.add('unavailable')
})
