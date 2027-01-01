import {vehicleScale,wheelBase} from './dimensions.mjs'
import {radius,tenderHalf} from './livery.mjs'

// Один ряд на ракурс, столбец на фазу оборота. Размеры заданы в точках макета.
// Все оси, колёса, окна и тяги уже находятся в одном прямоугольнике.
export const firstView=-30,viewStep=3,views=23,turns=16,density=1.25
export function yaw(part){
  const row=Math.round(part.angle*180/Math.PI/viewStep)
  return Math.max(firstView,Math.min(firstView+(views-1)*viewStep,row*viewStep))||0
}

export function sheetKey({kind,id,scale,west}){
  const suffix=kind==='engine'&&west?'-west':scale>1?'-large':''
  return kind+'-'+id+suffix
}

export function cell({kind,scale,west}){
  if(kind==='tender')return [88,88,68]
  if(kind==='wagon')return scale>1?[144,136,104]:[120,120,92]
  if(west)return [124,132,104]
  return scale>1?[144,140,108]:[124,120,92]
}

export function wheelColumn(part,travel){
  const n=Math.round(travel*turns/(2*Math.PI*radius(part)*part.scale))
  return (n%turns+turns)%turns
}

export function stamp(c,art,part,travel){
  const [w,h,anchor]=cell(part)
  const row=(yaw(part)-firstView)/viewStep
  const col=wheelColumn(part,travel)
  c.drawImage(art[sheetKey(part)],col*w*density,row*h*density,w*density,h*density,
    part.x-w/2,part.y-anchor,w,h)
}

export function fleet({station,trains}){
  const scale=vehicleScale(station)
  const parts={}
  function add(kind,id,west=false){
    const part={kind,id,scale,west,half:kind==='tender'?tenderHalf:wheelBase/2}
    parts[sheetKey(part)]=part
  }
  for(const {model,wagon,west} of trains){
    add('engine',model,west)
    if(west)add('engine',model) // Открытка всегда показывает переднюю часть.
    if(model>=2)add('tender',model)
    add('wagon',wagon)
    if(wagon===7)add('wagon',4)
  }
  return parts
}
