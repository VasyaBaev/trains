import {consist} from './consist.mjs'
import {radius} from './livery.mjs'
import {clamp,spacing} from './railway.mjs'

// Игровой масштаб — один стык на три шага шпал. На дуге считаем пройденное
// расстояние по рельсам, так что прокрутка поля не меняет ритм.
export const jointSpacing=3*spacing

export function motionHit(history,field,t){
  const {time}=field.shift
  if(t.phase!=='moving'&&t.phase!=='return')return
  const previous=history.get(t)
  if(previous?.time===time&&previous.phase===t.phase)return
  const train=consist(field.rail,t,time)
  if(!train)return
  const {travel,engine}=train
  history.set(t,{time,travel,phase:t.phase})
  if(!previous||previous.phase!==t.phase)return
  const dt=time-previous.time
  // После пропуска кадров не проигрываем пропущенные удары залпом.
  if(dt<=0||dt>.2)return
  // Четверть оборота ведущего колеса. На быстрых участках укрупняем
  // шаг на весь рейс, чтобы отдельные выдохи не сливались в сплошной шум.
  const stride=Math.max(Math.PI*radius(engine)*engine.scale/2,field.rail.length/t.travel/7)
  const joint=Math.floor(travel/jointSpacing)
  const beat=Math.floor(travel/stride)
  const wheels=Math.floor(previous.travel/jointSpacing)!==joint
  const steam=Math.floor(previous.travel/stride)!==beat
  if(!wheels&&!steam)return
  const speed=Math.abs(travel-previous.travel)/dt
  if(speed<8)return
  const interval=clamp(.24*jointSpacing/speed,.062,.21)
  const stopping=t.target&&t.phase==='moving'
  const remaining=(t.phase==='return'?t.departed+t.travel:t.end)-time
  if(remaining < (stopping ? .55 : Math.max(.32,interval+.21)))return
  const [x]=field.screen(engine.x,engine.y)
  const offset=2*x/field.w-1
  const pan=clamp(offset*.88,-.88,.88)
  const distance=Math.max(0,Math.abs(offset)-.7)
  const fade=stopping?clamp((remaining-.5)/1.2):1
  const strength=fade*(.4+.6/(1+distance*distance))*clamp(speed/90,.62,1)
  const hit={pan,strength}
  if(wheels){
    hit.joint={interval,variant:Math.abs(joint+t.model)%3,tone:1+.032*Math.sin(joint*4.57+t.model)}
  }
  if(steam){
    hit.chuff={interval:stride/speed,variant:Math.abs(beat)%4}
  }
  return hit
}

// Без образцов оставляем только приглушённый перестук и шорох пара.
// Два фильтра с разной инерцией убирают постоянную составляющую и звон.
export function motionBuffer(ctx,steam){
  const rate=24000
  const clip=ctx.createBuffer(1,rate*(steam?.24:.18),rate)
  const data=clip.getChannelData(0)
  let seed=steam?3041:517,high=0,low=0,peak=0
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const noise=seed/2147483648-1
    const t=i/rate
    high+=(noise-high)*(steam?.24:.095)
    low+=(noise-low)*(steam?.062:.016)
    const envelope=steam?Math.min(t*28,1)*Math.exp(-16*t):Math.min(t*260,1)*Math.exp(-34*t)
    data[i]=(high-low)*envelope
    peak=Math.max(peak,Math.abs(data[i]))
  }
  for(let i=0;i<data.length;i++)data[i]/=peak
  return clip
}
