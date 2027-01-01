import {lang,pack,switchName,routeArrow} from './locale.mjs'
import {uiText as tx} from './locales/ui.mjs'
import {engines,itinerary,levels,stamp,trainName} from './campaign.mjs'
import {sidingLabel} from './signs.mjs'

export const scheduleTitle=tx.schedule
export function shiftTitle(level){
  const total=level.station?.shiftCount??levels.length
  return pack.formatShift?.(level.id+1,total)??tx.shift+' '+(level.id+1)+' '+tx.of+' '+total
}
const departure=(t,s)=>sidingLabel(t.target,s)+routeArrow+s.cities[t.exit]
const event=t=>t.target?tx.arrival:tx.through

// Время на часах — от начала смены. До стрелки показываем обратный отсчёт.
function countdown(at,now){
  const n=Math.max(0,Math.ceil(at-now))
  if(pack.formatSeconds)return pack.formatSeconds(n)
  if(lang!=='ru')return n+' '+(n===1?tx.second:tx.seconds)
  const word=n%100>=11&&n%100<=14?'секунд':n%10===1?'секунда':n%10>=2&&n%10<=4?'секунды':'секунд'
  return n+' '+word
}

export function boardLine(shift,t){
  const {s,time}=shift
  const next=shift.next(t)
  const out=t.departed!=null||t.phase==='waiting'
  const route=out?departure(t,s):itinerary(t,s)
  const when=t.departed!=null?tx.exit+' '+stamp(t.departed+t.travel)
    :out?tx.signalBy+' '+stamp(t.deadline):event(t)+' '+stamp(t.end)
  let action='',value=''
  if(t.alarm)action=tx.danger
  else if(t.phase==='future'){action=tx.entry;value=stamp(t.start)}
  else if(t.phase==='waiting'){
    const parked=time<t.ready
    action=parked?tx.stop:tx.send
    value=countdown(parked?t.ready:t.deadline,time)
  }else if(next){
    action=tx.point+' '+switchName(next.key)
    value=countdown(next.at,time)
  }else action=t.target&&!out?tx.inbound:tx.outbound
  return [out?tx.departure:trainName(t),engines[t.model][0],route,when,action,value]
}

export function scheduleRows(station,trains){
  return trains.flatMap(t=>{
    const model=engines[t.model][0]
    const arrived=t.phase==='waiting'||t.departed!=null||t.phase==='done'
    const rows=[{
      time:t.start,title:trainName(t)+' · '+model,route:itinerary(t,station),
      when:t.end,label:event(t),past:arrived,active:t.phase==='moving'
    }]
    if(t.exit!=null)rows.push({
      time:t.ready,title:tx.departure+' · '+model,route:departure(t,station),
      when:t.deadline,label:tx.signalBy,past:t.departed!=null,active:t.phase==='waiting'
    })
    return rows
  }).sort((a,b)=>a.time-b.time)
}
