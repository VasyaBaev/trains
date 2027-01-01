import {facade} from './station.mjs'
import {crossSlope,project,unproject} from './railway.mjs'

// Координаты ближайшего угла и ширина сторон основания в долях ячейки.
// Вершина крыши и высота кроны в вычислении глубины не участвуют.
const corners={
  regions:{2:[.53,.96]},
  town:{4:[.48,.96],6:[.46,.89]}
}

export function footprint({name,index,x,y,size,anchor=.83}){
  const wall=facade(name,index)
  const corner=wall?[wall.u/wall.d,wall.v/wall.d]:corners[name]?.[index]
  const tree=name==='town'&&index<4||name==='winter-forest'&&index<3
  const [u,v]=corner??[.5,name.startsWith('winter-')?anchor:tree?.95:.9]
  const front=x+size*(u-.5),base=y+size*(v-anchor)
  // У деревьев точка опоры находится у корня, ширина кроны нужна только
  // для обнаружения перекрытия на экране.
  const width=tree?.045:corner?.39:.3
  const left=(wall?wall.left/wall.d:Math.min(u-.02,width))*size
  const right=(wall?wall.right/wall.d:Math.min(.98-u,width))*size
  const [a,b]=unproject(front,base)
  return {front,base,left,right,tree,
    a0:a,a1:a+right,b0:b-left*(.5+crossSlope),b1:b,
    min:x-size*.5,max:x+size*.5,top:y-size*(anchor+(wall?wall.pad/wall.d:0)),
    depth:tree?base:base-(left*crossSlope+right*.5)/2}
}

// Движущаяся опора. a, b — половины длины и ширины. У вагона
// поворачиваем оба вектора вместе с хордой между его осями.
export function support([x,y],a=4,b=4,height=64,angle=0){
  const c=Math.cos(angle),s=Math.sin(angle)
  let [u,v]=project(a*c,a*s),[w,h]=project(-b*s,b*c)
  if(u<0){u=-u;v=-v}
  if(w<0){w=-w;h=-h}
  if(v*w>h*u)[u,v,w,h]=[w,h,u,v]
  const base=y+h-v,front=x+w-u
  return {depth:y,min:x-w-u-20,max:x+w+u+20,top:y-height,front,base,
    left:2*w,right:2*u,leftSlope:w?h/w:0,rightSlope:u?v/u:0}
}

function wallAt(f,x){
  const slope=x<f.front?f.leftSlope??crossSlope:f.rightSlope??-.5
  return f.base+(x-f.front)*slope
}
const epsilon=1e-8
export const intersects=(p,q)=>Math.min(p.a1,q.a1)-Math.max(p.a0,q.a0)>epsilon &&
  Math.min(p.b1,q.b1)-Math.max(p.b0,q.b0)>epsilon

// Отрицательное значение — p позади q. Для широкого фасада сравнение
// делаем на участке пересечения, а не на дальнем от дерева углу цоколя.
export function compareGround(p,q){
  if(p.max<=q.min||p.min>=q.max||p.top>=q.base||q.top>=p.base)return 0
  if(p.tree&&q.tree)return p.base-q.base
  const lo=Math.max(p.front-p.left,q.front-q.left)
  const hi=Math.min(p.front+p.right,q.front+q.right)
  if(lo<=hi){
    const x=(lo+hi)/2
    return wallAt(p,x)-wallAt(q,x)
  }
  // Когда у оснований нет общей абсциссы, сравнение по центру
  // остаётся лишь подсказкой для сортировки. Иначе можно получить цикл.
  return 0
}

// Зависимости рисования строятся на смене вида, а не в каждом кадре.
// Сначала удаляем посадки внутри фундаментов, затем упорядочиваем
// пересекающиеся силуэты от дальнего к ближнему независимо от порядка put.
export function arrange(objects){
  const all=objects.map(o=>({...o,foot:footprint(o)}))
  const walls=all.filter(o=>!o.foot.tree)
  const items=all.filter(o=>!o.foot.tree||!walls.some(w=>intersects(o.foot,w.foot)))
  items.sort((p,q)=>p.foot.depth-q.foot.depth||p.x-q.x||p.index-q.index||
    p.size-q.size||p.y-q.y||p.name.localeCompare(q.name))
  const out=byContact(items)
  // Сохраняем порядок графа при слиянии с движущимися объектами.
  let next=Infinity
  for(let i=out.length-1;i>=0;i--)next=out[i].depth=Math.min(next-.001,out[i].foot.depth)
  return out
}

// Готовый порядок декораций не пересчитываем. В кадре добавляются
// только ограничения с участием хотя бы одной подвижной опоры.
export function frameOrder(items){
  return byContact(items.sort((p,q)=>p.depth-q.depth),true)
}

// Длинный пролёт нельзя сортировать по центру или по основанию столба.
// Учитываем высоту крепления для пересечения силуэтов, но сторону линии
// определяем по корню дерева либо по ближайшей стене в точке пересечения.
export function wireLayers(items,wires){
  const layers=new Map()
  function add(index,wire,start,end){
    if(!layers.has(index))layers.set(index,[])
    layers.get(index).push({wire,start,end})
  }
  for(const wire of wires){
    const {x0,x1,b,height,sag}=wire
    let visible=[[x0,x1]]
    // Ближний высокий объект закрывает только свой участок. Остаток
    // может проходить перед кроной в другой части того же пролёта.
    for(let i=0;i<items.length&&visible.length;i++){
      const f=items[i].foot
      const lo=Math.max(x0,f.min),hi=Math.min(x1,f.max)
      if(lo>=hi||f.top>b-lo/2-height+sag||f.base<b-hi/2-height)continue
      const x=f.tree?f.front:Math.max(f.front-f.left,Math.min(f.front+f.right,(lo+hi)/2))
      if(wallAt(f,x)+x/2<=b+epsilon)continue
      const rest=[]
      for(const [a,z] of visible){
        const left=Math.max(lo,a),right=Math.min(hi,z)
        if(left>=right){rest.push([a,z]);continue}
        add(i,wire,left,right)
        if(a<left)rest.push([a,left])
        if(right<z)rest.push([right,z])
      }
      visible=rest
    }
    for(const [a,z] of visible)add(items.length,wire,a,z)
  }
  return layers
}

function byContact(items,frame=false){
  const behind=items.map(()=>[])
  let previous=-1
  for(const [i,p] of items.entries()){
    if(frame&&p.fixed){
      if(previous>=0)behind[i].push(previous)
      previous=i
    }
    for(let j=0;j<i;j++){
      if(frame&&p.fixed&&items[j].fixed)continue
      const order=compareGround(p.foot,items[j].foot)
      if(order<0)behind[j].push(i)
      else if(order>0)behind[i].push(j)
    }
  }
  const seen=new Set(),out=[]
  function place(i){
    if(seen.has(i))return
    seen.add(i)
    for(const j of behind[i])place(j)
    out.push(items[i])
  }
  items.forEach((_,i)=>place(i))
  return out
}
