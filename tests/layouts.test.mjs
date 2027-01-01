import test from 'node:test'
import assert from 'node:assert/strict'
import {levels,stations} from '../game/campaign.mjs'
import {Railway,gauge,bodyWidth,bufferFace,spacing} from '../game/railway.mjs'
import {junctions,route,yardProgress} from '../game/simulation.mjs'
import {consist} from '../game/consist.mjs'

const yards=stations.map(s=>new Railway(s,junctions(s)))

test('У десяти станций разные веера и перестановка Т3 не создаёт пересечений',()=>{
  const shapes=new Set()
  for(const rail of yards){
    const upper=rail.s.id===4||rail.s.id===8
    const order=upper?[3,1,2,0,4,6]:[1,2,3,0,4,6]
    const paths=rail.tracks(0,rail.length).filter(p=>p.lane!==5)
    paths.sort((a,b)=>order.indexOf(a.lane)-order.indexOf(b.lane))
    const ends=paths.map(({line})=>line.side(0))
    shapes.add(ends.join(','))
    if(upper)assert.ok(rail.stop(3)>=570)
    for(let i=1;i<ends.length;i++)assert.ok(ends[i]-ends[i-1]>=84,rail.s.name)
    for(let a=0;a<rail.length;a+=2){
      let last=-Infinity
      for(const {line,frames} of paths){
        if(a<frames[0].a||a>frames.at(-1).a)continue
        const b=line.side(a)
        assert.ok(b>=last,rail.s.name+' a='+a)
        last=b
      }
    }
  }
  assert.equal(shapes.size,10)
})

test('Упоры и настилы стоят на прямых, без сближения с соседними ветвями',()=>{
  for(const rail of yards){
    const lanes=rail.tracks(0,rail.length).map(p=>p.lane).filter(n=>n!==5)
    for(const lane of lanes.filter(n=>n>=1&&n<=4)){
      const stop=rail.stop(lane)
      const end=stop+(rail.s.id<6?154:lane===1?220:267)
      const b=rail.line(lane).side(stop)
      for(let a=stop-51;a<=end;a++){
        assert.equal(rail.line(lane).side(a),b,rail.s.name+' Т'+lane)
        for(const other of lanes)if(other!==lane){
          assert.ok(Math.abs(b-rail.line(other).side(a))>=84,rail.s.name+' Т'+lane+' a='+a)
        }
      }
    }
  }
})

// Габариты на плоскости макета. При повороте проверяем проекции на обе
// оси каждого прямоугольника, чтобы отличить касание углов от наезда.
function box(a,b,half,width,x=1,y=0){
  return {a,b,axes:[[x,y],[-y,x]],half,width}
}
function overlaps(p,q){
  const da=q.a-p.a,db=q.b-p.b
  const reach=(r,x,y)=>r.half*Math.abs(x*r.axes[0][0]+y*r.axes[0][1])+
    r.width*Math.abs(x*r.axes[1][0]+y*r.axes[1][1])
  for(const [x,y] of [...p.axes,...q.axes]){
    if(Math.abs(da*x+db*y)>=reach(p,x,y)+reach(q,x,y))return false
  }
  return true
}

test('При верной маршрутизации корпуса не пересекают соседние составы, рельсы и упоры',()=>{
  for(const {id,station:s,trains,duration} of levels){
    const rail=yards[s.id],tracks=rail.tracks(-100,rail.length+100)
    const stops=tracks.filter(p=>p.lane>=1&&p.lane<=4).map(({lane,line})=>
      box(rail.stop(lane)+bufferFace-4.5,line.side(0),4.5,21))
    const traffic=trains.map(t=>{
      const departed=t.exit==null?null:t.ready+3
      const chosen=Object.fromEntries(route(s,t))
      if(departed!=null)chosen.Д=t.exit
      return {...t,chosen,departed,doneAt:departed==null?t.end:departed+t.travel}
    })
    for(let time=0;time<=duration;time+=.125){
      const occupied=[]
      for(const t of traffic){
        if(time<t.start||time>t.doneAt+3.5)continue
        const {line,cars}=consist(rail,t,time)
        if(time>t.doneAt&&cars.every(p=>p.a< -55||p.a>rail.length+55))continue
        const bodies=cars.map(({a,b,angle,kind,scale})=>
          box(a,b,scale*(kind==='engine'?39:kind==='tender'?23:33),bodyWidth*15,Math.cos(angle),Math.sin(angle)))
        for(const car of bodies){
          const where='Смена '+(id+1)+', рейс '+t.id+', секунда '+time
          for(const stop of stops)assert.ok(!overlaps(car,stop),where+' — упор')
          for(const other of occupied)assert.ok(!overlaps(car,other),where+' — соседний состав')
          for(const {ties} of tracks){
            const first=Math.max(0,Math.ceil((car.a-60-ties[0].a)/spacing))
            for(let i=first;i<ties.length&&ties[i].a<=car.a+60;i++){
              const f=ties[i]
              // В пределах общих брусьев остряки и крестовина лежат под составом.
              if(Math.abs(f.b-car.b)>60||Math.abs(f.b-line.side(f.a))<48)continue
              const rails=box(f.a,f.b,spacing/(2*f.dx),gauge/2+3,f.dx,f.dy)
              assert.ok(!overlaps(car,rails),where+' — соседняя ветвь')
            }
          }
        }
        occupied.push(...bodies)
      }
    }
  }
})

test('Смещение упоров сохраняет сроки графика и точки фиксации маршрута',()=>{
  assert.deepEqual(levels.map(l=>l.duration),[
    35,59,78,54,71,85,54,70,91,82,101,122,70,68,64,103,69,
    70,103,127,68,95,93,158,92,124,117,159,81,146,122,196,315
  ])
  for(const {station:s,trains} of levels){
    const rail=yards[s.id]
    for(const t of trains){
      const lane=t.target||(t.secondary?6:0)
      for(const [key] of route(s,t)){
        const p=rail.j[key]
        assert.equal(yardProgress(s,rail.j,lane,p),p)
      }
      const stop=(1-yardProgress(s,rail.j,lane,1))*rail.length
      assert.ok(Math.abs(stop-rail.stop(lane))<1e-8)
    }
  }
})
