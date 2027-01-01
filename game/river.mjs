import {project,crossX} from './railway.mjs'

// u идёт вдоль оси a, отложенной от начала прямого русла. Радиус измерен по b.
const radius=90,center=290
function section(u,id){
  const t=u+id*107
  const main=(t-768)/86,branch=t/149+id
  const curve=Math.cos(main)
  const bend=6-41*curve+15*Math.sin(branch)
  const half=radius+6*Math.sin((t+80)/84)+2*Math.cos(t/31)
  const slope=41/86*Math.sin(main)+15/149*Math.cos(branch)
  const widening=6/84*Math.cos((t+80)/84)-2/31*Math.sin(t/31)
  return {t,curve,bend,half,slope,widening}
}

// Декор и судно заданы по экранной x. Находим сечение русла, где x = a + crossX·b.
export function riverOffset(x,stationId,side=1){
  const target=x-crossX*side*radius
  let u=target
  // На крутом участке начинаем со средней линии и держимся в границах
  // сечения. У обоих берегов x монотонно растёт с u.
  let lo=target-90,hi=target+90
  for(let i=0;i<12;i++){
    const {bend,half,slope,widening}=section(u,stationId)
    const delta=u+crossX*(bend+side*half)-x
    if(Math.abs(delta)<1e-10)break
    if(delta<0)lo=u
    else hi=u
    const next=u-delta/(1+crossX*(slope+side*widening))
    u=next<lo||next>hi?(lo+hi)/2:next
  }
  return (target-u)/crossX
}

export function riverPose(x,road,stationId){
  const bend=riverOffset(x,stationId,0)
  const {slope}=section(x-crossX*bend,stationId)
  return {x,y:road+center+bend-x/2,angle:Math.atan2((1-crossX/2)*slope-.5,1+crossX*slope)}
}

// Поперечный сход с улицы к воде идёт при постоянной a. Здесь не нужно
// искать сечение по экранной x, как для объектов, привязанных к виду.
export function bankAt(a,road,id,side){
  const base=road+center
  const {bend,half}=section(a+crossX*base,id)
  return base+bend+side*half
}

// Судно идёт по u, поэтому на крутом изгибе оно не ускоряется из-за проекции.
// Узкие лодки могут повторять русло точнее, длинным корпусам нужен плавный курс.
export function channelPose(u,river,id,lane,curve){
  const {bend,slope}=section(u,id)
  const base=river+center
  const [x,y]=project(u-crossX*base,base+curve*bend+lane)
  const [dx,dy]=project(1,curve*slope)
  return {x,y,angle:Math.atan2(dy,dx),heading:Math.atan(curve*slope)}
}

function pebble(c,x,y,r){
  for(const [dx,dy,size,color] of [[.2,.25,1.14,'#5f744372'],[0,0,1,'#af8d5f'],[-.12,-.18,.86,'#ebd6a7'],[-.32,-.3,.44,'#fff0bd']]){
    c.beginPath()
    c.ellipse(x+dx*r,y+dy*r,r*size,r*size*.52,0,0,Math.PI*2)
    c.fillStyle=color
    c.fill()
  }
}

// Переход от тёплой мелководной полосы к бирюзе глубокой части.
// Слои повторяют обе линии берега, поэтому глубина следует каждому изгибу.
const water=[
  [17,2,0,'#8fa94d'],[12,2,0,'#c09c52'],[10,2,0,'#f1d286'],
  [3,.6,0,'#fbe7a7'],[0,0,0,'#70ba9f'],[-1.5,0,0,'#afe5c6']
]
for(let i=0;i<=24;i++){
  const f=i/24,t=1-(1-f)**2
  water.push([-3-f*57,0,f*5,
    'rgb('+[124-95*t,222-67*t,202-23*t].map(Math.round).join(',')+')'])
}

const ice=[[14,2,0,'#eef1fa'],[11,1,0,'#fefeff'],[5,1,0,'#c4d5e8'],[3,.6,0,'#eaf6ff'],[0,0,0,null]]

export function drawRiver(c,left,right,road,stationId,frozen=null){
  const base=road+center
  const frames=[]
  // Сетка привязана к столу, чтобы изгибы и галька не ползли при прокрутке.
  for(let u=Math.floor((left-240)/8)*8;u<=right+250;u+=8){
    const {t,curve,bend,half,slope}=section(u,stationId)
    const a=u-crossX*base,b=base+bend
    const sand=Math.cos(t/23)+.7*Math.sin(t/7)
    const shoal=-curve+.5*Math.sin(t/19)
    frames.push({u,a,b,half,slope,sand,shoal})
  }
  c.save()
  // Островки отмели шире на внутреннем берегу поворота.
  for(const [margin,grain,shelf,color] of frozen?ice:water){
    c.beginPath()
    for(const side of [-1,1]){
      for(let i=0;i<frames.length;i++){
        const f=frames[side<0?i:frames.length-1-i]
        const v=side*(f.half+margin+grain*f.sand)+shelf*f.shoal
        c.lineTo(...project(f.a,f.b+v))
      }
    }
    c.closePath()
    c.fillStyle=color??c.createPattern(frozen,'repeat')
    c.fill()
  }
  if(frozen){c.restore();return}
  for(const {u,a,b,half,slope} of frames){
    const random=k=>Math.abs(Math.sin(u*.473+stationId+k*2.17)*2381)%1
    if(random(7)<.2){
      const side=random(4)>.6?1:-1
      const edge=b+side*half
      pebble(c,...project(a,edge+side*6),2+random(2)*2.5)
      pebble(c,...project(a+7,edge+side*6+7*slope),1.8)
    }
  }
  c.restore()
}

// Всплески следуют изгибу берега. Каждая волна проходит от глубины к отмели.
export function drawWaves(c,left,right,road,id,time,reduced){
  if(reduced)return
  c.save()
  c.lineCap='round'
  for(const side of [-1,1])for(let k=Math.floor((left-250)/103);k*103<right+225;k++){
    const u=k*103+side*39
    const t=(time*.56+k*.327+id+side*.25+500)%1
    const energy=Math.sin(t*Math.PI)
    c.globalAlpha=energy*.79
    for(let row=0;row<2;row++){
      const reach=14+8*energy-row*6
      c.beginPath()
      for(let j=-6;j<=6;j++){
        const pos=u+j*reach/6+12*t+row*6
        const {bend,half}=section(pos,id)
        const dist=3+16*(1-t)+j*j*.105+row*6+Math.sin(j*1.25+t*5)*.88
        c.lineTo(...project(pos-crossX*(road+center),road+center+bend+side*(half-dist)))
      }
      c.lineWidth=(row?.8:1.85)*energy
      c.strokeStyle=row?'#ddffff':'#fffbe9'
      c.stroke()
    }
  }
  c.restore()
}
