import {project,smooth,gauge,bufferFace} from './railway.mjs'
import {turnouts,sleepers,fixedRails,blade} from './turnouts.mjs'
import {switchTarget} from './signs.mjs'

function shape(c,ps,color,y=0){
  c.fillStyle=color
  c.beginPath()
  for(const pt of ps)c.lineTo(pt[0],pt[1]+y)
  c.closePath()
  c.fill()
}

// Ширина каждого слоя задана на земле, в том числе на отводах.
export function strip(c,frames,offset,radius,color,y=0){
  const pts=frames.map(f=>f.point(offset-radius))
  for(let i=frames.length-1;i>=0;i--)pts.push(frames[i].point(offset+radius))
  shape(c,pts,color,y)
}

function crossTie(c,{frame:f,from,to,bolts}){
  const plank=[f.point(from,-4.7),f.point(to,-4.7),f.point(to,4.7),f.point(from,4.7)]
  shape(c,plank,'#674026',3)
  shape(c,plank,'#8e512c',1)
  shape(c,plank,'#b37340')
  shape(c,[f.point(from,3.1),f.point(to,3.1),f.point(to,4.7),f.point(from,4.7)],'#eeb77c')
  for(const side of bolts){
    const [x,y]=f.point(side)
    c.fillStyle='#553821'
    c.fillRect(x-1.3,y-1,2.6,2)
  }
}

export function drawTracks(c,rail,left,right,snow=false){
  const joints=Object.values(turnouts(rail)).filter(j=>project(j.a,j.b)[0]>left-360&&project(j.a,j.b)[0]<right+360)
  drawPaths(c,rail.tracks(left-620,right+340),joints,snow)
}

const metal=[[3.3,'#513929',.6],[2.55,'#504941',-1.3],[2.15,'#aaa79a',-3.2],[1,'#fff5ce',-4.2]]
const dryBed=[[27,'#98703c',4],[27,'#d0ae76',1],[24,'#ecd098',0],[21,'#cfb177',0]]
const snowBed=[
  [32,'#879fb8',3.5],[32,'#cbdeef',1.7],[31,'#f6fcff',0],
  [28,'#545d6a',2.5],[27,'#6a7482',1.3],[25,'#939da8',0],[21,'#808894',0]
]

// Грани камней привязаны к шпалам, поэтому при прокрутке и переводе
// стрелки камни остаются на своих местах. На развилках ряд сначала общий.
function gravel(c,ties){
  const tones=['#535d68','#65707d','#a4aeba','#c2c9d1','#dce9f6','#f6fcff']
  const patches=tones.map(()=>[])
  for(const {frame:f,from,to} of ties){
    let seed=Math.imul(f.a*8039+Math.round(f.b*113)+71,2654435761)
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>12)/1048576
    for(const side of [-1,1]){
      const rim=side<0?from:to
      for(let i=0;i<5;i++){
        const snow=i===4
        if(snow&&rand()<.47)continue
        const b=rim+side*(snow?7+rand()*1.8:1+rand()*2.7)
        const a=snow?rand()*12-6:(i-1.5)*3.5+rand()*3-1.5
        const r=snow?1.5+rand()*2.3:1+rand()*1.1
        const points=[f.point(b-r*.68,a-r),f.point(b-r*.93,a+r*.45),
          f.point(b+r*.4,a+r),f.point(b+r*.72,a-r*.48)]
        if(snow)patches[rand()<.5?4:5].push(points)
        else{
          patches[rand()<.5?0:1].push(points)
          patches[rand()<.5?2:3].push([points[0],points[1],points[2],f.point(b,a)])
        }
      }
    }
    for(let i=0;i<4;i++){
      const b=from+3+rand()*(to-from-6),a=5.6+rand()*2,r=.75+rand()*1.2
      patches[Math.floor(rand()*4)].push([f.point(b-r,a),f.point(b+.7,a+r),f.point(b+r,a-.9)])
    }
  }
  for(const [i,batch] of patches.entries()){
    c.fillStyle=tones[i]
    c.beginPath()
    for(const points of batch){
      c.moveTo(points[0][0],points[0][1]+1)
      for(let n=1;n<points.length;n++)c.lineTo(points[n][0],points[n][1]+1)
      c.closePath()
    }
    c.fill()
  }
}

function drawPaths(c,paths,joints,snow){
  // Один слой сразу на всех ветвях, без снежного шва под крестовиной.
  for(const [width,col,depth] of snow?snowBed:dryBed){
    for(const {frames} of paths)strip(c,frames,0,width,col,depth)
  }
  const ties=sleepers(paths,joints)
  if(snow)gravel(c,ties)
  for(const timber of ties)crossTie(c,timber)
  const rails=fixedRails(paths,joints)
  for(const [width,col,y] of metal){
    for(const {frames,offset} of rails)strip(c,frames,offset,width,col,y)
  }
  for(const joint of joints)frog(c,joint)
}

