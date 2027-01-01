import {crossX,project,smooth} from './railway.mjs'
import {support} from './depth.mjs'
import {drawWalker} from './walkers.mjs'
import {drawMotorcar} from './motorcars.mjs'
import {drawVehicle} from './actors.mjs'

// Время смены останавливает и свет, и колёса. Соседние кварталы загораются
// последовательно, оба плафона на одной стойке светят вместе.
export function lampLevel(a,b,time){
  const delay=3+2*Math.sin(a/530+b/210)
  const phase=time%48-delay
  return smooth(phase/3)*(1-smooth((phase-21)/4))
}

function glow(c,x,y,r,level){
  c.save()
  c.globalAlpha*=level
  const light=c.createRadialGradient(x,y,0,x,y,r)
  light.addColorStop(0,'#fff9b9')
  light.addColorStop(.42,'#ffd66295')
  light.addColorStop(1,'#ffc25300')
  c.fillStyle=light
  c.fillRect(x-r,y-r,r*2,r*2)
  c.restore()
}

function lamp(c,x,y,level){
  c.translate(x,y)
  const box=(u,v,w,h,color)=>{c.fillStyle=color;c.fillRect(u,v,w,h)}
  const iron='#263d3c'
  c.beginPath();c.ellipse(3,1,10,3,-.36,0,Math.PI*2)
  c.fillStyle='#542c144a';c.fill()
  box(-5,-4,10,6,iron)
  box(-3,-13,6,12,iron)
  box(-2,-52,4,51,iron)
  box(-1.3,-46,1.1,40,'#859486')
  for(const dy of [-48,-14,-5])box(-3,dy,6,2,'#e6ae51')
  c.lineCap='round'
  for(const dir of [-1,1]){
    const u=dir*10,v=-43-u/2
    c.beginPath();c.moveTo(0,-36);c.quadraticCurveTo(u,-36-u/2,u,v)
    c.strokeStyle=iron;c.lineWidth=3.3;c.stroke()
    box(u-3,v-3,6,3,iron)
    c.beginPath();c.arc(u,v-7,5.4,0,Math.PI*2)
    c.fillStyle='#afc5c4';c.fill();c.strokeStyle=iron;c.lineWidth=1.6;c.stroke()
    if(level){
      c.save()
      c.globalAlpha*=level
      c.fillStyle='#ffdf7b';c.fill()
      c.restore()
      glow(c,u,v-7,19,level*.87)
    }
    c.beginPath();c.arc(u-1.2,v-8,3,0,Math.PI*2)
    c.fillStyle=level>.02?'#fffde5':'#e1eeee';c.fill()
    box(u-4,v-13,8,2,iron)
    box(u-1,v-15,2,2,iron)
  }
}

function bench(c,x,y){
  c.translate(x,y)
  c.transform(1,-.5,0,1,0,0)
  c.fillStyle='#57391d58';c.fillRect(-18,-3,40,8)
  c.fillStyle='#314948'
  for(const dx of [-15,13]){
    c.fillRect(dx-4,-22,3,21)
    c.fillRect(dx+4,-6,3,10)
  }
  for(const [u,v] of [[-3,-21],[-3,-16],[-3,-11],[2,-7]]){
    c.fillStyle='#783e20';c.fillRect(u-20,v,40,4.5)
    c.fillStyle='#db7a33';c.fillRect(u-20,v,40,3)
    c.fillStyle='#ffcc74';c.fillRect(u-20,v,40,1)
  }
}

function railing(c,x,y,dx,dy){
  c.transform(dx/72,dy/72,0,1,x,y)
  c.fillStyle='#51302040';c.fillRect(0,-1,72,6)
  c.fillStyle='#77604b';c.fillRect(0,-5,72.5,6)
  c.fillStyle='#ffde9c';c.fillRect(0,-6,72.5,2)
  c.fillStyle='#3b4840'
  c.fillRect(0,-14,72.5,2)
  for(let u=6;u<72;u+=6)c.fillRect(u,-15,1.4,10)
  c.fillStyle='#76503c';c.fillRect(-4,-18,8,19)
  c.fillStyle='#bb7850';c.fillRect(-2,-18,6,18)
  c.fillStyle='#ffda95';c.fillRect(-5,-19,10,3)
}

