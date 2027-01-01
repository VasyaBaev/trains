import {support} from './depth.mjs'
import {axes,local,outlet,consist} from './consist.mjs'
import {cell,stamp,yaw} from './locomotives.mjs'
import {drawSteam} from './steam.mjs'
export {axles} from './livery.mjs'

function coupler(c,part,next){
  const a=local(yaw(part),part.scale)((part.west?-1:1)*(part.kind==='tender'?18:30),0,10)
  const b=local(yaw(next),next.scale)((part.west?1:-1)*(next.kind==='tender'?18:30),0,10)
  c.strokeStyle='#352322';c.lineWidth=4.5
  c.beginPath();c.moveTo(part.x+a[0],part.y+a[1]-4)
  c.lineTo(next.x+b[0],next.y+b[1]-4);c.stroke()
}

export function drawConsist(c,art,rail,train,t,time,reduced,enqueue=(_,paint)=>paint()){
  const {cars,engine}=train
  for(const [i,part] of cars.entries()){
    const [ax,ay]=axes(part.angle)[0]
    c.fillStyle='rgba(47,26,13,.33)';c.beginPath()
    const w=part.kind==='tender'?22:37
    c.ellipse(part.x+3,part.y,w*Math.hypot(ax,ay)*part.scale,14,Math.atan2(ay,ax),0,Math.PI*2)
    c.fill()
    if(i)coupler(c,cars[i-1],part)
  }
  for(const part of t.west?cars:[...cars].reverse()){
    const length=part.kind==='tender'?22:part.kind==='engine'?33:34
    enqueue(support([part.x,part.y],length*part.scale,15,cell(part)[2],part.angle),()=>{
      stamp(c,art.rolling,part,train.travel)
      if(part.kind==='engine'){
        drawSteam(c,age=>{
          const at=age?consist(rail,t,time-age,true):engine
          return at&&outlet(at)
        },time,engine.scale*100,t.id,reduced)
      }
    })
  }
}
