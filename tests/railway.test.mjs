import test from 'node:test'
import assert from 'node:assert/strict'
import {stations} from '../game/campaign.mjs'
import {gauge,project,unproject,Railway} from '../game/railway.mjs'
import {junctions} from '../game/simulation.mjs'
import {blade,sleepers,turnouts} from '../game/turnouts.mjs'
import {drawTracks,drawSwitch,strip} from '../game/track.mjs'

const yards=stations.map(s=>new Railway(s,junctions(s)))
const branches={А:[1,2],Б:[0,1],В:[1,3],Г:[6,4],Д:[0,5]}
const delta=([a,b],[x,y])=>[a-x,b-y]
const midpoint=([a,b],[x,y])=>[(a+x)/2,(b+y)/2]
const dot=([a,b],[x,y])=>a*x+b*y
function near(value,expected,epsilon=1e-7){
  assert.ok(Math.abs(value-expected)<=epsilon,`Получено ${value}, ожидалось ${expected} ± ${epsilon}`)
}
function samePoint(p,q,epsilon){
  near(Math.hypot(...delta(p,q)),0,epsilon)
}

// Получаем вершины, которые действительно отправлены на Canvas.
function recorder(){
  const polygons=[],planks=new Set()
  return {
    polygons,planks,
    beginPath(){this.path=[]},
    lineTo(x,y){this.path.push([x,y])},
    closePath(){},ellipse(){},arc(){},stroke(){},
    // Два костыля рисуются после верхней грани и блика на её кромке.
    fillRect(x,y,w){if(w===2.6)planks.add(polygons.at(-2))},
    fill(){if(this.path.length)polygons.push(this.path)}
  }
}

test('Шпалы следуют короткой стене, рельсы сохраняют исходный ракурс 2:1',()=>{
  assert.deepEqual(project(100,0),[100,-50])
  samePoint(project(0,100),[116,42])
  for(const p of [[0,0],[100,-100],[-38.5,713.25],[321.75,-88]]){
    samePoint(unproject(...project(...p)),p)
  }
})

test('Головки рельсов сохраняют колею и лежат на нормали к кривой',()=>{
  assert.equal(gauge,28)
  for(const rail of yards)for(const {lane,frames} of rail.tracks(0,rail.length)){
    const c=recorder(),line=rail.line(lane)
    for(const d of [-gauge/2,gauge/2])strip(c,frames,d,2.25,'rail')
    for(const [i,f] of frames.entries()){
      const [left,right]=c.polygons.map(points=>unproject(...midpoint(points[i],points.at(-1-i))))
      const across=delta(right,left)
      const tangent=[.2,line.side(f.a+.1)-line.side(f.a-.1)]
      near(Math.hypot(...across),gauge)
      near(dot(across,tangent),0)
      samePoint(midpoint(left,right),[f.a,line.side(f.a)])
    }
  }
})

test('Обычные шпалы стоят по нормали, на развилке лежит один ряд общих брусьев',()=>{
  for(const rail of yards){
    const c=recorder()
    drawTracks(c,rail,0,rail.length)
    const joints=Object.values(turnouts(rail))
    const paths=rail.tracks(-620,rail.length+340)
    const timbers=sleepers(paths,joints)
    assert.equal(c.planks.size,timbers.length)
    assert.ok(timbers.length<paths.flatMap(path=>path.ties).length)
    let i=0
    for(const points of c.planks){
      const [a,b,d,e]=points.map(p=>unproject(...p))
      const across=delta(b,a),along=delta(e,a)
      near(dot(across,along),0)
      samePoint(delta(d,e),across)
      const {frame:f,from,to,tilt,shared}=timbers[i++]
      near(Math.hypot(...across),to-from)
      near(dot(across,[f.dx,f.dy]),0)
      samePoint(midpoint(a,e),unproject(...f.point(from)))
      if(shared)near(across[0],0)
      if(tilt===1)near(to-from,gauge+16)
    }
    for(const joint of joints){
      const support=timbers.filter(t=>t.head===joint.key)
      assert.equal(support.length,2)
      near(support[1].frame.a-support[0].frame.a,14)
      const common=timbers.filter(t=>t.shared&&!t.head&&Math.abs(t.frame.b-joint.b)<40&&
        (t.frame.a-joint.a)*joint.dir>0&&Math.abs(t.frame.a-joint.a)<joint.frog*1.6)
      common.sort((a,b)=>(a.frame.a-b.frame.a)*joint.dir)
      assert.ok(common.length>=3)
      for(let k=1;k<common.length;k++){
        near(Math.abs(common[k].frame.a-common[k-1].frame.a),14)
        assert.ok(common[k].to-common[k].from>=common[k-1].to-common[k-1].from)
      }
    }
  }
})