// Номер машины продолжает расти за границей экрана. При возвращении
// камеры на прежнее место проекция и фаза колёс определяются временем смены.
export function trafficAt(lanes,left,right,time){
  const result=[]
  for(const {axis,dir,speed,lane,period,offset,vehicle} of lanes){
    const distance=time*speed
    const phase=offset+(dir==='SW'?-distance:distance)
    const start=Math.floor((left-crossX*axis(left)-phase-240)/period)
    for(let n=start;;n++){
      const a=n*period+phase,b=axis(a)+lane
      const [x,y]=project(a,b)
      if(x>right+100)break
      if(x<left-100)continue
      const slope=(axis(a+24)-axis(a-24))/48
      result.push({a,b,x,y,dir,vehicle,distance,angle:Math.atan(slope)})
    }
  }
  return result
}

// У стоянки скорость меняется линейно. Оставляем свободный интервал
// между отъездом и встречным рейсом, чтобы не разворачивать кузов на месте.
export function sideTraffic(street,time){
  const {a,b,side,depart,arrive}=street
  const entering=time>=(depart+arrive)/2
  const t=Math.max(0,entering?arrive-time:time-depart)
  const distance=45*(t<2?t*t/4:t-1)
  if(distance>730)return null
  const dir=(entering?-side:side)>0?'SE':'NW'
  return {a,b:b+side*distance,dir,distance:entering?-distance:distance}
}

export function streetLife(c,art,scene,time,reduced,center,half,visible,enqueue){
  const t=reduced?0:time
  for(const {move,offset,id,size} of scene.pedestrians){
    const p=move(t+offset)
    const xy=project(p.a,p.b)
    if(!visible(...xy,size))continue
    if(reduced)p.walking=false
    enqueue(support(xy,4,4,size),()=>drawWalker(c,art.walkers,id,p,size,t))
  }
  for(const street of scene.sideStreets??[]){
    const car=sideTraffic(street,t)
    if(!car)continue
    const [x,y]=project(car.a,car.b)
    if(visible(x,y,76))enqueue(support([x,y],25,14,56,Math.PI/2),
      ()=>drawMotorcar(c,art.motorcars,car.dir,x,y,69,car.distance))
  }
  for(const {a,b,kind,end} of scene.furniture){
    const [x,y]=project(a,b)
    if(!visible(x,y,75))continue
    if(kind==='rail'){
      const [dx,dy]=project(72,end-b)
      enqueue(support([x+dx/2,y+dy/2],36,2,20,Math.atan2(end-b,72)),()=>railing(c,x,y,dx,dy))
    }else if(kind==='lamp'){
      const level=lampLevel(a,b,t)
      if(level&&c){
        // Рисуем свет на тротуаре до проходящих по нему людей.
        c.save()
        c.transform(1,-.5,crossX,1-crossX/2,x,y)
        glow(c,0,0,27,level*.6)
        c.restore()
      }
      enqueue(support([x,y],4,4,65),()=>lamp(c,x,y,level))
    }else enqueue(support([x,y],20,5,30),()=>bench(c,x,y))
  }
  for(const {x,y,vehicle,dir,distance,angle} of trafficAt(scene.lanes,center-half,center+half,t)){
    if(!visible(x,y,106))continue
    enqueue(support([x,y],vehicle?42:26,15,77,angle),()=>{
      c.translate(x,y)
      // Лёгкий изгиб проспекта. Оси колёс следуют касательной.
      const [dx,dy]=project(Math.cos(angle),Math.sin(angle))
      c.rotate(Math.atan2(dy,dx)+Math.atan(.5))
      if(vehicle){
        c.beginPath();c.ellipse(1,0,39,14,-.38,0,Math.PI*2)
        c.fillStyle='#48280f45';c.fill()
        drawVehicle(c,vehicle,0,0,vehicle===8?100:84,distance,!reduced)
      }else drawMotorcar(c,art.motorcars,dir,0,0,70,distance)
    })
  }
}
