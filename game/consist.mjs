import {chimney,tenderHalf} from './livery.mjs'
import {yaw} from './locomotives.mjs'
import {actual,progress,yardProgress} from './simulation.mjs'
import {project,bodyWidth} from './railway.mjs'
import {vehicleScale,carOffset,extraCar,wheelBase} from './dimensions.mjs'

// Угол берём по двум осям вагона. Каждая фаза — отдельный отпечаток кузова.
const degree=Math.PI/180
export const height=Math.sqrt(1.5)

export function axes(angle){
  const cos=Math.cos(angle),sin=Math.sin(angle)
  return [project(cos,sin),project(-sin,cos)]
}

export function local(phase,scale){
  const [f,b]=axes(phase*degree)
  return (u,v,z)=>[f[0]*u*scale+b[0]*v*bodyWidth,f[1]*u*scale+b[1]*v*bodyWidth-z*height*scale]
}

export function outlet(engine){
  const [dx,dy]=local(yaw(engine),engine.scale)(...chimney(engine.id,engine.west))
  return [engine.x+dx,engine.y+dy-4]
}

// Карта и карточка результата делят квадрат одного и того же атласа.
// Устье для дыма переводим в доли этого квадрата при сборке карты.
export function portrait(id){
  const span=id===0?134:114,anchor=.796
  const scale=vehicleScale({id:id===0?0:1})
  const [x,y]=outlet({id,scale,angle:0,x:0,y:0,west:false})
  return {span,anchor,scale,mouth:[.5+x/span,anchor+y/span]}
}

function place(line,origin,scale,sign,kind,id,offset,half){
  const d=origin+sign*offset*scale
  const pose=line.pose(d,half*scale)
  // У длинных машин есть промежуточные оси. Сместим хорду немного к дуге,
  // чтобы на крутом переводе и средние колёса оставались над головкой рельса.
  if(kind==='tender'||id>=2){
    const [a,b]=line.at(d)
    pose.a+=(a-pose.a)*.18
    pose.b+=(b-pose.b)*.18
    const [x,y]=project(pose.a,pose.b)
    pose.x=x;pose.y=y
  }
  const phase=Math.round(pose.angle/degree)
  return {...pose,phase,scale,west:sign<0,kind,id,half,offset}
}

// Координата времени задаёт переднюю ось. От неё откладываем реальные длины
// по дуге. При возвращении со станции состав движется вагонами вперёд.
export function consist(rail,t,time,onlyHead=false,scale=vehicleScale(rail.s)){
  if(time<t.start)return null
  const s=rail.s,sign=t.west?-1:1
  const returning=t.departed!=null&&time>=t.departed
  const inbound=!returning&&t.departed!=null?{...t,departed:null}:t
  let p=progress(inbound,time)
  if(t.doneAt!=null && time>t.doneAt && (returning||!t.target||t.west)){
    p+=(returning||t.west?-1:1)*(time-t.doneAt)/t.travel
  }
  const lane=actual(s,t)||(t.secondary?6:0)
  const main=rail.line(lane)
  const line=returning&&t.chosen.Д===1?rail.line(lane,true):main
  const half=wheelBase/2
  // Отвод начинается только за последней стрелкой. Если игрок ошибся,
  // тормозим у фактически выбранного упора. Время фиксации входа не меняется.
  const origin=line.distance((1-yardProgress(s,rail.j,lane,p))*rail.length)+sign*scale*half
  const vehicle=(...args)=>place(line,origin,scale,sign,...args)
  const engine=vehicle('engine',t.model,0,half)
  if(onlyHead)return engine
  const cars=[engine]
  if(t.model>=2)cars.push(vehicle('tender',t.model,61,tenderHalf))
  const wagon=vehicle('wagon',t.wagon,carOffset(t),half)
  cars.push(wagon)
  if(t.wagon===7)cars.push(vehicle('wagon',4,carOffset(t)+extraCar,half))
  // При выборе следующей ветви меняется длина линии от упора. Путь от входа
  // при этом не меняется, так что кривошип не перескакивает в другую фазу.
  const travel=origin-(t.west?0:main.distance(rail.length))
  return {engine,wagon,cars,line,travel}
}