function rim(c,points,width,col,dy=0){
  c.strokeStyle=col;c.lineWidth=width;c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y+dy)
  c.stroke()
}

function bolt(c,[x,y],r=1.65){
  c.fillStyle='#29252a'
  c.beginPath();c.ellipse(x,y,r,r*.85,0,0,Math.PI*2);c.fill()
  c.fillStyle='#fff1cb';c.fillRect(x-r*.45,y-r*.6,r*.76,r*.59)
}

// Контррельсы удерживают колесо напротив крестовины. Между усовиками — литое острие.
function frog(c,j){
  const center=j.center
  const ends=[]
  for(const arm of j.arms){
    const at=(u,d)=>arm.line.frame(arm.cross+j.dir*u).point(arm.side*d)
    // Загнутые концы контррельсов спускаются к подошве.
    const guard=[[-23,-4,.2],[-20,-5.7,.8],[-16,-6.5,1],[16,-6.5,1],[20,-5.7,.8],[23,-4,.2]]
    for(const [r,color,dy] of [[2,'#3a3028',-2.5],[1.25,'#7f786e',-3.4],[.55,'#fff2cb',-4.4]]){
      const edge=side=>guard.map(([u,v,t])=>{
        const [x,y]=at(u,v+side*r*t)
        return [x,y+dy*t]
      })
      shape(c,[...edge(-1),...edge(1).reverse()],color)
    }
    const wing=[at(-19,gauge/2),at(-9,gauge/2),at(0,gauge/2+4),at(9,gauge/2+7)]
    rim(c,wing,4,'#443931',-3)
    rim(c,wing,2.4,'#b5ae9c',-4)
    rim(c,wing,.8,'#fff5cd',-5)
    ends.push(at(12,gauge/2))
  }
  shape(c,[center,...ends],'#3e3835',-3.9)
  shape(c,[center,...ends],'#8a8173',-5)
  rim(c,[ends[0],center,ends[1]],1.3,'#fff0c9',-5.3)
}

// Перед передней осью остаются место под метельник и зазор до балки.
export {bufferFace}
function bufferFrame(rail,lane){
  const f=rail.line(lane).frame(rail.stop(lane)+bufferFace-4)
  return (a,b,z=0)=>{const [x,y]=f.point(b,a);return [x,y-z]}
}

export function drawBuffer(c,rail,lane,snow=false){
  const p=bufferFrame(rail,lane)
  shape(c,[p(-25,-17),p(3,-17),p(4,22),p(-20,22)],'#45220d59',2)
  for(const v of [-gauge/2,gauge/2]){
    const sole=[p(-24,v,2),p(3,v,2)]
    rim(c,sole,8,'#492e22');rim(c,sole,5,'#91532e')
    const brace=[p(-22,v,4),p(0,v,22),p(3,v,4)]
    rim(c,brace,7,'#43281a')
    rim(c,brace,5,'#9a5428',-1)
    rim(c,brace,2,'#f1b665',-2)
    if(snow)rim(c,brace.slice(0,2),2.3,'#f7faff',-4)
  }
}

export function drawBufferFront(c,rail,lane,snow=false){
  const p=bufferFrame(rail,lane)
  const beam=(a,b,w,z,h,side,cap)=>{
    const e=p(a,-b,z),g=p(a,b,z),d=p(a+w,b,z),k=p(a+w,-b,z)
    shape(c,[e,g,p(a,b,z-h),p(a,-b,z-h)],side)
    shape(c,[g,d,p(a+w,b,z-h),p(a,b,z-h)],'#4e2a19')
    shape(c,[e,g,d,k],cap)
    rim(c,[e,g,d],1,'#ffe1aa')
  }
  beam(-5,21,9,27,11,'#87351c',snow?'#dbe5f5':'#ffbc5b')
  if(snow){
    beam(-6,22,11,30,3,'#becfe4','#fbfdff')
    for(let k=-18;k<=18;k+=6){
      const [x,y]=p(-2,k,30)
      c.fillStyle='#f9fcff';c.beginPath()
      c.ellipse(x,y,6,2.8+Math.cos(k*.37),.32,0,Math.PI*2);c.fill()
    }
  }
  for(const [lo,hi,color] of [[-21,-13,'#ba2318'],[-13,-6,'#fff0ca'],[-6,6,'#c43119'],[6,13,'#fff0ca'],[13,21,'#ba2318']]){
    shape(c,[p(-5,lo,26),p(-5,hi,26),p(-5,hi,17),p(-5,lo,17)],color)
  }
  for(const v of [-gauge/2,gauge/2]){
    const post=[p(-6,v,4),p(-6,v,25)]
    rim(c,post,7,'#4e2c22')
    rim(c,post,5,'#a96a3c')
    rim(c,[p(-20,v,4),p(-6,v,18)],5,'#69361e')
    rim(c,[p(-20,v,5),p(-6,v,19)],2,'#d38d51')
    bolt(c,p(-6,v,22),2.2)
    bolt(c,p(-19,v,5))
  }
  shape(c,[p(-6,-5,19),p(-6,5,19),p(-6,5,25),p(-6,-5,25)],'#362e2b')
  for(const v of [-3,3])bolt(c,p(-6,v,22))
}

