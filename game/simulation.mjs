import {vehicleScale,axleSpan,yardLength,terminus} from './dimensions.mjs'
import {Railway} from './railway.mjs'
import {transitLabel} from './signs.mjs'
import {itinerary} from './campaign.mjs'
import {uiText as tx} from './locales/ui.mjs'
import {switchName} from './locale.mjs'
import {report} from './locales/news.mjs'

// Доли расстояния от правого входа к левому упору. У Д движение обратное.
export function junctions(s){
  const result = {А:s.id===0?.52:s.id===1?.60:.66}
  if(s.id>=1) result.Б=.32
  if(s.id>=2) result.В=.49
  if(s.id>=5) result.Г=.27
  if(s.id>=6) result.Д=.17
  return result
}
// Расписание хранится отдельно от фактического пути, выбранного игроком.
export function route(s,t){
  if(t.west) return []
  if(t.secondary) return [['Г',Number(t.target===4)]]
  const r=[]
  if(s.id>0) r.push(['Б',Number(t.target!==0)])
  if(t.target){
    if(s.id>1) r.push(['В',Number(t.target===3)])
    if(t.target<3) r.push(['А',t.target-1])
  }
  return r
}
export function switchesAhead(s,t) {
  if(t.west) return []
  if(t.departed!=null) return ['Д']
  if(t.secondary) return ['Г']
  const order=[]
  if(s.id>=1){
    order.push('Б')
    if(!t.chosen.Б) return order
  }
  if(s.id>=2){
    order.push('В')
    if(t.chosen.В) return order
  }
  return order.concat('А')
}
export function actual(s,t){
  if(t.west) return 0
  if(t.secondary) return t.chosen.Г ? 4 : 0
  if(s.id>=1 && t.chosen.Б===0) return 0
  if(t.chosen.В) return 3
  return t.chosen.А===1?2:1
}
export function progress(t,time){
  if(t.departed!=null){
    const p=Math.min(1,Math.max(0,(time-t.departed)/t.travel))
    if(p>=.16)return 1-p
    const u=p/.16
    return 1-.16*u*u*(2-u)
  }
  const p=Math.max(0,Math.min(1,(time-t.start)/t.travel))
  if(t.west) return 1-p
  if(t.target && p>.78) {
    const u=(p-.78)/.22
    return .78+.22*(u+u*u-u*u*u)
  }
  return p
}
export function trainLength(s,t){
  // Длина в долях макета с учётом тендера и второго вагона экспресса.
  return axleSpan(t)*vehicleScale(s)/yardLength(s)
}
// На коротком пути за последним переводом та же доля времени даёт
// меньшее перемещение. Этим же масштабом пользуются оси и блокировка.
const depotSwitch=lane=>lane===3?'В':lane===4?'Г':lane===1||lane===2?'А':null
function depotScale(s,j,lane){
  const stop=terminus(s,lane)
  return stop ? 1-stop/(yardLength(s)*(1-j[depotSwitch(lane)])) : 1
}
export function yardProgress(s,j,lane,p){
  const key=depotSwitch(lane)
  if(!key||p<=j[key])return p
  return j[key]+(p-j[key])*depotScale(s,j,lane)
}
const yards=new WeakMap()
function lockLength(s,j,t,key){
  const lane=actual(s,t)
  if(key!==depotSwitch(lane))return trainLength(s,t)
  // Когда последняя ось проходит стрелку, передняя уже на расстоянии
  // всего состава по дуге отвода. Преобразуем его обратно в долю времени.
  if(!yards.has(s))yards.set(s,new Railway(s,j))
  const rail=yards.get(s),line=rail.line(lane)
  const at=(1-j[key])*rail.length
  const lead=line.axis(line.distance(at)-axleSpan(t)*vehicleScale(s))
  return (at-lead)/rail.length/depotScale(s,j,lane)
}
export class Shift {
  constructor(level,emit=()=>{}){
    this.level=level
    this.s=level.station
    this.junctions=junctions(this.s)
    this.points={А:0,Б:0,В:0,Г:0,Д:0}
    if(level.trains[0].target===0) this.points.Б=1
    this.locks={}
    this.trains=level.trains.map(t=>({...t,chosen:{},phase:'future'}))
    this.time=0
    this.finished=null
    this.emit=emit
    this.tick()
  }
  // Самая ранняя ещё не пройденная развилка нужна и табло, и камере.
  next(t){
    if(t.phase==='waiting') return {key:'Сигнал',at:t.deadline}
    if(t.phase==='done') return null
    const key=switchesAhead(this.s,t).find(k=>t.chosen[k]==null)
    if(!key) return null
    return {key,at:key==='Д'?t.departed+t.travel*(1-this.junctions.Д-trainLength(this.s,t)):t.start+t.travel*this.junctions[key]}
  }
  toggle(key){
    if(this.finished || !(key in this.junctions) || this.locks[key]>this.time) return false
    this.points[key]^=1
    this.emit('click')
    return true
  }
  release(id){
    const t=this.trains.find(t=>t.id===id)
    if(this.finished||t?.phase!=='waiting'||this.time+1e-9<t.ready) return false
    t.phase='return'
    t.departed=this.time
    this.emit('depart',t)
    return true
  }
  finish(kind,reason,t){
    if(this.finished) return
    this.finished={kind,reason,id:t?.id}
    this.emit(kind,t)
  }
  lockMerges(t){
    // Для движения со стороны двух ветвей маршрут однозначен, но рычаг всё равно занят.
    const returning=t.departed!=null
    if(t.secondary&&!returning)return
    const p=progress(t,this.time)
    const keys=t.west?['Б','Д']:returning?switchesAhead(this.s,{...t,departed:null}):['Д']
    for(const k of keys){
      const at=this.junctions[k]
      if(at==null)continue
      const length=lockLength(this.s,this.junctions,t,k)
      const ahead=t.west?at-p:p-at
      if(ahead<0 || ahead>length)continue
      const until=this.time+t.travel*(returning?ahead:length-ahead)
      this.locks[k]=Math.max(this.locks[k]??0,until)
    }
  }
  advance(seconds){
    // Ограничение шага гарантирует события в том же порядке даже на редких кадрах.
    const end=Math.min(Math.round((this.time+seconds)*1e9)/1e9,this.level.duration)
    while(!this.finished && this.time<end){
      this.time=Math.min(end,Math.round((this.time+1/40)*1e9)/1e9)
      this.tick()
    }
  }
  tick(){
    const now=this.time
    for(const t of this.trains){
      if(t.phase==='future' && now>=t.start){
        t.phase='moving'
        this.emit('enter',t)
      }
      if(t.phase==='waiting'){
        if(now>t.deadline) return this.finish('error',report.late(this.s.cities[t.exit]),t)
        continue
      }
      if(t.phase!=='moving' && t.phase!=='return') continue
      this.lockMerges(t)
      const next=this.next(t)
      if(next && now+1e-9>=next.at){
        const k=next.key
        t.chosen[k]=this.points[k]
        this.locks[k]=Math.max(this.locks[k]??0,now+t.travel*lockLength(this.s,this.junctions,t,k))
        if(!t.target && !t.west && t.chosen[k]===1 && !t.alarm){
          t.alarm=true
          this.emit('alarm',t)
        }
      }
      if(t.phase==='return'){
        if(now>=t.departed+t.travel){
          if(t.chosen.Д!==t.exit) return this.finish('error',report.wrongExit(switchName('Д'),this.s.cities[t.chosen.Д],this.s.cities[t.exit]),t)
          this.complete(t)
        }
      }else if(now>=t.end){
        const track=actual(this.s,t)
        if(track!==t.target){
          // Для зимней газеты повторяем именно надпись расписания, включая «¾».
          if(this.s.winter)return this.finish(t.target?'error':'crash',tx.schedule+' · '+itinerary(t,this.s),t)
          if(!t.target) return this.finish('crash',report.derail(track,transitLabel(this.s,t.secondary)),t)
          if(!track) return this.finish('error',report.missed(t.target),t)
          return this.finish('error',report.wrongBay(track,t.target),t)
        }
        if(t.exit==null) this.complete(t)
        else {
          t.phase='waiting'
          this.emit('arrive',t)
        }
      }
    }
    const west=this.trains.find(t=>t.west && t.phase==='moving')
    if(west){
      const other=this.trains.find(t=>t.phase==='moving' && !t.west && t.chosen.Б===0)
      if(other){
        const gap=progress(west,now)-progress(other,now)
        if(gap<.30 && !other.alarm){other.alarm=true;this.emit('alarm',other)}
        if(gap<.08/this.s.span) return this.finish('crash',report.collision(switchName('Б')),other)
      }
    }
    if(now>=this.level.duration && this.trains.every(t=>t.phase==='done')) this.finish('win',report.win)
  }
  complete(t){
    t.phase='done'
    t.doneAt=this.time
    this.emit('arrive',t)
  }
}
