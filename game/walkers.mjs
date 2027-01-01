import {project,clamp} from './railway.mjs'

// Нулевой кадр обращён к зрителю. Соседние столбцы отличаются на 45°
// на плоскости макета. Угол на экране уже сокращён проекцией.
export const heading=(da,db)=>(8+Math.round(Math.atan2(da+db,db-da)*4/Math.PI))%8
export function turnToward(from,to,t){
  const delta=(to-from+12)%8-4
  return (8+from+Math.sign(delta)*Math.round(Math.abs(delta)*clamp(t)))%8
}

// На поворот и остановку уходят отдельные фазы. За это время фигура
// меняет направление, но её опора и счётчик шагов остаются на месте.
export function promenade(points,speed){
  const parts=[]
  let length=0,duration=0
  const face=i=>{
    const [a,b]=points[i],[x,y]=points[(i+1)%points.length]
    return heading(x-a,y-b)
  }
  for(const [i,[a,b,wait=0]] of points.entries()){
    const [x,y]=points[(i+1)%points.length]
    const da=x-a,db=y-b,d=Math.hypot(da,db)
    const from=face((i+points.length-1)%points.length),to=face(i)
    const pivot=Math.abs((to-from+12)%8-4)*.115
    const start=duration+wait,walk=start+pivot
    duration=walk+d/speed
    parts.push({a,b,from,to,start,walk,end:duration,da,db,d,length})
    length+=d
  }
  return time=>{
    const t=time%duration
    const p=parts.find(p=>t<p.end)
    const dt=t-p.walk
    const distance=Math.max(0,dt)*speed
    const f=distance/p.d
    return {a:p.a+p.da*f,b:p.b+p.db*f,distance:p.length+distance,
      direction:dt>=0?p.to:turnToward(p.from,p.to,(t-p.start)/(p.walk-p.start)),walking:dt>=0}
  }
}

// Положение относительно упора и края настила. Зона высадки остаётся
// свободной при любом смещении здания, в том числе у длинных экспрессов.
const routes=[
  [10,41,21,[[-6,-11,.7],[43,-11],[57,-25,.5],[43,-25],[31,-13],[16,-13],[5,-24],[-6,-24]]],
  [12,39,18,[[-13,-73],[-13,-59],[-1,-47],[8,-47,1.9],[8,-64],[-1,-73,.6]]],
  [13,37,16,[[227,-67,.6],[227,-58],[217,-48,1.55],[217,-63],[227,-73,.45]]],
  [15,45,17,[[195,-11,.5],[228,-11],[238,-21,.6],[228,-31],[209,-31],[195,-17]]]
].map(([id,size,speed,points])=>({id,size,move:promenade(points,speed)}))

export function platformCast(deck,time,greeting=0,reduced=false){
  return routes.map(({id,size,move})=>{
    const pose=move(reduced?0:time)
    if(id===15 && greeting>0)pose.direction=turnToward(pose.direction,1,greeting)
    if(reduced)pose.walking=false
    return {...pose,id,size,a:pose.a+deck.stop,b:pose.b+deck.outer}
  })
}

export function walkFrame({distance,walking,direction},size){
  const stride=distance/(size*.49)
  const phase=walking?Math.floor(stride*4)%4:0
  return {col:direction,row:[0,1,0,2][phase],lift:walking?size*.022*Math.sin(2*Math.PI*stride)**2:0}
}

function flag(c,direction,time,signal){
  const x=[.19,.22,.16,.12,-.17,-.22,-.19,-.12][direction]
  const sign=x<0?-1:1
  c.save()
  c.translate(x,-.36)
  c.scale(sign,1)
  c.rotate(1.18-signal*(.85+.57*Math.sin(time*7)))
  c.lineCap='round'
  c.strokeStyle='#6b3214';c.lineWidth=.042
  c.beginPath();c.moveTo(0,.06);c.lineTo(0,-.46);c.stroke()
  c.strokeStyle='#f5be55';c.lineWidth=.016;c.stroke()
  c.beginPath();c.moveTo(0,-.46)
  const flutter=.035*Math.sin(time*5)
  c.bezierCurveTo(.13,-.51,.17,-.41,.31,-.46+flutter)
  c.lineTo(.31,-.25+flutter)
  c.bezierCurveTo(.17,-.2,.12,-.29,0,-.25)
  c.closePath();c.fillStyle='#e82e17';c.fill();c.strokeStyle='#9a2815';c.stroke()
  c.restore()
}

export function drawWalker(c,sheet,id,p,size,time=0,signal=0){
  if(!sheet)return
  const {col,row,lift}=walkFrame(p,size)
  const [x,y]=project(p.a,p.b)
  const cell=sheet.width/8
  c.save()
  c.translate(x,y-(p.z??0))
  c.fillStyle='#3b200e42'
  c.beginPath();c.ellipse(0,0,size*.25,size*.09,-.22,0,Math.PI*2);c.fill()
  c.translate(0,-lift)
  c.scale(size,size)
  c.drawImage(sheet,col*cell,((id-10)*3+row)*cell,cell,cell,-.5,-.94,1,1)
  if(id===15)flag(c,col,time,signal)
  c.restore()
}
