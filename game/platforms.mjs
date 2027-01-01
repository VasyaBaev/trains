import {support} from './depth.mjs'
import {project,clamp,smooth,crossX,bodyWidth} from './railway.mjs'
import {height} from './consist.mjs'
import {drawWalker,heading,turnToward} from './walkers.mjs'

// Продольная координата a растёт от упора. Выход всегда в сторону вокзала (−b).
// inner — край настила у вокзала, outer — у обслуживаемого поезда.
export function platform(rail,lane){
  const b=rail.line(lane).side(0)
  if(lane===1){
    // Существующий большой перрон из Field.landscape. На ближней к поезду
    // кромке b = upper − 32, а длина учитывает сдвиг упора и дальнюю дверь.
    const edge=b-32
    const shift=rail.stop(1)
    return {main:true,shift,start:shift+Math.min(86,-60-crossX*edge),end:shift+360-crossX*edge,inner:edge-106,outer:edge,z:0}
  }
  const previous=lane===4?0:lane-1
  const other=rail.line(previous).side(0)
  // На верхней ветке доступ к платформе открыт со стороны второго здания.
  const start=rail.stop(lane),limit=other<b?other+38:-Infinity
  return {main:false,start:start+43,end:start+(rail.s.id>=6?267:154),inner:Math.max(b-68,limit),outer:b-30,z:5}
}

function polygon(c,color,...points){
  c.beginPath()
  for(const p of points)c.lineTo(...p)
  c.closePath()
  c.fillStyle=color
  c.fill()
}

function point(a,b,h=0){
  const [x,y]=project(a,b)
  return [x,y-h]
}

function board(c,start,end,inner,outer,z,color){
  polygon(c,color,point(start,inner,z),point(end,inner,z),point(end,outer,z),point(start,outer,z))
}

export function drawPlatforms(c,rail){
  const count=rail.j.Г?4:rail.j.В?3:2
  for(let lane=2;lane<=count;lane++){
    const {start,end,inner,outer,z}=platform(rail,lane)
    const light=lane%2?'#efc489':'#edbb7b'
    // Короткие сваи поддерживают балку. Под ней остаётся просвет.
    board(c,start,end,inner,outer,0,'#5d382a75')
    for(const b of [inner+5,outer-3]){
      const n=Math.ceil((end-start)/36)
      for(let i=0;i<=n;i++){
        const a=start+3+(end-start-6)*i/n
        polygon(c,'#6a361e',point(a,b),point(a+5,b),point(a+5,b,z-3),point(a,b,z-3))
        polygon(c,'#a1542d',point(a,b),point(a,b-4),point(a,b-4,z-3),point(a,b,z-3))
      }
    }
    board(c,start,end,inner,outer,z-4,'#603718')
    board(c,start,end,inner,outer,z-2,'#985227')
    board(c,start,end,inner,outer,z,'#a76b36')
    const n=Math.round((end-start)/10)
    for(let i=0;i<n;i++){
      const a=start+(end-start)*i/n,b=start+(end-start)*(i+1)/n
      board(c,a+.7,b,inner,outer,z,i%3===0?'#dca86b':light)
      board(c,a+.7,a+1.6,inner,outer,z,'#ffdb9b')
      for(const edge of [inner+4,outer-4]){
        board(c,a+4,a+5.5,edge,edge+1.5,z,'#996138')
      }
    }
    board(c,start,end,inner,inner+1.5,z,'#ffdc96')
    board(c,start,end,outer-2,outer,z,'#fff3bf')
  }
}

export function landing(rail,t,train){
  const deck=platform(rail,t.target)
  // За вагоном-рестораном идёт обычный пассажирский вагон.
  const car=t.wagon===7?train.cars.at(-1):train.wagon
  const vestibule=car.id===4||car.id===5
  const door=car.a-(vestibule?25*car.scale:0)
  const rise=4+14*height*car.scale
  const sill=car.b-14*bodyWidth
  const path=deck.main?car.b-64:(deck.inner+deck.outer)/2
  return {deck,car,door,rise,sill,path}
}

