// Координаты шарниров заданы в ячейке 360×360. Ось X вдоль дороги даёт уклон 1:2.
const unit=360
const turn=2*Math.PI
const layers={}
const pieces={
  8:{
    cart:'M140 0H360V165L308 155L286 188L249 182L229 196L212 225L158 221Z',
    body:'M40 218L80 161L112 148L139 91L179 127L209 163V213L183 213Q157 223 137 219L103 249Q52 262 40 218',
    head:'M0 0H113L108 179Q101 225 53 234L0 218Z',
    shaft:'M113 201L221 183V205L111 226Z',
    hoof:'M80 278Q99 285 121 279L124 327L75 331Z'
  },
  9:{
    truck:'M0 0H360V200L350 198Q302 156 266 253L209 280L194 274Q174 205 107 273L103 298L28 278L25 233L0 230Z'
  }
}

// Маски ImageGen-атласа готовятся один раз. В кадре сегменты только поворачиваются
// вокруг своих шарниров или переносятся целиком, без растяжения изображения.
export async function loadActors(source){
  if(layers[8])return
  if(!source){
    source=new Image()
    source.src=new URL('../assets/town.webp',import.meta.url)
    await source.decode()
  }
  const tile=source.width/4
  for(const [id,paths] of Object.entries(pieces)){
    layers[id]={}
    for(const [name,outline] of Object.entries(paths)){
      const part=document.createElement('canvas')
      part.width=part.height=tile
      const ctx=part.getContext('2d')
      ctx.scale(tile/unit,tile/unit)
      ctx.clip(new Path2D(outline))
      ctx.drawImage(source,id%4*tile,Math.floor(id/4)*tile,tile,tile,0,0,unit,unit)
      layers[id][name]=part
    }
  }
}

function drawPart(c,part,x=0,y=0,angle=0){
  if(!angle){
    c.drawImage(part,0,0,unit,unit)
    return
  }
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.drawImage(part,-x,-y,unit,unit)
  c.restore()
}

// На опоре смещение ступни компенсирует движение корпуса с той же скоростью.
// На переносе нога описывает дугу и на мгновение обгоняет тело.
export function stepPose(distance,stride,offset,stance,lift){
  const cycle=distance/stride+offset
  const phase=cycle-Math.floor(cycle)
  if(phase<=stance)return {forward:stride*(stance/2-phase),up:0}
  const t=(phase-stance)/(1-stance)
  return {forward:stride*(stance/2-phase+t*t*(3-2*t)),up:lift*Math.sin(Math.PI*t)**2}
}

// Радиус вдоль оси X уже сокращён проекцией. Длина дуги качения равна пути.
export function wheelAngle(distance,radiusX){
  return -distance/radiusX
}

function oval(c,x,y,rx,ry,color,tilt=0){
  c.fillStyle=color
  c.beginPath()
  c.ellipse(x,y,rx,ry,tilt,0,turn)
  c.fill()
}

function segment(c,a,b,width,shade,color){
  c.lineCap='round'
  c.lineWidth=width
  c.beginPath()
  c.moveTo(...a)
  c.lineTo(...b)
  const dx=b[0]-a[0],dy=b[1]-a[1]
  const k=.5*width/(Math.hypot(dx,dy)||1)
  const enamel=c.createLinearGradient(a[0]-k*dy,a[1]+k*dx,a[0]+k*dy,a[1]-k*dx)
  enamel.addColorStop(0,shade)
  enamel.addColorStop(.36,color)
  enamel.addColorStop(.63,color)
  enamel.addColorStop(1,shade)
  c.strokeStyle=enamel
  c.stroke()
}

function wheel(c,x,y,rx,distance,far=false){
  c.save()
  c.translate(x,y)
  // Наклон продольной оси и вертикаль колеса в одной изометрической проекции.
  c.transform(rx,-rx/2,0,rx*Math.sqrt(1.5),0,0)
  oval(c,-.21,-.1,1,1,'#422719')
  oval(c,0,0,1,1,far?'#39221b':'#60301e')
  if(!far){
    oval(c,0,0,.88,.88,'#e49548')
    oval(c,0,0,.81,.81,'#852416')
    oval(c,0,0,.68,.68,'#401d19')
    c.save()
    c.rotate(wheelAngle(distance,rx))
    for(let i=0;i<6;i++){
      c.fillStyle='#a9341c'
      c.fillRect(-.11,.1,.22,.68)
      c.fillStyle=i===0?'#ffcf71':'#eb6033'
      c.fillRect(-.07,.14,.14,.6)
      c.rotate(turn/6)
    }
    c.restore()
    oval(c,0,0,.32,.32,'#883918')
    oval(c,0,0,.24,.24,'#ffd575')
    oval(c,-.06,-.09,.09,.09,'#fff4c4')
    c.strokeStyle='#ffe6ac77'
    c.lineWidth=.09
    c.beginPath()
    c.arc(0,0,.97,3.3,4.68)
    c.stroke()
  }
  c.restore()
}

function truck(c,distance){
  wheel(c,41,258,34,distance,true)
  oval(c,150,271,48,36,'#122936',-.25)
  oval(c,303,205,43,37,'#122936',-.25)
  drawPart(c,layers[9].truck)
  wheel(c,155,300,37,distance)
  wheel(c,313,221,37,distance)
}

function horseLeg(c,x,y,phase,near,hind,distance,bob,walking){
  const {forward,up}=walking?stepPose(distance,116,phase,.59,31):{forward:0,up:0}
  const floor=(near?370:330)-x/2
  const dx=x-forward
  const dy=floor+forward/2-up
  const knee=[x-forward*.42+(hind?1:-1)*(4+.56*up),y+bob+(floor-y)*.42+forward*.21-up*.49]
  const ankle=[dx+4,dy-29]
  const light=near?'#d87931':'#a75725'
  const dark=near?'#803414':'#5c2912'
  oval(c,dx,dy+up,23,7,'#40201044',-.26)
  segment(c,[x,y+bob],knee,near?32:28,dark,light)
  segment(c,knee,ankle,near?25:22,dark,light)
  c.save()
  c.translate(dx,dy)
  c.rotate(-up*.009)
  c.drawImage(layers[8].hoof,-93,-292,324,324)
  c.restore()
}

function horse(c,distance,walking){
  const parts=layers[8]
  const bob=walking?3*Math.sin(turn*2*distance/116):0
  // Четыре разнесённых удара копыт. Ближнее и дальнее плечи в противофазе.
  horseLeg(c,139,199,.5,false,true,distance,bob,walking)
  horseLeg(c,58,220,.25,false,false,distance,bob,walking)
  segment(c,[204,217],[323,157],26,'#441e0e','#774220')
  drawPart(c,parts.cart)
  wheel(c,260,210,25,distance)
  wheel(c,330,175,25,distance)
  horseLeg(c,177,201,0,true,true,distance,bob,walking)
  horseLeg(c,102,227,.75,true,false,distance,bob,walking)
  c.save()
  c.translate(0,bob)
  drawPart(c,parts.body)
  drawPart(c,parts.head,96,203,walking?.075*Math.cos(turn*2*distance/116):0)
  c.restore()
  drawPart(c,parts.shaft,207,198,-bob/90)
}

export function drawVehicle(c,index,x,y,size,distance=0,walking=true){
  if(!layers[index] || !(size>0))return
  const scale=size/unit
  const path=distance/scale
  c.save()
  c.translate(x,y)
  c.scale(scale,scale)
  c.translate(-180,index===8?-250:-283)
  if(index===8)horse(c,path,walking)
  else truck(c,path)
  c.restore()
}