test('Остряки отводятся парой, пятки неподвижны, обе нити сходятся в центре крестовины',()=>{
  for(const rail of yards)for(const j of Object.values(turnouts(rail))){
    assert.ok(j.frog>40)
    const deltas=[]
    for(const arm of j.arms){
      const first=blade(j,arm,0),last=blade(j,arm,1)
      near(first.at(-1).offset,last.at(-1).offset)
      near(first.at(-1).offset,gauge/2*arm.side)
      assert.ok(first[0].width<first.at(-1).width)
      deltas.push(first[0].offset-last[0].offset)
      const center=arm.line.frame(arm.cross).point(arm.side*gauge/2)
      samePoint(center,j.center,.001)
    }
    near(deltas[0],deltas[1])
    near(Math.abs(deltas[0]),5.2)
  }
})

test('У каждой стрелки ветви и остряки без разрывов сходятся на общей оси',()=>{
  for(const rail of yards)for(const [key,p] of Object.entries(rail.j)){
    const [main,branch]=branches[key].map(lane=>rail.line(lane))
    const at=(1-p)*rail.length,sign=key==='Д'?1:-1
    const spur=({А:2,Б:1,В:3,Г:6,Д:5})[key]
    const path=rail.tracks(0,rail.length).find(t=>t.lane===spur)
    const end=key==='Д'?path.frames[0]:path.frames.at(-1)
    samePoint(end.point(),project(at,main.side(at)))
    near(main.side(at),branch.side(at))
    near(main.side(at-sign*12),branch.side(at-sign*12))
    near(main.frame(at).dy,branch.frame(at).dy,.002)
    assert.ok(Math.abs(main.side(at+sign*80)-branch.side(at+sign*80))>1)
    for(const state of [0,1]){
      const c=recorder()
      drawSwitch(c,rail,key,state)
      // Самые длинные полосы — указатель выбранного направления.
      const points=c.polygons.reduce((a,b)=>a.length>=b.length?a:b)
      const line=state?branch:main
      const [x0,y0]=midpoint(points[0],points.at(-1))
      const [expectedX,expectedY]=project(at,line.side(at))
      near(x0,expectedX)
      const height=expectedY-y0
      assert.ok(height>=0 && height<8)
      for(let i=0;i<points.length/2;i++){
        const [x,y]=midpoint(points[i],points.at(-1-i))
        const [a,b]=unproject(x,y+height)
        if(!i)near(a,at)
        else assert.ok((a-at)*sign>0)
        near(b,line.side(a))
      }
    }
  }
})

test('Путь к другому городу непрерывно продолжает каждую платформу через Д',()=>{
  for(const rail of yards.filter(rail=>rail.j.Д))for(const lane of [1,2,3]){
    const exit=rail.line(lane,true)
    const at=(1-rail.j.Д)*rail.length
    for(const a of [0,at-20,at,at+20,rail.length]){
      near(exit.side(a),rail.line(a<=at?lane:5).side(a))
    }
  }
})

test('Обе оси проходят повороты плавно, центр кузова лежит на хорде между ними',()=>{
  for(const rail of yards){
    const lines=rail.tracks(0,rail.length).map(path=>rail.line(path.lane))
    if(rail.j.Д)for(const lane of [1,2,3])lines.push(rail.line(lane,true))
    for(const line of lines){
      const half=22
      let last=null,previousAxle=null,turned=false
      for(let d=0;d<=line.distance(rail.length);d+=2){
        const pose=line.pose(d,half)
        const rear=line.at(d-half),front=line.at(d+half)
        near(line.distance(rear[0]),d-half)
        near(line.distance(front[0]),d+half)
        near(rear[1],line.side(rear[0]))
        near(front[1],line.side(front[0]))
        samePoint(unproject(pose.x,pose.y),midpoint(rear,front))
        const chord=delta(front,rear)
        near(dot(chord,[Math.cos(pose.angle),Math.sin(pose.angle)]),Math.hypot(...chord))
        if(last){
          assert.ok(Math.abs(pose.angle-last.angle)<.04)
          near(Math.hypot(pose.a-last.a,pose.b-last.b),2,.05)
          near(Math.hypot(...delta(front,previousAxle)),2,.005)
        }
        if(Math.abs(pose.angle)>.05)turned=true
        last=pose
        previousAxle=front
      }
      assert.ok(turned,`Нет поворота у станции ${rail.s.name}`)
    }
  }
})
