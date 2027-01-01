import {project,gauge,spacing,smooth} from './railway.mjs'

const pairs={А:[1,2],Б:[0,1],В:[1,3],Г:[6,4],Д:[0,5]}
const half=gauge/2
// Шпала выступает на восемь единиц за головку. На кривой нужна
// добавочная ширина поперечного сечения до разделения общего ряда.
const tieEnd=half+8,split=2*tieEnd+10

// Находим пересечение двух внутренних нитей. Смещение по нормали к кривой
// меняет обе координаты, поэтому ищем одинаковую a на кромках, а не на оси.
function inner(line,a,side){
  let axis=a
  for(let i=0;i<6;i++)axis=a+line.frame(axis).dy*side*half
  const f=line.frame(axis)
  return {axis,b:f.b+side*half*f.dx}
}

function turnout(rail,key){
  const a=(1-rail.j[key])*rail.length,dir=key==='Д'?1:-1
  const lanes=pairs[key]
  const arms=lanes.map((lane,state)=>({state,lane,line:rail.line(lane)}))
  const sample=a+dir*50
  arms.sort((m,n)=>m.line.side(sample)-n.line.side(sample))
  const b=arms[0].line.side(a)
  const cross=u=>arms.map((arm,i)=>inner(arm.line,a+dir*u,i?-1:1))
  let lo=0,hi=30
  const gap=u=>{const [p,q]=cross(u);return q.b-p.b}
  while(gap(hi)<0 && hi<rail.length)hi+=18
  for(let i=0;i<19;i++){
    const mid=(lo+hi)/2
    if(gap(mid)<0)lo=mid
    else hi=mid
  }
  const frog=(lo+hi)/2
  const meet=cross(frog)
  arms.forEach((arm,i)=>{
    arm.side=i?-1:1
    arm.cross=meet[i].axis
    arm.heel=a+(arm.cross-a)*.59
  })
  const head=Math.floor(a/spacing)*spacing
  return {key,lanes,arms,a,b,dir,frog,head,center:project(a+dir*frog,meet[0].b)}
}

const cache=new WeakMap()
export function turnouts(rail){
  if(!cache.has(rail))cache.set(rail,Object.fromEntries(Object.keys(rail.j).map(k=>[k,turnout(rail,k)])))
  return cache.get(rail)
}

// Шпалы одной развилки начинаются общим рядом. До крестовины они параллельны
// входной шпале. Два независимых ряда постепенно раскрываются веером за ней.
export function sleepers(paths,joints=[]){
  const rows=new Map()
  for(const {ties,line} of paths)for(const f of ties){
    if(!rows.has(f.a))rows.set(f.a,[])
    rows.get(f.a).push({f,line})
  }
  const result=[]
  for(const [a,row] of rows){
    row.sort((m,n)=>m.f.b-n.f.b)
    for(let i=0;i<row.length;i++){
      const {f,line}=row[i]
      const gap=(row[i+1]?.f.b??Infinity)-f.b
      const prev=f.b-(row[i-1]?.f.b??-Infinity)
      const shared=gap<split
      const other=shared?row[++i].f:f
      const head=joints.find(j=>(a===j.head||a===j.head+spacing)&&Math.abs(j.b-f.b)<8)
      // Даём концам соседних досок разойтись, прежде чем довернуть к нормали.
      const tilt=shared?0:smooth((Math.min(prev,gap)-split)/(3*tieEnd))
      const frame=tilt===1||!line?f:line.frame(a,tilt)
      const margin=p=>Math.sqrt(1+((1-tilt)*p.dy/p.dx)**2)
      const from=-tieEnd*margin(f)
      const to=other.b-f.b+tieEnd*margin(other)
      const bolts=[-(half+4)*margin(f)]
      if(!shared||other.b-f.b>38)bolts.push((half+4)*margin(f))
      if(shared)bolts.push(other.b-f.b+(half+4)*margin(other))
      result.push({frame,from,to,bolts,head:head?.key,shared,tilt})
    }
  }
  return result
}

// Каждая внутренняя нить имеет разрыв под остряк. Его перо отводится
// от рамного рельса, пятка остаётся неподвижной при любом положении тяги.
export function fixedRails(paths,joints){
  const result=[]
  for(const {frames,lane,line} of paths)for(const side of [-1,1]){
    const cuts=joints.flatMap(j=>j.arms.filter(arm=>arm.lane===lane&&arm.side===side)
      .map(arm=>[Math.min(j.a,arm.heel),Math.max(j.a,arm.heel)]))
    let segments=[frames]
    for(const [lo,hi] of cuts){
      segments=segments.flatMap(row=>{
        if(row[0].a>=hi||row.at(-1).a<=lo)return [row]
        const split=[]
        if(row[0].a<lo)split.push([...row.filter(f=>f.a<lo),line.frame(lo)])
        if(row.at(-1).a>hi)split.push([line.frame(hi),...row.filter(f=>f.a>hi)])
        return split
      })
    }
    for(const row of segments)result.push({frames:row,offset:side*half})
  }
  return result
}

export function blade(j,arm,position){
  const open=Math.abs(arm.state-position)
  return Array.from({length:17},(_,i)=>{
    const t=i/16
    const frame=arm.line.frame(j.a+(arm.heel-j.a)*t)
    // Кромки сходятся в одной точке. В пятке совпадают ширина и касательная
    // неподвижного рельса, чтобы при переводе его головка не обрывалась.
    const width=2.15*t*(1+t-t*t)
    const offset=arm.side*(half-(1-smooth(t))*(2+5.2*open))
    return {frame,width,offset}
  })
}
