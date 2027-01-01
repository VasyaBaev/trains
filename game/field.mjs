import {switchName,routeArrow} from './locale.mjs'
import {snowy,winterProp,passScenery,lanterns,weather,sparkle,drawOwl,flight,crateLid} from './snow.mjs'
import {uiText as tx} from './locales/ui.mjs'
import {fleet,cell,turns,views,density} from './locomotives.mjs'
import {levels} from './campaign.mjs'
import {snowDeck} from './drifts.mjs'
import {stationSite,drawForecourt} from './station.mjs'
import {switchLabel,transitLabel,sidingLabel} from './signs.mjs'
import {clamp,mix,project,Railway,crossX,unproject,bufferFace,gauge} from './railway.mjs'
import {drawTracks,drawSwitch,drawBuffer,drawBufferFront,switchFoot,drawStand} from './track.mjs'
import {loadActors,drawVehicle} from './actors.mjs'
import {platformCast,drawWalker} from './walkers.mjs'
import {loadSteam} from './steam.mjs'
import {consist} from './consist.mjs'
import {axleSpan,vehicleScale,wheelBase} from './dimensions.mjs'
import {drawConsist} from './rolling.mjs'

import {drawPostcard} from './postcard.mjs'
import {drawMillWheel,snowMill} from './mill.mjs'
import {building,loadingPad,telegraph,drawPole,drawWire,wayboard,entrance} from './scenery.mjs'
import {drawWaves} from './river.mjs'
import {neighborhood,surroundings} from './neighborhood.mjs'
import {arrange,support,frameOrder,wireLayers} from './depth.mjs'
import {streetLife} from './street-life.mjs'
import {drawVessels} from './vessels.mjs'
import {drawSignal,drawApproach,signalFoot,approachFoot} from './yard.mjs'
import {drawPassengers,drawPlatforms,drawFreight,drawParcel,platform} from './platforms.mjs'

const art={}
export const postcard=(canvas,s,t)=>drawPostcard(canvas,art,s,t)
let scenery,winterScenery,loading
const sheets=new Map()

// Параметры прямого участка после последней точки расписания считаем один раз.
// Камера может вернуться к выезжающему составу с любой стороны.
const exits=new WeakMap()
function exitView({rail,s,shift},t){
  if(exits.has(t))return exits.get(t)
  const right=t.west||t.departed!=null,end=right?rail.length:0
  const lane=t.target||(t.secondary?6:0)
  const x=end+crossX*rail.line(lane,t.chosen.Д===1).side(end)
  const scale=vehicleScale(s),speed=rail.length/t.travel
  // После отправления со станции поезд замыкает сам паровоз.
  const span=t.departed==null?axleSpan(t)*scale:0
  const width=cell({kind:t.departed==null?'wagon':'engine',scale})[0]
  const view={right,x,speed,span,margin:width/2}
  if(!t.target&&!t.secondary){
    const next=shift.trains.find(r=>r.start>t.doneAt&&!r.secondary&&!!r.west!==!!t.west)
    if(next){
      // Встречный рейс появляется сразу целиком. Кроме выноса рам за оси
      // учитываем ширину колеи в проекции, чтобы между торцами был виден путь.
      const room=span+(axleSpan(next)+2*34-wheelBase)*scale+crossX*gauge+10
      const duration=next.start-t.doneAt
      if(room>speed*duration)view.clear={duration,extra:room/speed-duration}
    }
  }
  exits.set(t,view)
  return view
}

async function loadImages(names){
  await Promise.all(names.map(async name=>{
    const img=new Image()
    img.src=new URL('../assets/'+name+'.webp',import.meta.url)
    await img.decode()
    art[name]=img
  }))
}
async function loadScenery(){
  await loadImages(['grass','stations','town','regions','launch','skiff','flotilla','hulls','depot','walkers','motorcars'])
  await Promise.all([loadActors(art.town),loadSteam()])
}

function loadSheet(key,part){
  // Браузер может отложить декодирование до первого обращения к листу.
  return new Promise((resolve,reject)=>{
    const img=new Image()
    img.onload=()=>{
      const [w,h]=cell(part)
      if(img.naturalWidth!==w*density*turns||img.naturalHeight!==h*density*views)
        return reject(Error('Неверный размер листа '+key))
      resolve([key,img])
    }
    img.onerror=()=>reject(Error('Не удалось открыть лист '+key))
    img.src=new URL('../assets/rolling/'+key+'.png',import.meta.url)
  })
}

