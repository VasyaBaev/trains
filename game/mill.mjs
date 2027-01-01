import {facade} from './station.mjs'

// Маска колеса regions[0] в ячейке 360×360 огибает каменную опору и куст.
let cutout
const turn=Math.PI*2
const vertical=Math.sqrt(1.5)

function lacquer(c,x,y,xx,yy,colors){
  const paint=c.createLinearGradient(x,y,xx,yy)
  colors.forEach((color,i)=>paint.addColorStop(i/(colors.length-1),color))
  return paint
}

function face(c,x,y){
  c.translate(x,y)
  c.transform(1,-.5,0,vertical,0,0)
}

function disk(c,r,paint){
  c.beginPath()
  c.arc(0,0,r,0,turn)
  c.fillStyle=paint
  c.fill()
}

function paddle(c,angle,paints){
  const x=Math.cos(angle),y=Math.sin(angle)
  // Боковые грани каждой лопасти соединяют два обода по оси 2:1.
  const point=(r,d,t)=>c.lineTo(310+r*x-t*y-d,242+r*(vertical*y-x/2)+t*(vertical*x+y/2)-d/2)
  c.beginPath()
  point(31,36,0);point(44,36,0);point(44,0,0);point(31,0,0)
  c.fillStyle=paints.side
  c.fill()
  c.beginPath()
  point(44,36,-3);point(44,36,3);point(44,0,3);point(44,0,-3)
  c.fillStyle=paints.top
  c.fill()
  c.beginPath()
  point(44,36,2.4);point(44,0,2.4)
  c.strokeStyle=paints.edge
  c.lineWidth=1.2
  c.stroke()
}

export function drawMillWheel(c,x,y,size,time,reduced){
  if(!(size>0))return
  const angle=reduced?0:time*turn/8
  c.save()
  c.translate(x-size/2,y-size*.83)
  c.scale(size/360,size/360)
  cutout??=new Path2D('M224 274C216 222 255 159 294 168L327 178C364 185 363 243 342 281L334 247Q332 244 325 245L301 253Q298 254 298 259L286 306L262 303Q258 284 235 273Z')
  c.clip(cutout)
  c.fillStyle='#59110c'
  c.fillRect(219,155,141,160)
  c.save()
  face(c,274,224)
  disk(c,50,shadow(c))
  disk(c,49,lacquer(c,-44,-32,8,34,['#ac3223','#7c130b','#5a140d']))
  disk(c,42,shadow(c))
  c.restore()
  const paints={
    side:lacquer(c,275,177,260,272,['#aa2b1a','#791610','#4e0c0a']),
    top:lacquer(c,275,177,260,272,['#ec5433','#df4426','#942012']),
    edge:lacquer(c,275,177,260,272,['#ffaf74','#ff8b50','#b32c15'])
  }
  for(let i=0;i<14;i++){
    const a=angle+i*turn/14
    if(Math.cos(a)+Math.sin(a)/vertical<.4)paddle(c,a,paints)
  }
  c.save()
  face(c,304,239)
  disk(c,48,lacquer(c,-44,-34,-14,40,['#a92110','#ff8751','#bb371f','#7b140e']))
  c.restore()
  face(c,310,242)
  disk(c,47,rim(c))
  c.beginPath()
  c.arc(0,0,46.8,Math.PI,Math.PI*1.55)
  c.strokeStyle='#ffad72'
  c.lineWidth=.9
  c.stroke()
  disk(c,39,'#6a150d')
  disk(c,37,shadow(c))
  c.save()
  c.rotate(angle)
  for(let i=0;i<8;i++){
    c.fillStyle='#76150e'
    c.fillRect(0,-3.5,38,7)
    c.fillStyle='#b22e1f'
    c.fillRect(0,-3,38,4.5)
    c.fillStyle='#de5235'
    c.fillRect(0,-3,38,1.1)
    c.save()
    c.translate(43,0)
    disk(c,1.6,i?'#80231a':'#ffbc57')
    c.restore()
    c.rotate(turn/8)
  }
  c.restore()
  const hub=lacquer(c,-6,-10,5,4,['#ff9060','#b82e1a','#892013'])
  disk(c,12,hub)
  disk(c,9,'#7d160c')
  c.translate(3,3/vertical)
  disk(c,8,hub)
  disk(c,4,'#621a10')
  c.restore()
}

function rim(c){
  return lacquer(c,-46,-28,30,22,['#a92518','#f06b44','#c74128','#9d2115','#80170e'])
}

function shadow(c){
  return lacquer(c,-38,-22,21,21,['#631710','#300806','#50100b'])
}

// Snow follows the same two eave slopes as the mill sprite. The wheel is
// still in winter and the little chimney stacks stand above the snow.
export function snowMill(c,x,y,size){
  const {d,u,face,side}=facade('regions',0)
  const at=(a,b)=>[a,b+(a-u)*(a<u?side:face)]
  c.save()
  c.translate(x-size/2,y-size*.83)
  c.scale(size/d,size/d)
  c.lineJoin='round';c.lineCap='round'
  const line=(points,color,width,fill=false)=>{
    c.beginPath()
    for(const [a,b] of points)c.lineTo(...at(a,b))
    if(fill){c.closePath();c.fillStyle=color;c.fill()}
    c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  const edge=[[97,115],[119,105],[125,105],[143,95],[164,88],[177,81],[200,74]]
  line([[11,114],[51,74]],'#fff',8)
  line([[76,65],[144,34],[145,45],[164,55],[180,49],...edge.slice().reverse(),[72,83]],'#d2dcef',5,true)
  line([[76,64],[144,34]],'#fff',7)
  line(edge,'#f8fcff',9)
  line([[51,61],[63,66],[76,60]],'#fff',7)
  line([[145,23],[162,29],[177,23]],'#fff',7)
  line([[51,144],[72,131],[91,147]],'#f1f6ff',6)
  line([[5,169],[16,163],[26,174],[36,172],[44,178]],'#f6faff',12)
  line([[130,187],[141,175],[153,179]],'#eef6ff',12)
  c.restore()
}
