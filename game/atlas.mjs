import {portrait} from './consist.mjs'
import {drawSteam,loadSteam} from './steam.mjs'

// Координаты карты 3:2. Названия и порядок берём из кампании.
// В восточном узле оставляем место для десяти номеров даже на узком экране.
export const locations=[[129,43],[128,40],[126,43.5],[10,40.8],[45,53],
  [104,29],[89,48],[140,28],[128,51],[133,35]]
export const pins=[[117.5,47],[120,31],[103,51],locations[3],locations[4],locations[5],
  locations[6],[138,21],[120,63],[136,39]]

// Пара контрольных точек, затем промежуточная остановка кривой.
// Конечная точка каждого перегона задаётся самой станцией.
const curves=[
  '114 43 120 41 119 37 S118 34',
  '113 32 116 37 110 39 S110 46',
  '100 42 95 42 90 39 S77 24 70 28 S65 34 57 30 S45 21 40 26 S35 34 29 31 S19 27 16 34 S14 42',
  '9 47 18 45 21 50 S25 59 30 55 S41 47',
  '49 59 52 52 56 53 S62 58 67 51 S66 42 72 41 S76 32 83 32 S96 46',
  '110 37 104 39 100 40 S96 47',
  '95 52 93 59 101 59 S112 54 117 55 S124.5 50 124.5 47 S127 43 125 38 S126 28',
  '137 28 131 26 130 32 S128 39 129 43 S128 49 126 54 S118 56',
  '127 61 129 58 131 53 S130 44'
]
export function leg(index){
  return `M${pins[index]} C${curves[index]} ${pins[index+1]}`
}
export function routes(unlocked,selected=0){
  const [x,y]=locations[selected]
  return `<svg viewBox="0 0 150 100" aria-hidden="true">
  ${curves.map((_,i)=>{
    const path=leg(i)
    return `<g class="${i>=unlocked?'future':'open'}"><path class="road" d="${path}"/><path class="ink" data-leg="${i}" d="${path}"/></g>`
  }).reverse().join('')}
  <path class="leader" d="M${pins[selected]} L${x},${y}"/><circle cx="${x}" cy="${y}" r=".96"/>
  </svg>`
}

export function signposts(map){
  for(const path of map.querySelectorAll('.ink')){
    const length=path.getTotalLength()
    const count=Math.ceil(length/40)
    for(let i=0;i<count;i++){
      const k=length*(i+.5)/count
      const p=path.getPointAtLength(k),a=path.getPointAtLength(k-1),b=path.getPointAtLength(k+1)
      const angle=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI
      const arrow=document.createElementNS(path.namespaceURI,'polygon')
      arrow.setAttribute('points','-1.3,-1.1 1.55,0 -1.3,1.1 -.8,0')
      arrow.setAttribute('transform',`translate(${p.x} ${p.y}) rotate(${angle})`)
      path.after(arrow)
    }
  }
}

// Высота и смещение трубы в каждой ячейке engines.webp.
const chimneys=Array.from({length:8},(_,id)=>portrait(id).mouth)
const clamp=t=>Math.max(0,Math.min(1,t))

// Поворот от касательной ограничен, чтобы фишка оставалась на колёсах.
// Дым привязан к той же точке поворота, что и корпус.
export function pose(x,y,dx,dy,flip,size,model,distance){
  const tilt=flip*(.46-Math.atan2(dy,Math.abs(dx)))
  const angle=Math.max(-.74,Math.min(.74,tilt*.67))
  const lift=size*(.27+.012*Math.sin(distance*8/size))
  const [u,v]=chimneys[model]
  const a=(u-.5)*size*flip,b=(v-.5)*size-lift
  const cos=Math.cos(angle),sin=Math.sin(angle)
  return {x,y,angle,flip,lift,outlet:[x+a*cos-b*sin,y+a*sin+b*cos]}
}

export async function travel(map,from,to,model){
  if(Math.abs(to-from)!==1||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const engine=new Image()
  engine.src=new URL('../assets/engines.webp',import.meta.url)
  try{await Promise.all([engine.decode(),loadSteam()])}catch{return}
  if(!map.isConnected)return
  const path=map.querySelector(`[data-leg="${Math.min(from,to)}"]`)
  const length=path.getTotalLength()
  const duration=Math.min(4.8,1.9+length*.028)
  const flip=pins[to][0]>pins[from][0]?-1:1
  const size=150*map.querySelector('.pin').getBoundingClientRect().width/map.clientWidth
  const canvas=document.createElement('canvas')
  canvas.className='trip'
  canvas.setAttribute('aria-hidden','true')
  canvas.width=Math.round(map.clientWidth*Math.min(1.5,devicePixelRatio))
  canvas.height=Math.round(canvas.width/1.5)
  map.append(canvas)
  const c=canvas.getContext('2d')
  c.imageSmoothingQuality='high'
  c.scale(canvas.width/150,canvas.height/100)
  const cell=engine.width/3
  // Таблица отсчётов строится один раз. У шлейфа и колёс общая длина пути.
  const n=Math.ceil(length*4)
  const samples=Array.from({length:n+1},(_,i)=>path.getPointAtLength(length*(to>from?i:n-i)/n))
  function at(t){
    const progress=clamp(t/duration)
    const k=(progress-.064*Math.sin(progress*2*Math.PI))*n
    const i=Math.min(n-1,Math.floor(k))
    const a=samples[i],b=samples[i+1]
    const p=samples[Math.max(0,i-5)],q=samples[Math.min(n,i+6)]
    return pose(a.x+(b.x-a.x)*(k-i),a.y+(b.y-a.y)*(k-i),q.x-p.x,q.y-p.y,flip,size,model,length*k/n)
  }
  let start
  function animate(now){
    start??=now
    const t=(now-start)/1000
    if(!canvas.isConnected||t>=duration){canvas.remove();return}
    c.clearRect(0,0,150,100)
    c.globalAlpha=clamp(Math.min(t,duration-t)/.25)
    const {x,y,angle,lift}=at(t)
    drawSteam(c,age=>age>t?null:at(t-age).outlet,t,size*.98,model,false)
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.scale(flip,1)
    c.fillStyle='#47220ba8'
    c.beginPath()
    c.ellipse(0,0,size*.45,size*.10,-.36,0,2*Math.PI)
    c.fill()
    c.drawImage(engine,model%3*cell,Math.floor(model/3)*cell,cell,cell,-size/2,-size/2-lift,size,size)
    c.restore()
    requestAnimationFrame(animate)
  }
  requestAnimationFrame(animate)
}