export async function loadField(level){
  scenery??=loadScenery()
  const snow=!level||snowy(level.station)
  if(snow)winterScenery??=loadImages(['winter-objects','winter-drifts','winter-ice','winter-forest','winter-owl','winter-trim','snow'])
  // Без фильтра подготавливаем все станции для проверки иллюстраций.
  const parts=level?fleet(level):Object.assign({},...levels.map(fleet))
  for(const key of sheets.keys())if(!parts[key])sheets.delete(key)
  const batch=Promise.all(Object.entries(parts).map(([key,part])=>{
    if(!sheets.has(key))sheets.set(key,loadSheet(key,part))
    return sheets.get(key)
  }))
  loading=batch
  const [,entries]=await Promise.all([scenery,batch,snow?winterScenery:null])
  if(loading===batch)art.rolling=Object.fromEntries(entries)
  return art
}

const tileSizes={town:4,stations:2,regions:3,depot:3,'winter-objects':3,'winter-forest':2,'winter-drifts':3,'winter-trim':2}

function sprite(c,name,i,x,y,size,anchor=.83){
  building(c,art[name],name,i,x,y,size,tileSizes[name],anchor)
}
function shadow(c,x,y,r){
  c.fillStyle='rgba(45,36,15,.22)'
  c.beginPath()
  c.ellipse(x+3,y+2,r,r*.35,-.38,0,Math.PI*2)
  c.fill()
}
function label(c,x,y,text,color='#174e51',size=17){
  c.font='bold '+size+'px Georgia,serif'
  const w=c.measureText(text).width+20,h=size+13
  c.fillStyle='#79462a'
  c.fillRect(x-4,y,8,27)
  c.fillStyle='#ebad58'
  c.fillRect(x-3,y,3,26)
  c.fillStyle='#663918'
  c.beginPath();c.roundRect(x-w/2-2,y-h/2,w+4,h+5,7);c.fill()
  c.fillStyle=color;c.strokeStyle='#ffe9a7';c.lineWidth=2
  c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,6);c.fill();c.stroke()
  c.textAlign='center';c.fillStyle='#fff8d8';c.textBaseline='middle';c.fillText(text,x,y+1)
}

