(() => {
  'use strict'
  const hero = document.querySelector('.hero')
  const film = hero.querySelector('.drive-film')
  const poster = film.querySelector('img')
  const canvas = film.querySelector('canvas')
  const lightPanel = hero.querySelector('.drive-light')
  const dial = hero.querySelector('#drive-time')
  const toggle = hero.querySelector('.drive-pause')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const clamp = value => Math.max(0,Math.min(1,value))
  const smooth = x => clamp(x)**2 * (3-2*clamp(x))
  const copy = (en,ar) => document.documentElement.lang === 'ar' ? ar : en

  // Original silhouette in the plate's coordinates. Rasterize the stencil
  // once; its contact patches stay locked to the road as the camera moves.
  function stencil(){
    const matte = document.createElement('canvas')
    matte.width = 1860
    matte.height = 846
    const ctx = matte.getContext('2d')
    const shape = new Path2D(`M818 627 L822 618 821 600 822 566 824 531 825 519 833 509 834 495
      843 476 854 450 Q861 437 874 433 Q930 411 1071 402 Q1072 391 1087 387
      L1173 322 Q1224 299 1341 295 L1381 295
      Q1477 297 1565 322 L1644 353 1650 359 1650 366 1687 426
      Q1705 433 1708 461 L1713 523 1711 563 Q1711 597 1697 605
      Q1694 670 1654 676 L1619 676 Q1590 674 1587 621 L1340 643
      Q1328 701 1284 704 L1219 704 Q1175 698 1164 660 L986 655
      Q973 689 942 692 L889 692 Q855 691 836 644 Z`)
    ctx.fill(shape)
    return matte
  }
  const vertex = `
    attribute vec2 point;
    varying vec2 uv;
    void main(){
      uv = vec2(.5)+point*vec2(.5,-.5);
      gl_Position = vec4(point,0.,1.);
    }`

  // Coordinates in the calibrated 1860 × 846 camera frame. The world, contact
  // shadows and wheel centres share the same projected ground plane.
  const fragment = `
    precision highp float;
    varying vec2 uv;
    uniform vec4 frame;
    uniform vec4 shot;
    uniform vec3 light;
    uniform sampler2D valley, stars, body, mask, grain;
    const vec2 size = vec2(1860.,846.);

    float noise(vec2 pos){return texture2D(grain,pos/256.).r;}
    float halo(vec2 dist,vec2 radii){
      vec2 p = dist/radii;
      return 1./(1.+dot(p,p));
    }
    float cloud(vec2 pos){
      return noise(pos)*.50+noise(pos*2.35)*.30+noise(pos*5.3)*.14+noise(pos*13.)*.06;
    }
    vec3 terrain(vec2 p, float night){
      vec2 tex = p/size;
      tex.x = 1.-abs(1.-mod(tex.x,2.));
      tex.y = max(0.,tex.y);
      vec3 sun = texture2D(valley,tex).rgb;
      vec3 moon = texture2D(stars,tex).rgb;
      // For tall crops continue the open sky above the ridgeline.
      if(p.y<110.){
        float mist=1.-smoothstep(-28.,110.,p.y);
        vec2 extension=vec2(.13+tex.x*.54,.035+.24*abs(sin(p.y*.002)));
        sun=mix(sun,texture2D(valley,extension).rgb,mist);
        moon=mix(moon,texture2D(stars,extension).rgb,mist);
      }
      // A cooler midday sky, then warm direct light as the sun sets.
      float sky = 1.-smoothstep(80.,460.,p.y);
      sun = mix(sun,mix(vec3(.28,.61,.91),sun.bgr,.42),light.y*sky*.84);
      sun += light.y*vec3(.035,.067,.088);
      sun *= vec3(1.,1.-.14*light.z,1.-.18*light.z);
      return mix(sun,moon,night);
    }

    // Inverse perspective on the asphalt. The vanishing point is measured
    // from the stripe and the far shoulder. Both flow towards it as we travel.
    vec3 ground(vec2 p,vec2 car,float t,float night){
      float depth = 218./max(8.,p.y-530.);
      float lateral = (5360.-p.x)*depth/218.;
      float along = depth-t*.48;
      float stripe = 1.-smoothstep(.20,.40,abs(lateral-19.56));
      float grit = noise(vec2(along*65.,lateral*15.));
      float tracks = noise(vec2(along*8.,lateral*2.3));
      float patches = noise(vec2(along*4.,lateral*.49));
      float worn = noise(vec2(along*70.,lateral*4.));
      float glow = halo(p-vec2(912.,710.),vec2(416.,164.));
      vec3 base = mix(vec3(.29,.188,.153)+vec3(.34,.18,.086)*glow,vec3(.067,.103,.163),night);
      base *= .57+.29*tracks+.30*patches+.17*grit;
      vec3 paint = mix(vec3(1.,.78,.52),vec3(.39,.53,.72),night);
      // Expansion joints and occasional faded breaks in the painted line.
      float segment = fract(along*1.8);
      stripe *= smoothstep(.02,.048,segment)*(1.-smoothstep(.91,.95,segment));
      base = mix(base,paint,stripe*(.47+.38*worn));
      float beam = halo(car-vec2(560.,739.),vec2(300.,44.));
      base += vec3(.65,.72,.75)*beam*night*(.52+.43*grit);
      float contact = halo(car-vec2(1235.,679.),vec2(439.,28.));
      float rearTyre=halo(car-vec2(1644.,674.),vec2(78.,10.));
      float nearTyre=halo(car-vec2(1248.,703.),vec2(80.,7.));
      vec2 shade = (car-vec2(1322.,679.))/vec2(528.,51.);
      shade.x += shade.y*.18;
      float shadow = 1.-smoothstep(.82,1.15,length(shade));
      base *= (1.-.78*shadow)*(1.-.87*contact)*(1.-.96*max(nearTyre,rearTyre));
      return base;
    }
    // Turn each rim in its own wheel plane. The tyre, body and brake stay fixed.
    vec2 roll(vec2 p, vec2 hub, vec2 axes, float angle){
      vec2 d = (p-hub)/axes;
      float w = 1.-smoothstep(.77,1.,dot(d,d));
      float c=cos(angle),s=sin(angle);
      return mix(p,hub+axes*(mat2(c,s,-s,c)*d),w);
    }
    vec3 headlight(vec2 p,vec2 lamp){
      vec2 d=p-lamp;
      float rays=halo(d,vec2(110.,2.2))*.38+halo(d,vec2(27.,14.))*.94;
      float cone=smoothstep(0.,100.,-d.x)*halo(d+vec2(115.,-.14*abs(d.x)),vec2(180.,10.+.13*abs(d.x)));
      return vec3(.77,.86,1.)*(rays+.18*cone);
    }
    void main(){
      float t=shot.x;
      float night=light.x;
      vec2 p=(uv-frame.xy)*frame.zw+vec2(1266.,500.);
      vec2 car=(p-vec2(shot.y,530.))/shot.z+vec2(1266.,530.);
      float shake = (sin(t*14.)*.94+sin(t*27.)*.37+sin(t*4.3)*1.9);
      car.y -= shake*(1.-smoothstep(320.,710.,car.y));
      // Keep ridges far behind the tracking camera, with a nearer layer
      // of scrub just beyond the shoulder.
      vec2 ridge = vec2(p.x+shot.w,p.y);
      vec3 color = terrain(ridge,night);
      float edge = 679.-p.x*.028;
      if(p.y>536. && p.y<edge){
        float v = (p.y-536.)/(edge-536.);
        vec3 sand=terrain(vec2(p.x-t*343.,540.+80.*v),night);
        vec3 nearSand=terrain(vec2(p.x-t*1120.,539.+96.*v),night);
        sand=mix(sand,nearSand,smoothstep(.18,.58,v));
        color=mix(color,sand,smoothstep(0.,.16,v));
      }
      if(p.y>edge-2.){
        color=mix(color,ground(p,car,t,night),smoothstep(edge-2.,edge+2.,p.y));
      }
      // A low turbulent wake aft of the tyres. Fine grains travel faster
      // than the suspended dust; the denser plume stays behind the vehicle.
      float wake=0.;
      if(car.x>1300. && car.y>330. && car.y<726.){
        vec2 d=(car-vec2(1680.,616.))/vec2(226.,85.);
        float thick=cloud(d*2.15-vec2(t*2.4,-t*.32));
        wake=smoothstep(1300.,1710.,car.x)*(1.-smoothstep(650.,725.,car.y))
          *halo(vec2(d.x*.58,d.y+.47*d.x),vec2(1.,.86)) * (.12+thick);
        color=mix(color,mix(vec3(1.,.75,.46),vec3(.27,.30,.44),night),wake);
      }
      if(car.x>814. && car.x<1719. && car.y>290. && car.y<710.){
        float alpha = texture2D(mask,car/size).a;
        vec2 spin = roll(car,vec2(1274.,600.),vec2(51.,82.),t*28.);
        spin = roll(spin,vec2(1653.,595.),vec2(37.,67.),t*28.);
        vec3 metal = texture2D(body,spin/size).rgb;
        float gloss=halo(car-vec2(1450.+sin(t*.82)*240.,440.),vec2(71.,119.));
        metal+=gloss*smoothstep(.16,.55,metal.r)*vec3(.068,.058,.042);
        float luma=dot(metal,vec3(.38,.46,.16));
        vec3 blue=vec3(.46,.67,.94)*luma+vec3(.0,.014,.03);
        blue+=vec3(.14,.04,.008)*metal.r*smoothstep(.04,.29,metal.r-metal.b);
        float drl = smoothstep(.81,.95,luma)*(1.-smoothstep(18.,47.,abs(car.y-463.)));
        blue+=drl*vec3(.7,.68,.63);
        metal=mix(metal*(1.+light.y*.12),blue,night);
        color=mix(color,metal,alpha);
      }
      if(wake>.0) color+=wake*.18*mix(vec3(1.,.52,.24),vec3(.36,.37,.53),night);
      if(night>.01){
        color+=night*night*(headlight(car,vec2(1082.,469.))+headlight(car,vec2(855.,473.))*.72);
        color+=vec3(.85,.056,.01)*halo(car-vec2(1698.,450.),vec2(10.,5.))*night;
      }
      vec2 sun = p-vec2(1093.-shot.w,350.);
      float peek = smoothstep(1030.,1190.,car.x-sun.x);
      vec2 flare = sun+vec2(125.,38.);
      float lens=halo(flare,vec2(36.))*.055+
          .043*(1.-smoothstep(0.,4.,abs(length(flare)-26.)));
      color+=(1.-night)*vec3(1.,.51,.22)*lens*(1.-peek);
      color+=(1.-night)*(1.-peek*.72)*vec3(1.,.57,.21)
        *(.25*halo(sun,vec2(113.))+.064*halo(sun,vec2(290.,6.)));
      gl_FragColor=vec4(color,1.);
    }`

  function renderer(gl, valley, stars){
    const program = gl.createProgram()
    function attach(type,source){
      const shader=gl.createShader(type)
      gl.shaderSource(shader,source)
      gl.compileShader(shader)
      gl.attachShader(program,shader)
      gl.deleteShader(shader)
      return shader
    }
    const vert=attach(gl.VERTEX_SHADER,vertex)
    const frag=attach(gl.FRAGMENT_SHADER,fragment)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
      throw new Error(gl.getShaderInfoLog(vert)+gl.getShaderInfoLog(frag)+gl.getProgramInfoLog(program))
    }
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
    const point=gl.getAttribLocation(program,'point')
    gl.enableVertexAttribArray(point)
    gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0)
    const uniform = key => gl.getUniformLocation(program,key)
    const shot=uniform('shot'), frame=uniform('frame'), light=uniform('light')
    function texture(unit,key,source){
      const target=gl.TEXTURE_2D
      gl.activeTexture(gl.TEXTURE0+unit)
      gl.bindTexture(target,gl.createTexture())
      if(source){
        gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source)
        gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
        gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
      } else {
        const field=new Uint8Array(256*256)
        for(let i=0;i<field.length;i++)field[i]=Math.random()*256
        gl.texImage2D(target,0,gl.LUMINANCE,256,256,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,field)
      }
      gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
      gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
      gl.uniform1i(uniform(key),unit)
    }
    texture(0,'valley',valley)
    texture(1,'stars',stars)
    texture(2,'body',poster)
    texture(3,'mask',stencil())
    texture(4,'grain')
    return {frame,shot,light}
  }

  async function start(){
    if(navigator.connection?.saveData || matchMedia('(forced-colors: active)').matches) return
    const gl=canvas.getContext('webgl',{antialias:false,depth:false,stencil:false,alpha:false,powerPreference:'low-power'})
    if(!gl) return
    const load = async url => {
      const img = new Image()
      img.src=url
      await img.decode()
      return img
    }
    // While the GPU initializes, show the empty establishing shot. Avoid
    // flashing the full-size fallback vehicle just before it enters.
    const vista=load(poster.dataset.sunset)
    if(!reduced.matches){
      film.style.setProperty('--opening','url("'+poster.dataset.sunset+'")')
      film.classList.add('preparing')
    }
    const [valley,stars] = await Promise.all([vista,load(poster.dataset.night),poster.decode()])
    let gpu=renderer(gl,valley,stars)
    let visible=false, paused=reduced.matches, lost=false
    let t=paused?4:0, last=0, raf=0, sun=.32, target=sun
    let scroll=0, camera=0, look=0, aim=0, portrait=false, width=0, height=0, scale=0
    let budget=1950000, frameCount=0, slowFrames=0, stalled=0
    let limited=false, manualPlay=false, previousSun=-1
    function request(){
      if(visible && !document.hidden && !lost && !raf)raf=requestAnimationFrame(paint)
    }
    function size(){
      width=hero.clientWidth
      height=hero.clientHeight
      const pixels=paused?1950000:budget
      const dpr=Math.min(window.devicePixelRatio,1.8,Math.sqrt(pixels/(width*height)))
      canvas.width=Math.round(width*dpr)
      canvas.height=Math.round(height*dpr)
      gl.viewport(0,0,canvas.width,canvas.height)
      const styles=getComputedStyle(hero)
      portrait=styles.getPropertyValue('--frame').trim()==='1'
      scale=poster.getBoundingClientRect().width/1860
      const x=parseFloat(styles.getPropertyValue('--scene-x'))/100
      const y=parseFloat(styles.getPropertyValue('--scene-y'))/100
      gl.uniform4f(gpu.frame,x,y,width/scale,height/scale)
      request()
    }
    function describe(){
      const name=target<.2?copy('Daylight','النهار'):target<.46?copy('Golden hour','الساعة الذهبية'):
        target<.73?copy('Dusk','الغسق'):copy('Night','الليل')
      dial.setAttribute('aria-valuetext',name)
      toggle.setAttribute('aria-label',paused?copy('Play the drive','تشغيل الحركة'):copy('Pause the drive','إيقاف الحركة مؤقتًا'))
      toggle.setAttribute('aria-pressed',String(paused))
    }
    function pause(value){
      paused=value
      if(paused && reduced.matches){t=Math.max(t,3);aim=look=0;camera=0}
      size()
      last=0
      describe()
      request()
    }
    function paint(now){
      raf=0
      if(!visible || document.hidden || lost)return
      const elapsed=last?now-last:0
      last=now
      const dt=Math.min(elapsed,64)*.001
      if(!paused){
        t+=dt
        // Reduce fill rate on GPUs which repeatedly miss the frame budget.
        if(elapsed>30)slowFrames++
        if(elapsed>63)stalled++
        if(++frameCount===24){
          // If even a smaller canvas stalls, leave the scene sharp and
          // interactive. An explicit Play always overrides automatic pausing.
          if(stalled>16 && budget<650000 && !manualPlay){
            limited=true
            t=Math.max(2.5,t)
            pause(true)
          } else if(slowFrames>13 && budget>340000){
            budget=Math.max(340000,canvas.width*canvas.height*.55)
            size()
          }
          frameCount=slowFrames=stalled=0
        }
      }
      const motion=!paused && !reduced.matches
      const blend=1-Math.exp(-dt*9)
      const follow=motion?blend:0
      aim+=(look-aim)*follow
      camera+=((motion?scroll:0)-camera)*follow
      sun+=(target-sun)*(reduced.matches||limited?1:blend)
      if(Math.abs(target-sun)<.001)sun=target
      const dusk=smooth((sun-.35)/.53)
      if(sun!==previousSun){
        hero.classList.toggle('is-night',dusk>.52)
        hero.classList.toggle('is-dusk',dusk>.30 && dusk<.75)
        film.style.setProperty('--twilight',smooth((dusk-.40)/.27))
        previousSun=sun
      }
      const enter=1-smooth(t/2.15)
      const drift=17*Math.sin(t*.76)+7*Math.sin(t*1.64)
      const dolly=smooth(camera)*camera
      const zoom=1/(1+.24*enter-.33*dolly-.022*Math.sin(t*.76))
      const x=1266+(portrait?95:216)*enter-drift-aim*30-350*dolly
      const ridges=enter*74+aim*22+camera*75-58*Math.sin(t*.165)
      gl.uniform4f(gpu.shot,t,x,zoom,ridges)
      gl.uniform3f(gpu.light,dusk,1-smooth(sun/.32),smooth((sun-.32)/.25))
      gl.drawArrays(gl.TRIANGLES,0,3)
      if(canvas.hidden){
        film.classList.remove('preparing')
        canvas.hidden=false
        lightPanel.hidden=false
        toggle.hidden=false
      }
      if(!paused || sun!==target)request()
    }

    function setLight(){
      target=Number(dial.value)/100
      describe()
      request()
    }
    dial.addEventListener('input',setLight)
    lightPanel.querySelectorAll('button').forEach(btn=>btn.addEventListener('click',()=>{
      dial.value=btn.value
      setLight()
    }))
    toggle.addEventListener('click',()=>{
      manualPlay=paused
      pause(!paused)
    })
    hero.addEventListener('pointermove',e=>{
      if(e.pointerType==='mouse' && !paused)look=e.clientX/width-.5
    },{passive:true})
    hero.addEventListener('pointerleave',()=>{look=0})
    const scrolled=()=>{scroll=clamp(window.scrollY/height)}
    window.addEventListener('scroll',scrolled,{passive:true})
    reduced.addEventListener('change',()=>pause(reduced.matches))
    document.addEventListener('visibilitychange',()=>{last=0;request()})
    new MutationObserver(describe).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
    new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;last=0;request()}).observe(hero)
    new ResizeObserver(size).observe(hero)
    canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault()
      lost=true
      fallback()
    })
    canvas.addEventListener('webglcontextrestored',()=>{
      gpu=renderer(gl,valley,stars)
      lost=false
      previousSun=-1
      last=0
      size()
    })
    size()
    describe()
    scrolled()
  }
  function fallback(){
    film.classList.remove('preparing')
    canvas.hidden=lightPanel.hidden=toggle.hidden=true
    hero.classList.remove('is-night','is-dusk')
    film.style.removeProperty('--twilight')
  }
  start().catch(error=>{
    fallback()
    console.warn('Mirhal scenic fallback',error)
  })
})()
