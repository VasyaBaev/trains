import {vehicleScale} from './dimensions.mjs'
import {building} from './scenery.mjs'
import {stations} from './campaign.mjs'
import {junctions} from './simulation.mjs'
import {Railway,crossX} from './railway.mjs'
import {consist} from './consist.mjs'
import {drawConsist} from './rolling.mjs'
import {drawTracks} from './track.mjs'
import {snowBase,drift} from './drifts.mjs'
import {snowy,winterProp} from './snow.mjs'

// Прямой въезд первой станции. В кадре виден только участок до стрелки.
const approach=new Railway(stations[0],junctions(stations[0]))
const columns={town:4,regions:3,stations:2,'winter-objects':3,'winter-forest':2,'winter-trim':2}
// Момент после въезда и камера подобраны по длине состава вместе с паром.
const framing={
  short:{time:.2,zoom:2.3,x:575,y:319},
  tender:{time:.29,zoom:1.93,x:556,y:326},
  express:{time:.48,zoom:1.57,x:507,y:338}
}

function place(c,art,name,index,x,y,size,anchor=.83){
  const img=art[name],n=columns[name]
  const shadow=name==='town'&&index>=10 ? .32 : .42
  const lift=name==='stations' ? .09 : name==='town'&&index===3 ? .11 : 0
  c.fillStyle='rgba(45,36,15,.18)'
  c.beginPath()
  c.ellipse(x+5,y-size*lift,size*shadow,size*shadow*.32,-.38,0,Math.PI*2)
  c.fill()
  building(c,img,name,index,x,y,size,n,anchor)
}

function platform(c){
  const point=(x,w)=>[x-crossX*w,478-x/2-(1-crossX/2)*w]
  for(const [dy,color] of [[11,'#9f5e34'],[3,'#f9df98'],[0,'#e3b16c']]){
    c.beginPath()
    for(const [x,y] of [point(-10,0),point(585,0),point(585,210),point(-10,210)])c.lineTo(x,y+dy)
    c.fillStyle=color
    c.fill()
  }
  c.lineWidth=2
  for(let x=0;x<585;x+=22){
    for(const [dx,color] of [[0,'#98633077'],[2,'#ffe7a66e']]){
      c.beginPath()
      c.moveTo(...point(x+dx,0))
      c.lineTo(...point(x+dx,210))
      c.strokeStyle=color
      c.stroke()
    }
  }
}

function landscape(c,art,station,train){
  const snow=snowy(station)
  const town=(index,x,y,size,anchor)=>{
    const o={name:'town',index,size,anchor}
    if(snow)winterProp(o)
    place(c,art,o.name,o.index,x,y,o.size,o.anchor)
  }
  const {id}=station
  if(snow)snowBase(c,art,0,1000,0,200)
  else{
    c.fillStyle=c.createPattern(art.grass,'repeat')
    c.fillRect(0,0,1000,400)
    c.fillStyle=id<3?'#68963333':id<6?'#c58d3738':'#61856240'
    c.fillRect(0,0,1000,400)
  }
  for(let i=0;i<=8;i++)town((id+i)%2,i*99,65+Math.sin(i*4)*27,160)
  town(1,46,213,218)
  town(0,325,125,166)
  platform(c)
  if(snow){
    c.save();c.translate(0,478);drift(c,art,2,117,-8,98);drift(c,art,0,432,-15,56);c.restore()
  }
  if(snow)place(c,art,'winter-objects',id===0?1:2,192,266,330,.89)
  else place(c,art,'stations',id,192,266,330)
  place(c,art,id<6?'town':'regions',id<6?4:2,429,162,166)
  town(15,377,253,79,.96)
  if([0,2,6,8].includes(train.wagon)){
    town(6,215,348,84)
    town(10,286,322,80,.96)
  }else{
    town(id<6?12:14,248,345,81,.96)
    town(id<6?11:13,299,317,83,.96)
  }
  town(3,58,347,98)
  town(3,729,365,66)
  town(1,918,324,128)
  town(id===4?1:2,853,357,136)
}

export function drawPostcard(canvas,art,station,train){
  const c=canvas.getContext('2d')
  const t={...train,start:0,secondary:false,west:false,chosen:{}}
  const {time,zoom,x,y}=t.wagon===7?framing.express:t.model<2?framing.short:framing.tender
  const shot=consist(approach,t,time,false,vehicleScale(station))
  c.save()
  c.scale(canvas.width/1000,canvas.height/400)
  c.lineJoin='round'
  landscape(c,art,station,train)
  // Контакт колёс с рельсами не зависит от кадрирования и длины состава.
  c.translate(x,y)
  c.scale(zoom,zoom)
  c.translate(-shot.engine.x,-shot.engine.y)
  drawTracks(c,approach,shot.engine.x-x/zoom,shot.engine.x+(1000-x)/zoom,snowy(station))
  drawConsist(c,art,approach,shot,t,time,false)
  c.restore()
}
