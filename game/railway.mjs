import {yardLength,terminus} from './dimensions.mjs'

// Сохраняем ракурс оригинальных миниатюр. У продольной оси уклон −1/2,
// у короткой стены около +0,36. При любом b отступ от линии y=−x/2 равен b.
export const crossX=1.16
export const crossSlope=1/crossX-.5
export const project=(a,b)=>{
  const x=a+crossX*b
  return [x,b-x/2]
}
export const unproject=(x,y)=>[x-crossX*(x/2+y),x/2+y]
export const bufferFace=-35
export const gauge=28
export const bodyWidth=gauge/24
export const spacing=14
export const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))
export const smooth=x=>clamp(x)**2*(3-2*clamp(x))
export const mix=(a,b,t)=>a+(b-a)*smooth(t)
const step=2

// У каждой оконечной ветви пара [поперечная координата, длина отвода].
// V и A задают положение следующих горловин и длину кривой до них.
// Порядок ветвей по индексу: П1, Т1, Т2, Т3, Т4, отвод Д, П2.
const yards=[
  {A:[0],lines:[null,[-66,215],[66,215]]},
  {A:[-30,254],lines:[[135,212],[-84,202],[24,191]]},
  {V:[10,183],A:[-52,181],lines:[[158,274],[-100,205],[-15,197],[71,207]]},
  {V:[21,185],A:[-34,208],lines:[[176,264],[-92,208],[1,201],[89,260]]},
  {V:[-52,352],A:[-28,251],lines:[[112,304],[-94,375],[-6,277],[-178,318]]},
  {V:[3,225],A:[-61,274],lines:[[160,359],[-100,313],[-14,232],[70,302],[248,286],null,[347,339]]},
  {V:[25,273],A:[-40,236],lines:[[169,310],[-100,344],[-12,328],[78,364],[254,348],[-4,257],[342,291]]},
  {V:[-2,341],A:[-68,255],lines:[[153,374],[-116,308],[-26,333],[62,392],[242,292],[-4,306],[344,439]]},
  {V:[-61,394],A:[-36,270],lines:[[105,319],[-96,371],[-6,329],[-184,323],[201,467],[-4,326],[310,322]]},
  {V:[32,308],A:[-57,427],lines:[[174,403],[-100,447],[-8,351],[80,347],[260,352],[-4,373],[367,443]]}
]

// Lantern Pass opens out into a wider fan of platforms in the valley.
const lanternYard={V:[4,187],A:[-60,182],lines:[[187,305],[-114,218],[-18,201],[82,231]]}
function across(plan,length,j,lane,p){
  const {lines,V,A}=plan
  const path=([b,run],from,key)=>mix(from,b,(p-j[key])*length/run)
  if(!j.Б)return path(lines[lane],0,'А')
  if(lane===5)return mix(84,lines[5][0],(j.Д-p)*length/lines[5][1])
  if(lane===4||lane===6)return path(lines[lane],278,'Г')
  if(!lane)return path(lines[0],84,'Б')
  if(p<=j.Б)return 84
  if(V){
    if(p<=j.В)return path(V,84,'Б')
    if(lane===3)return path(lines[3],V[0],'В')
  }
  if(p<=j.А)return path(A,V?V[0]:84,V?'В':'Б')
  return path(lines[lane],A[0],'А')
}

// Расстояние по дуге. Один и тот же метр нужен шпалам, осям, сцепкам и вращению колёс.
class Line {
  constructor(length,side){
    this.length=length
    this.side=side
    const count=Math.ceil(length/step)+1
    this.table=new Float64Array(count)
    let prev=side(0)
    for(let i=1;i<count;i++){
      const b=side(i*step)
      this.table[i]=this.table[i-1]+Math.hypot(step,b-prev)
      prev=b
    }
    this.extra=this.table[count-1]-(count-1)*step
  }
  distance(a){
    if(a<=0)return a
    if(a>=this.length)return a+this.extra
    const u=a/step,i=Math.floor(u)
    return this.table[i]+(this.table[i+1]-this.table[i])*(u-i)
  }
  axis(d){
    if(d<=0)return d
    if(d>=this.length+this.extra)return d-this.extra
    let lo=0,hi=this.table.length-1
    while(hi-lo>1){
      const mid=(hi+lo)>>1
      if(this.table[mid]<d)lo=mid
      else hi=mid
    }
    return (lo+(d-this.table[lo])/(this.table[hi]-this.table[lo]))*step
  }
  at(d){
    const a=this.axis(d)
    return [a,this.side(a)]
  }
  frame(a,tilt=1){
    const slope=tilt*(this.side(a+.1)-this.side(a-.1))/.2
    const b=this.side(a),len=Math.hypot(1,slope)
    const dx=1/len,dy=slope/len
    return {a,b,dx,dy,point:(side=0,ahead=0)=>project(a+dx*ahead-dy*side,b+dy*ahead+dx*side)}
  }
  // Кузов лежит на двух осях. На повороте его центр расположен на хорде.
  pose(d,half){
    const [a0,b0]=this.at(d-half),[a1,b1]=this.at(d+half)
    const a=(a0+a1)/2,b=(b0+b1)/2
    const [x,y]=project(a,b)
    return {x,y,a,b,angle:Math.atan2(b1-b0,a1-a0),d}
  }
}

export class Railway{
  constructor(station,junctions){
    this.s=station
    this.j=junctions
    this.length=yardLength(station)
    this.lines=new Map()
  }
  line(lane,branch=false){
    const key=lane+(branch?10:0)
    if(!this.lines.has(key)){
      const length=this.length
      this.lines.set(key,new Line(length,a=>{
        const p=1-a/length
        const selected=branch&&p<this.j.Д?5:lane
        return across(this.s.winter?lanternYard:yards[this.s.id],length,this.j,selected,p)
      }))
    }
    return this.lines.get(key)
  }
  stop(lane){return terminus(this.s,lane)}
  point(lane,p){
    return this.line(lane).frame((1-p)*this.length).point()
  }
  // Часть пути между двумя координатами вдоль его оси.
  segment(lane,from,to){
    const line=this.line(lane)
    const n=Math.max(1,Math.ceil(Math.abs(to-from)/5))
    return Array.from({length:n+1},(_,i)=>line.frame(from+(to-from)*i/n))
  }
  tracks(left,right){
    const j=this.j,l=this.length,axis=key=>(1-j[key])*l
    const end=n=>this.stop(n)+bufferFace-16
    // Координаты идут от упора к въезду. У соседних ветвей общая горловина.
    const paths=this.s.id===0?[[1,end(1),right],[2,end(2),axis('А')]]:
      [[0,left,right],[1,end(1),axis('Б')],[2,end(2),axis('А')]]
    if(j.В)paths.push([3,end(3),axis('В')])
    if(j.Г)paths.push([4,end(4),right],[6,left,axis('Г')])
    if(j.Д)paths.push([5,axis('Д'),right])
    return paths.map(([lane,low,high])=>{
      const line=this.line(lane),start=Math.max(low,left),end=Math.min(high,right)
      if(end<=start)return null
      const ties=[]
      // Одинаковые поперечные сечения у всех ветвей, в том числе за краем камеры.
      for(let a=Math.ceil(start/spacing)*spacing;a<end;a+=spacing)ties.push(line.frame(a))
      return {lane,frames:this.segment(lane,start,end),ties,line}
    }).filter(Boolean)
  }
}