export function switchFoot(rail,key){
  const j=turnouts(rail)[key]
  return project(j.a,j.b+35)
}

// Стойка может перекрывать поезд, тяга под рельсами остаётся в слое пути.
export function drawStand(c,rail,key,state,position=state,points={}){
  const j=turnouts(rail)[key]
  const shift=2*position-1
  const p=(u,v,z)=>{const [x,y]=project(j.a+u,j.b+v);return [x,y-z]}
  c.save()
  const pivot=p(0,35,6)
  // У стойки собственная каменная тумба за пределами шпал.
  const plinth=z=>[p(-11,25,z),p(11,25,z),p(11,45,z),p(-11,45,z)]
  const cap=plinth(2.6),base=plinth(-2.4)
  shape(c,base,'#30293455',1.5)
  shape(c,[cap[0],cap[3],base[3],base[0]],'#615b5c')
  shape(c,[cap[3],cap[2],base[2],base[3]],'#857e75')
  shape(c,cap,'#c1beb0')
  rim(c,[cap[0],cap[3],cap[2]],1,'#ebe5d7')
  const plate=[p(-8,27,4),p(8,27,4),p(8,43,4),p(-8,43,4)]
  shape(c,plate,'#352523',1.4);shape(c,plate,'#635848')
  for(const u of [-6,6])bolt(c,p(u,38,4))
  const fork=[p(-7,35,6),p(0,35,22),p(7,35,6)]
  rim(c,fork,5,'#332525');rim(c,fork,2,'#968574',-1)
  const stick=p(13*shift,35,18)
  rim(c,[pivot,stick],3.8,'#2a2524');rim(c,[pivot,stick],1.5,'#f5ba57',-1)
  bolt(c,stick,3.6)
  c.fillStyle='#cc3518';c.beginPath();c.arc(stick[0],stick[1],2.45,0,Math.PI*2);c.fill()
  rim(c,[pivot,p(0,35,34)],4,'#35292b');rim(c,[pivot,p(0,35,34)],1.4,'#ffd372')
  const [x,y]=p(0,35,36)
  const {disk:label,color:fill}=switchTarget(rail.s,key,{...points,[key]:state})
  for(const [r,color,dy] of [[16,'#512d1b',1.3],[15,'#ffd478',0],[13.6,fill,0]]){
    c.fillStyle=color
    c.beginPath();c.arc(x,y+dy,r,0,Math.PI*2);c.fill()
  }
  c.font=label.length>1?'bold 14px Arial,sans-serif':'bold 21px Arial,sans-serif'
  c.fillStyle='#fff9dd'
  c.textAlign='center'
  c.textBaseline='middle'
  c.fillText(label,x,y+1)
  c.restore()
}

// Решение о маршруте уже принято. Перемещение железа занимает долю секунды.
export function drawSwitch(c,rail,key,state,position=state){
  const j=turnouts(rail)[key]
  const length=Math.min(rail.length*.16,Math.max(124,j.frog+36))
  const path=rail.segment(j.lanes[state],j.a,j.a+j.dir*length)
  const shift=2*position-1
  const p=v=>project(j.a,j.b+v)
  const travel=(j.arms[0].state?1:-1)*shift*2.6
  for(const rod of [[p(-7.4+travel),p(7.4+travel)],[p(14.5),p(33+travel)]]){
    rim(c,rod,3,'#2d2823');rim(c,rod,1.2,'#f6c767',-1)
  }
  for(const arm of j.arms){
    const points=blade(j,arm,position)
    for(const [layer,[r,color,y]] of metal.entries()){
      // Один и тот же кончик на экране для головки, боковины и основания.
      const edge=side=>points.map(({frame,width,offset},i)=>{
        const [x,h]=frame.point(offset+side*width*r/2.15)
        return [x,h-(y+4.2)*(1-smooth(i/5))]
      })
      const lo=edge(-1),hi=edge(1)
      // Верхняя грань в проекции накрывает торец более низкой грани в стыке.
      for(let d=2;d<=layer*4;d+=2){
        const frame=arm.line.frame(arm.heel+j.dir*d)
        lo.push(frame.point(points.at(-1).offset-r))
        hi.push(frame.point(points.at(-1).offset+r))
      }
      shape(c,[...lo,...hi.reverse()],color,y)
    }
  }
  for(const [w,col,dy] of [[3.3,'#9c510da0',-2.4],[2.6,'#ffad0fe0',-3],[1.06,'#fff99e',-4]]){
    const edge=side=>path.map((frame,i)=>{
      const remaining=path.length-1-i
      const taper=remaining<=3?remaining*.6:Math.min(1,.16+i*.4)
      return frame.point(side*w*taper)
    })
    shape(c,[...edge(-1),...edge(1).reverse()],col,dy)
  }
}