function stairs(c,{door:a,rise,sill:b,deck,car},open){
  const w=car.id===1?6.2:5.4
  if(open){
    const top=rise+23*height*car.scale
    polygon(c,'#f1ae40',point(a-w-1,b,rise),point(a+w+1,b,rise),point(a+w+1,b,top),point(a-w-1,b,top))
    polygon(c,'#452414',point(a-w,b,rise),point(a+w,b,rise),point(a+w,b,top-1),point(a-w,b,top-1))
  }
  // Убирающиеся ступени закрывают только промежуток между бортом и настилом.
  const steps=deck.main?4:2
  const run=(deck.outer-2-b)/steps,drop=(rise-deck.z)/steps
  for(let i=0;i<steps;i++){
    const edge=b+(i+1)*run
    const level=rise-i*drop
    polygon(c,'#78391e',point(a-8,edge,level),point(a+8,edge,level),
      point(a+8,edge,level-drop),point(a-8,edge,level-drop))
    board(c,a-8,a+8,edge-run,edge,level,'#d58b43')
    board(c,a-8,a+8,edge,edge+1.2,level,'#ffe4a2')
  }
}

// Сначала спуск поперёк пути, затем движение строго вдоль настила.
export function passengerPosition(stop,index,age,reduced){
  const {door,sill,rise,path,deck}=stop
  const t=reduced?5:age-index*.72
  // На главном перроне оба идут к зданию. Первый проходит дальше,
  // второй останавливается у подхода. На островном расходятся вдоль края.
  const side=deck.main||index?1:-1
  const length=deck.main?Math.min(158+deck.shift-crossX*path-door,194)-index*32:
    Math.min(34,index?deck.end-door-12:door-deck.start-12)
  const across=sill-path
  const speed=deck.main?58:48
  const distance=Math.min(across+length,Math.max(0,t*speed))
  const a=door+side*Math.max(0,distance-across)
  const b=sill-Math.min(distance,across)
  const z=deck.z+(rise-deck.z)*(1-clamp((b-sill)/(deck.outer-2-sill)))
  // Спиной к камере при спуске, затем вдоль перрона, у цели — к спутнику.
  const along=heading(side,0)
  const leave=turnToward(heading(0,-1),along,(t-across/speed+.12)/.24)
  const look=deck.main?heading(index?1:-1,0):heading(-side,0)
  const direction=turnToward(leave,look,(t-(across+length)/speed)/.48)
  return {a,b,z,alpha:smooth(t/.2),walking:t>0 && distance<across+length,direction,distance}
}

export function drawPassengers(c,rail,t,train,age,reduced,trainAlpha,sheet,enqueue=(_,draw)=>draw()){
  const stop=landing(rail,t,train)
  if(trainAlpha>0)enqueue(support(project(stop.door,stop.sill-5),7,5),()=>{
    c.save()
    c.globalAlpha*=trainAlpha
    stairs(c,stop,true)
    c.restore()
  })
  const people=rail.s.id>=6?[13,14]:[12,11]
  // Сам поезд рисуется поверх людей. Сначала из-за крыши видна голова.
  for(const i of stop.deck.main?[0,1]:[1,0]){
    const p=passengerPosition(stop,i,age,reduced)
    if(!p.alpha)continue
    enqueue(support(project(p.a,p.b)),()=>{
      c.save()
      c.globalAlpha*=p.alpha
      drawWalker(c,sheet,people[i],p,39)
      c.restore()
    })
  }
}

export function drawFreight(c,rail,t,train,age,reduced,art,enqueue=(_,draw)=>draw()){
  const stop=landing(rail,t,train)
  const {door,path,deck}=stop
  const dir=stop.deck.main?1:-1
  const depot=dir>0?door+55:Math.max(stop.deck.start+14,door-48)
  const walk=Math.abs(depot-door)-20
  const tank=t.wagon===6
  const u=reduced?1:clamp(age/2.1)
  enqueue(support(project(door,stop.sill-5),8,5),()=>{
    if(!tank)return stairs(c,stop,false)
    c.save()
    c.lineWidth=3
    c.strokeStyle='#4f3024'
    c.beginPath()
    c.moveTo(...point(door,stop.sill,stop.rise))
    c.quadraticCurveTo(...point(door,path,deck.z),...point(door+dir*32,path,deck.z+8))
    c.stroke()
    c.restore()
  })
  const a=door+dir*(u*walk-5)
  enqueue(support(project(a,path)),()=>drawWalker(c,art.walkers,tank?14:10,{a,b:path,z:deck.z,
    distance:walk*u,direction:turnToward(heading(dir,0),heading(0,1),(u-.86)/.14),walking:u<1},38))
  const d=art.town.width/4
  const [x,y]=point(depot,path,deck.z)
  enqueue(support([x,y+deck.z],9,8),()=>c.drawImage(art.town,2*d,d,d,d,x-14,y-23,28,28))
}