export class Field {
  constructor(canvas,controls,shift,onChange){
    this.canvas=canvas
    this.c=canvas.getContext('2d',{alpha:false})
    this.back=document.createElement('canvas')
    this.controls=controls
    this.shift=shift
    this.onChange=onChange
    this.s=shift.s
    this.snow=snowy(this.s)
    this.district=this.s.winter?{}:surroundings(this.s.id)
    this.j=shift.junctions
    this.rail=new Railway(this.s,this.j)
    this.l=this.rail.length
    this.center=this.l/2
    this.buttons={}
    this.throws={}
    this.cross=0
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    this.resize()
    this.install()
    this.focus(this.s.id>0?'Б':'А',true)
    if(this.s.winter)this.center=this.goal=clamp(this.w<650?688:730,this.min,this.max)
  }
  resize(){
    const {clientWidth:w,clientHeight:h}=this.canvas
    this.w=w;this.h=h
    this.r=Math.min(window.devicePixelRatio||1,1.5,1800/Math.max(w,h))
    this.z=Math.max(.56,Math.min(w/1024,h/755,1.65))
    if(this.s.id>0) this.z=Math.max(this.z,Math.min(.84,h/680))
    if(this.s.winter)this.z=Math.min(this.z,Math.max(.45,(w-115)/580))
    if(this.s.id>=5)this.z=Math.max(.58,Math.min(this.z,h/870))
    const half=w/(2*this.z)
    this.min=Math.min(this.l/2,Math.max(5,half-(this.s.id===0?297:372)),h<540?265:Infinity)
    const last=this.l+(this.s.id>=5?338:this.s.id>0?115:42)
    this.max=Math.max(this.min,last-half)
    if(this.s.id===0 && half>=501)this.max=this.min
    if(this.s.winter){
      this.min=clamp(half-465,-52,this.l/2)
      this.max=Math.max(this.min,this.max)
    }
    this.center=clamp(this.center,this.min,this.max)
    this.goal=this.center
    this.canvas.width=Math.round(w*this.r)
    this.canvas.height=Math.round(h*this.r)
    // Небольшой запас по краям позволяет сдвигать фон при каждом движении
    // пальца. Даже у большой станции в памяти остаётся один фрагмент.
    this.padX=Math.min(260,Math.ceil(this.z*this.r*218))
    this.padY=Math.min(174,Math.ceil(this.z*this.r*145))
    this.back.width=this.canvas.width+2*this.padX
    this.back.height=this.canvas.height+2*this.padY
    this.origin=null
    this.dirty=true
  }
  get base(){
    const {s,z,h,center,min}=this
    const lower=s.id===0?42:s.id<5?132:164
    const edge=Math.max(0,min/2+lower+(102-h*.44)/z)
    // У городских причалов оставляем место над ползунком для встречных судов.
    // Низкие окна сохраняют приоритет путей и органов управления.
    const quay=(s.id===7||s.id===8)?clamp((h-570)/4,0,48):0
    const normal=s.id<5?50:104+quay
    const base=mix(edge,normal,(center-min)/560)
    const endLift=h<505 && s.id>=5?mix(0,105,(center-this.max+260)/260):0
    if(s.winter&&h>=540)return base-148*clamp((this.l*.58-center)/410)
    // Keep the near-end signs inside the viewport when framing the relocated depot.
    if(h>=540)return base-(s.id===0?28:50)*clamp(1-(center-min)/490)
    return h<540?Math.min(base,normal)+endLift:base
  }
  // Один и тот же путь используется для рельсов, остряков и всех колёс.
  point(lane,p){return this.rail.point(lane,p)}
  buttonPoint(key){
    if(key==='Сигнал'){
      const t=this.shift.trains.find(t=>t.phase==='waiting')
      const [x,y]=signalFoot(this.rail,t)
      // Длинные нижние тупики лежат под целым веером. Вынесем команду
      // в просвет над ним, сохраняя линию взгляда к нужному семафору.
      const upper=this.rail.line(1).side(0)
      if(this.rail.line(t.target).side(0)>upper){
        const a=x-(t.target===2?32:110)
        return [a,upper-a/2-92/this.z]
      }
      return [x-23,y-58-44/this.z]
    }
    const [x,y]=switchFoot(this.rail,key)
    return [x,y+31/this.z]
  }
  screen(x,y){return [(x-this.center-crossX*this.cross)*this.z+this.w/2,(y+(this.center+crossX*this.cross)/2-this.cross-this.base)*this.z+this.h*.56]}
  scrub(fraction){
    this.center=this.goal=this.min+(this.max-this.min)*clamp(fraction)
    this.dirty=true
  }
  focus(key,instant=false){
    const lane=key.startsWith('stop')?Number(key.slice(4)):0
    const x=lane?this.rail.line(lane).frame(this.rail.stop(lane)+114).point()[0]:key==='start'?this.min:key==='end'?this.max:this.buttonPoint(key)[0]
    const top=lane===3||key==='Сигнал'&&this.shift.trains.some(t=>t.phase==='waiting'&&t.target===3)
    this.cross=top&&this.rail.line(3).side(0)<this.rail.line(1).side(0)?-Math.min(112,.14*this.h/this.z):0
    this.dirty=true
    this.goal=clamp(x-crossX*this.cross,this.min,this.max)
    if(instant||this.reduced){this.center=this.goal;this.dirty=true}
  }
  install(){
    this.controls.replaceChildren()
    this.controls.classList.toggle('passLevers',!!this.s.winter)
    for(const key of [...Object.keys(this.j),'Сигнал']){
      const b=document.createElement('button')
      this.controls.append(b)
      this.buttons[key]=b
      b.className='lever'+(key==='Сигнал'?' signal':'')
      b.dataset.key=key
      b.onclick=()=>{
        if(this.cancelClick)return
        const t=this.shift.trains.find(t=>t.phase==='waiting')
        if(key==='Сигнал')this.shift.release(t?.id)
        else if(this.shift.toggle(key)&&!this.reduced){
          this.throws[key]={at:this.shift.time,from:this.bladePosition(key,1-this.shift.points[key])}
        }
        this.onChange()
      }
    }
    const surface=this.canvas.parentElement
    let drag
    surface.onpointerdown=e=>{
      this.cancelClick=false
      drag={x:e.clientX,y:e.clientY,base:this.center,cross:this.cross,id:e.pointerId}
    }
    surface.onpointermove=e=>{
      if(!drag || drag.id!==e.pointerId)return
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y
      if(!this.cancelClick && Math.hypot(dx,dy)<8)return
      this.cancelClick=true
      surface.setPointerCapture(e.pointerId)
      // Разложение свайпа по двум осям стола. Бегунок управляет только продольной.
      const limit=Math.min(112,.14*this.h/this.z)
      this.cross=clamp(drag.cross-unproject(dx,dy)[1]/this.z,-limit,limit)
      this.center=this.goal=clamp(drag.base-unproject(dx,dy)[0]/this.z,this.min,this.max)
      this.dirty=true
    }
    surface.onpointerup=surface.onpointercancel=()=>{drag=null}
    surface.onwheel=e=>{
      this.center=this.goal=clamp(this.center+(e.deltaX-e.deltaY)/this.z,this.min,this.max)
      this.dirty=true
    }
  }
  originPixels(){
    const [x,y]=this.screen(0,0)
    return [Math.round(this.r*x),Math.round(this.r*y)]
  }
  transform(c,padX=0,padY=0){
    const [x,y]=this.originPixels()
    c.setTransform(this.r*this.z,0,0,this.r*this.z,x+padX,y+padY)
    c.lineJoin='round'
  }
  bladePosition(key,state){
    const move=this.throws[key]
    return move?mix(move.from,state,(this.shift.time-move.at)/.24):state
  }
  landscape(){
    const c=this.back.getContext('2d',{alpha:false})
    const {l,s,j}=this
    const {padX=0,padY=0}=this
    this.transform(c,padX,padY)
    const w=(this.w+2*padX/this.r)/this.z,h=(this.h+2*padY/this.r)/this.z
    const x0=this.center+crossX*this.cross-w/2,y0=this.cross-(this.center+crossX*this.cross)/2-h
    const {rail,district}=this
    const upper=rail.line(1).side(0)
    const high=j.В?Math.min(upper,rail.line(3).side(0)):upper
    const low=rail.line(j.Г?6:j.Б?0:2).side(0)
    this.town=s.winter?passScenery(c,art,s,x0,w,y0,h):neighborhood(c,art,s,high,low,x0,w,y0,h,this.snow)
    const {road,waterline,objects,put}=this.town
    this.road=road
    this.river=waterline
    const deck=platform(rail,1)
    this.platform=deck
    const {shift}=deck
    const {hall,apron}=stationSite(rail,deck,this.snow)
    drawForecourt(c,deck,apron,s.id,this.snow)
    if(!this.snow)put(s.id%2,deck.start+crossX*(upper-181),upper-181,114)
    objects.push(hall)
    if(this.snow){
      const [sx,sy]=project(deck.start-78,deck.outer-42)
      objects.push({name:'winter-drifts',index:8,x:sx,y:sy,size:61,anchor:.876})
      objects.push({name:'winter-objects',index:6,x:hall.x-169,y:hall.y+60,size:s.winter?149:115,anchor:.94})
      for(const a of [deck.start+18,deck.end-17]){
        const [x,y]=project(a,deck.outer-13)
        objects.push({name:'winter-trim',index:0,x,y,size:92,anchor:.955})
      }
      if(s.winter){
        for(const a of [360,493,584]){
          const [x,y]=project(a,248)
          objects.push({name:'winter-trim',index:0,x,y,size:78,anchor:.955})
        }
      }
    }
    if(district.water&&high===upper)put(s.id<6?4:2,350+shift,upper-64,123,s.id<6?'town':'regions')
    if(s.winter){
      const x=282+shift
      const crates={perch:true,name:'town',index:6,x,y:upper-60-x/2,size:60,anchor:.83}
      this.perch=crateLid(crates)
      objects.push(crates)
    }else put(6,282+shift,upper-60,52)
    if(high===upper)put(3,405+shift,upper-65,60)
    else {
      const [x]=rail.line(3).frame(rail.stop(3)+(s.id===4?0:107)).point()
      put(s.id===4?5:0,x,high-110,123,s.id===4?'town':'depot')
      put(6,x+102,high-68,49)
    }
    this.entrances=[]
    if(s.id>=6){
      const island=platform(rail,2)
      this.entrances.push({a:deck.stop+44,b:upper-95,z:0,half:21,radius:10},
        island.stairs)
      if(high===upper)put(2,288+shift,upper-114,81,'depot')
    }
    for(let n=2;n<=(j.Г?4:j.В?3:2);n++){
      const end=rail.stop(n)
      if(end<195||rail.line(n).side(0)<=upper)continue
      const [x,y]=rail.line(n).frame(end-216).point()
      objects.push({name:'depot',index:0,x,y:y+12,size:101,anchor:.87,loading:true})
    }
    if(this.snow)objects.forEach(winterProp)
    this.props=arrange(objects.filter(o=>o.x+o.size/2>=x0-200&&o.x-o.size/2<=x0+w+200))
    for(const {foot:f,size,name,index,loading} of this.props){
      if(loading)loadingPad(c,f)
      const flower=name==='town'&&index===3
      if(name==='winter-forest'&&f.tree){
        if(index===1){
          for(const [dx,dy] of [[-.23,-.04],[.19,-.07],[-.1,-.24]]){
            shadow(c,f.front+dx*size,f.base+dy*size,size*.17)
          }
        }else shadow(c,f.front,f.base-size*.052,size*.22)
        continue
      }
      const narrow=name==='winter-trim'&&index===0
      shadow(c,f.front+(f.right-f.left)/2,flower?f.base-.125*size:f.depth,size*(narrow?.105:f.tree?.21:.37))
    }
    this.telegraph=s.winter?{posts:[],wires:[]}:telegraph(s.id,x0,x0+w)
    drawTracks(c,this.rail,x0,x0+w,this.snow)
    drawPlatforms(c,this.rail)
    if(this.snow)snowDeck(c,art,this.rail,deck,apron)
    for(const key of Object.keys(j))if(!this.throws[key])drawSwitch(c,this.rail,key,this.shift.points[key])
    for(let n=1;n<=(j.Г?4:j.В?3:2);n++)drawBuffer(c,this.rail,n,this.snow)

    // Таблички стоят на обочинах за пределами балласта.
    this.boards=[]
    const sign=(x,b,lines,tone)=>this.boards.push({foot:support([x,b-x/2],45,2,70),
      paint:()=>wayboard(this.c,x,b,lines,tone)})
    for(let n=1;n<=(j.Г?4:j.В?3:2);n++){
      const above=n===3&&high<upper
      const b=rail.line(n).side(0)
      const [x]=project(rail.stop(n)-(above?25:n===1||s.winter?136:107),b-(above?35:0))
      sign(x,b-(above?35:0),[sidingLabel(n,s)],'#155460')
    }
    if(s.id>0){
      const transit=(secondary,west=false)=>transitLabel(s,secondary,west).split(routeArrow)
      sign(s.winter?55:-63,rail.line(0).side(0)-36,transit(false),'#8c3619')
      if(j.Г)sign(490,low+83,transit(true),'#8c3619')
      const outer=j.Д?-4:84
      sign(l-(j.Д?267:58),outer-41,s.id>=3||s.winter?transit(false,true):[s.name])
      if(j.Г)sign(l+193,278-41,transit(true,true))
      for(const [i,city] of s.cities.entries()){
        // Направления отправления читаются до попадания на перевод Д.
        const [x,y]=this.point(i===0?0:5,.038)
        sign(x,y+x/2+(i?-108:86),[tx.to+' '+city],'#235851')
      }
    }
    this.dirty=false
  }
  // У экрана несколько независимых зон перекрытия. Проверяем их в CSS-пикселях
  // уже после установки всех переводов, в том числе при поперечном сдвиге.
  signalPosition(px,py,radius,waiting,occupied){
    const {w,h,z,rail}=this
    const [sx,sy]=this.screen(...signalFoot(rail,waiting))
    occupied.push([sx-10*z,sy-43*z,22*z,20*z])
    for(const key of Object.keys(this.j)){
      const [x,y]=this.screen(...switchFoot(rail,key))
      occupied.push([x,y-36*z,18*z,18*z])
    }
    const top=this.leverTop
    const bottom=this.leverBottom
    const limit=x=>clamp(x,radius,w-radius)
    let best,score=Infinity
    for(const dy of [0,-55,55,-110,110,165])for(const dx of [0,-56,56,116,-116,166,-166]){
      const x=limit(px+dx),y=clamp(py+dy,top,bottom)
      const overlap=occupied.reduce((sum,[u,v,a,b])=>sum+
        Math.max(0,radius+a-Math.abs(u-x))*Math.max(0,32+b-Math.abs(v-y)),0)
      const cost=overlap*200+(x-px)**2+(y-py)**2
      if(cost<score){score=cost;best=[x,y]}
      if(cost===0)return best
    }
    return best
  }
  levers(){
    const {shift}=this
    const {board,where,nav}=this.hud??{}
    this.leverTop=board?board.offsetTop+board.offsetHeight+33:130
    const left=where?where.offsetLeft+where.offsetWidth:0
    const right=nav?.childElementCount?nav.offsetLeft:this.w
    this.leverBottom=Math.min(left?where.offsetTop:this.h,right<this.w?nav.offsetTop:this.h)-34
    const waiting=shift.trains.find(t=>t.phase==='waiting')
    const occupied=[]
    for(const [key,b] of Object.entries(this.buttons)){
      const signal=key==='Сигнал'
      if(signal&&!waiting){b.hidden=true;continue}
      const [x,y]=this.buttonPoint(key)
      let [px,py]=this.screen(x,y)
      const small=this.h<505
      const compact=!signal&&(small||this.z<=1.06&&key==='А'&&!!this.j.В||(this.z<.96||this.s.id===2&&this.z<1.1)&&key==='В')
      if(compact&&key==='А'&&!this.s.winter)py-=small?14:6
      if(compact&&key==='В'&&!this.s.winter)py-=small?10:4
      if(key==='Д'&&!small)py+=this.s.id===6?0:this.s.id===7?10:24
      if(signal&&small&&px>=0&&px<this.w){
        px=90
        py=133
      }
      const blocked=signal ? shift.time<waiting.ready : shift.locks[key]>shift.time
      const state=shift.points[key]
      b.hidden=px<0||px>this.w||py<-10||py>this.h+36
      const txt=signal?(blocked?tx.stop:tx.send):switchLabel(this.s,key,shift.points)
      const content=txt+'/'+compact+'/'+(signal?waiting.target:'')
      if(b.dataset.txt!==content){
        b.classList.toggle('compact',!!compact)
        b.dataset.txt=content
        b.innerHTML='<i>'+(signal?waiting.target:switchName(key))+'</i><span>'+txt+'</span>'
        b.setAttribute('aria-label',signal?txt:tx.point+' '+switchName(key)+' · '+txt)
      }
      if(b.hidden)continue
      const radius=b.offsetWidth/2+7
      if(!signal&&!this.s.winter&&(px<radius-6||px>this.w-radius+6)&&this.max>this.min){b.hidden=true;continue}
      // В узком кадре не переносим рычаг с его стрелки на чужой путь.
      const minY=this.leverTop
      const bottom=px+radius>right||px-radius<left?this.leverBottom:this.h-32
      // При наведении через расписание рычаг в центре остаётся доступным и на низком экране.
      const centered=Math.abs(px-this.w/2)<radius
      if(!signal&&!centered&&(py<minY-36||py>bottom+36)&&this.max>this.min){b.hidden=true;continue}
      if(signal){
        [px,py]=this.signalPosition(px,py,radius,waiting,occupied)
      }else{
        px=clamp(px,radius,this.w-radius)
        py=clamp(py,minY,bottom)
        // После сдвига карты два рычага могут упереться в одну границу.
        // Сохраняем ось стрелки и выбираем ближайшее свободное место по высоте.
        const neighbors=occupied.filter(([x,,r])=>Math.abs(px-x)<radius+r)
        if(neighbors.some(([,y])=>Math.abs(py-y)<54)){
          const slots=neighbors.flatMap(([,y])=>[y-54,y+54]).filter(v=>
            v>=minY&&v<=bottom&&neighbors.every(([,y])=>Math.abs(v-y)>=53.9))
          if(slots.length)py=slots.sort((a,b)=>Math.abs(py-a)-Math.abs(py-b))[0]
        }
        occupied.push([px,py,radius,26])
      }
      b.style.left=px+'px'
      b.style.top=py+'px'
      b.disabled=!!blocked
      b.classList.toggle('alternate',!!state)
    }
  }
  drawTrain(c,t,enqueue){
    if(t.phase==='future')return
    const time=this.shift.time,age=time-(t.doneAt??t.end)
    const leaving=t.phase==='done'&&(!t.target||t.departed!=null||t.west)
    const center=this.center+crossX*this.cross,half=this.w/(2*this.z)
    let viewTime=time
    if(leaving){
      const {right,x,speed,span,margin,clear}=exitView(this,t)
      // Меняется только визуальный выбег на свободной прямой после doneAt.
      // На обоих концах поправки скорость совпадает с исходной.
      if(clear)viewTime+=mix(0,clear.extra,age/clear.duration)
      const beyond=(viewTime-t.doneAt)*speed-span
      if(beyond>0&&beyond>half+(right?center-x:x-center)+margin)return
    }
    // Пассажиры продолжают идти от места высадки, даже если состав уже
    // отправился по сигналу или его убрали с поля после остановки.
    const arrival=time-t.end
    const passenger=[1,4,5,7].includes(t.wagon)
    const alpha=t.phase==='done'&&!leaving?clamp(3.5-age):1
    if(t.target&&passenger&&t.phase!=='moving'&&arrival>=0&&arrival<5){
      const parked=consist(this.rail,t,t.end)
      drawPassengers(c,this.rail,t,parked,arrival,this.reduced,t.departed==null?alpha:0,art.walkers,
        (foot,paint)=>enqueue(foot,paint,clamp((5-arrival)/.65)),this.snow)
    }
    if(t.gift&&t.phase==='done'&&(this.reduced||age>=1.81)){
      drawParcel(c,this.rail,t,consist(this.rail,t,t.end),art,enqueue)
    }
    if(!alpha)return
    const train=consist(this.rail,t,viewTime)
    if(!train)return
    if(!train.cars.some(p=>Math.abs(p.x-center)<=half+cell(p)[0]/2))return
    const {x,y}=train.engine
    c.save()
    c.globalAlpha=alpha
    const carriage=(foot,paint)=>enqueue(foot,paint,alpha)
    if(t.target && !passenger && (t.phase==='done'||t.phase==='waiting')&&t.departed==null){
      drawFreight(c,this.rail,t,train,age,this.reduced,art,carriage)
    }
    drawConsist(c,art,this.rail,train,t,viewTime,this.reduced,carriage)
    if(t.alarm)label(c,x,y-104,'!','#ad2d1c',23)
    c.restore()
  }
  render(){
    const {c,shift}=this
    if(this.goal!==this.center){
      this.center=Math.abs(this.goal-this.center)<1?this.goal: this.center+(this.goal-this.center)*.28
      this.dirty=true
    }
    for(const [key,move] of Object.entries(this.throws)){
      if(shift.time>=move.at+.24)delete this.throws[key]
    }
    const setting=Object.values(shift.points).join('')+Object.keys(this.throws).join('')
    if(this.dirty||!this.view)this.view=this.originPixels()
    const [x,y]=this.view
    if(!this.origin||Math.abs(x-this.origin[0])>this.padX||Math.abs(y-this.origin[1])>this.padY||this.setting!==setting){
      this.landscape()
      this.origin=this.view
      this.setting=setting
    }
    this.dirty=false
    c.resetTransform()
    c.drawImage(this.back,x-this.origin[0]-this.padX,y-this.origin[1]-this.padY)
    this.transform(c)
    for(const key of Object.keys(this.throws)){
      const state=shift.points[key]
      drawSwitch(c,this.rail,key,state,this.bladePosition(key,state))
    }
    this.levers()
    const stack=[]
    const enqueue=(foot,paint,alpha=1,fixed=null)=>stack.push({foot,depth:fixed?.depth??foot.depth,paint,alpha,fixed})
    if(this.s.winter)lanterns(c,this)
    const center=this.center+crossX*this.cross
    const half=this.w/(2*this.z)
    if(this.district.river&&!this.snow)drawWaves(c,center-half,center+half,this.river,this.s.id,shift.time,this.reduced)
    const owl=this.s.winter?flight(shift.time,this.reduced):null
    for(const o of this.props){
      const [x,y]=this.screen(o.x,o.y)
      const d=o.size*this.z
      if(x< -d/2||x>this.w+d/2||y< -d*.2||y>this.h+d)continue
      enqueue(o.foot,()=>{
        sprite(c,o.name,o.index,o.x,o.y,o.size,o.anchor)
        if(o.perch&&owl.row===6)drawOwl(c,art,this,owl)
        if(o.name.startsWith('winter-'))sparkle(c,o,shift,this.reduced)
        if(o.name==='regions'&&o.index===0){
          drawMillWheel(c,o.x,o.y,o.size,shift.time,this.reduced||this.snow)
          if(this.snow)snowMill(c,o.x,o.y,o.size)
        }
      },1,o)
    }
    for(const key of Object.keys(this.j)){
      const state=shift.points[key]
      enqueue(support(switchFoot(this.rail,key)),()=>drawStand(c,this.rail,key,state,this.bladePosition(key,state),shift.points))
    }
    const time=shift.time
    for(const key of ['Б','Г'])if(this.j[key])enqueue(support(approachFoot(this.rail,key)),()=>drawApproach(c,shift,this.rail,key,this.reduced))
    if(this.district.river&&!this.snow)drawVessels(c,art,this.river,this.s.id,center,this.w/this.z,time,this.reduced,enqueue)
    let greeting=0
    for(const t of shift.trains){
      if(!t.target||t.phase==='future')continue
      const delta=time-(t.departed??t.end)
      greeting=Math.max(greeting,mix(0,1,(delta+2.4)/1.6)*mix(1,0,(delta-1.5)/1.4))
      if(t.exit!=null&&t.phase!=='done')enqueue(support(signalFoot(this.rail,t)),()=>drawSignal(c,this.rail,t,time,this.reduced))
    }
    for(const p of platformCast(this.platform,time,greeting,this.reduced)){
      const [x,y]=project(p.a,p.b)
      if(Math.abs(x-center)<=half+60)
        enqueue(support([x,y]),()=>drawWalker(c,art.walkers,p.id,p,p.size,this.reduced?0:time,greeting))
    }
    const visible=(x,y,pad)=>{
      const [u,v]=this.screen(x,y)
      const r=pad*this.z
      return u>=-r&&u<=this.w+r&&v>=-r&&v<=this.h+r
    }
    streetLife(c,art,this.town,time,this.reduced,center,half,visible,enqueue)
    // Одна повозка в каждом квартале. Движение не влияет на доступность стрелок.
    const motor=this.district.traffic==='truck'
    const distance=this.reduced?0:shift.time*(motor?49:23)
    if(this.district.traffic&&this.s.id!==9)for(let n=-1;n<=Math.ceil(this.l/870)+2;n++){
      const x=n*870+260-distance%870,y=this.road-x*.5
      if(Math.abs(x-this.center)>this.w/(2*this.z)+80)continue
      shadow(c,x,y,42)
      enqueue(support([x,y],43,15,87),()=>drawVehicle(c,motor?9:8,x,y,106,distance,!this.reduced))
    }
    for(const {x,y} of this.telegraph.posts){
      if(Math.abs(x-center)<=half+24)enqueue(support([x,y],3,3,82),()=>drawPole(c,x,y))
    }
    for(const {foot,paint} of this.boards)enqueue(foot,paint)
    for(const {a,b,z,half,radius} of this.entrances){
      enqueue(support(project(a,b),half,radius,23),()=>entrance(c,a,b,z,half,radius))
    }
    for(const t of shift.trains)this.drawTrain(c,t,enqueue)
    for(let n=1;n<=(this.j.Г?4:this.j.В?3:2);n++){
      const end=this.rail.stop(n)
      const [bx,by]=this.rail.line(n).frame(end+bufferFace-6).point()
      if(Math.abs(bx-center)>half+180)continue
      enqueue(support([bx,by],6,21,65),()=>drawBufferFront(c,this.rail,n,this.snow))
    }
    const ordered=frameOrder(stack)
    const wires=wireLayers(ordered,this.telegraph.wires)
    for(let i=0;i<=ordered.length;i++){
      if(wires.has(i)){
        c.save()
        for(const {wire,start,end} of wires.get(i))drawWire(c,wire,start,end)
        c.restore()
      }
      if(i===ordered.length)break
      const {paint,alpha}=ordered[i]
      c.save()
      c.globalAlpha=alpha
      paint()
      c.restore()
    }
    if(owl&&owl.row!==6)drawOwl(c,art,this,owl)
    c.resetTransform()
    if(this.snow)weather(c,this)
  }
}
