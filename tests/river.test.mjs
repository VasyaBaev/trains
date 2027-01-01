import test from 'node:test'
import assert from 'node:assert/strict'
import {unproject} from '../game/railway.mjs'
import {drawRiver,drawWaves,riverOffset,riverPose} from '../game/river.mjs'
import {drawVessels,vessels} from '../game/vessels.mjs'
import {stroke} from '../game/rowing.mjs'
import {Field} from '../game/field.mjs'
import {Shift} from '../game/simulation.mjs'
import {Railway} from '../game/railway.mjs'
import {surroundings} from '../game/neighborhood.mjs'
import {stations,levels} from '../game/campaign.mjs'

function render(left,right,road,id){
  const polygons=[],details=[]
  drawRiver({
    save(){},restore(){},closePath(){},quadraticCurveTo(){},
    beginPath(){this.path=[]},
    lineTo(x,y){this.path.push([x,y])},
    moveTo(x,y){details.push([x,y])},
    ellipse(x,y){details.push([x,y])},
    fill(){if(this.path.length)polygons.push(this.path)}
  },left,right,road,id)
  return {polygons,details}
}

test('Берега и курс судна согласованы с проекцией каждого сечения',()=>{
  for(const {id} of stations){
    const road=id===0?188:id<5?274:444
    const {polygons}=render(-200,3150,road,id)
    const water=polygons.find(path=>{
      const [x,y]=path[0]
      return Math.abs(y+x/2-road-200-riverOffset(x,id,-1))<1e-6
    })
    assert(water)
    for(let i=0;i<water.length/2;i++){
      const near=water[i],far=water.at(-i-1)
      const [a,b]=unproject(...near),[a2,b2]=unproject(...far)
      assert(Math.abs(a-a2)<1e-6)
      assert(b-road>140 && b2-b>=164 && b2-b<=196)
      assert(Math.abs(b-road-200-riverOffset(near[0],id,-1))<1e-6)
      assert(Math.abs(b2-road-380-riverOffset(far[0],id))<1e-6)
      const x=(near[0]+far[0])/2
      const pose=riverPose(x,road,id)
      assert.equal(pose.x,x)
      assert(Math.abs(pose.y-(near[1]+far[1])/2)<1e-6)
      const dy=riverPose(x+.01,road,id).y-riverPose(x-.01,road,id).y
      assert(Math.abs(pose.angle-Math.atan2(dy,.02))<1e-6)
    }
  }
})

test('При прокрутке берега, галька и границы цвета остаются на месте',()=>{
  const first=render(-160,864,188,0),next=render(40,1064,188,0)
  const overlap=points=>points.filter(([x])=>x>=40 && x<=864)
  assert(overlap(first.details).length>20)
  assert.deepEqual(overlap(first.details),overlap(next.details))
  assert.deepEqual(first.polygons.map(overlap),next.polygons.map(overlap))
})

test('Пена остаётся в прибрежной полосе, середина свободна от вспышек',()=>{
  for(const id of [0,2,4,7,8]){
    const road=310
    const {polygons,details}=render(-250,3200,road,id)
    const gap=(x,y)=>{
      const b=y+x/2-road
      return Math.min(Math.abs(b-200-riverOffset(x,id,-1)),Math.abs(b-380-riverOffset(x,id,1)))
    }
    assert.ok(polygons.length>=25)
    for(const [x,y] of details)assert.ok(gap(x,y)<42)
    let waves=0
    const c={save(){},restore(){},beginPath(){},stroke(){},lineTo(x,y){
      // В плоскости стола измеряем отступ по b при том же a.
      // По экранному x берега при крутом изгибе расходятся сильнее.
      const [a,b]=unproject(x,y)
      const [u]=unproject(...polygons[4][0])
      const i=Math.round((a-u)/8)
      if(i<0||i>=polygons[4].length/2)return
      const p=unproject(...polygons[4][i]),q=unproject(...polygons[4].at(-i-1))
      assert.ok(b>=p[1]-2&&b<=q[1]+2)
      assert.ok(Math.min(b-p[1],q[1]-b)<35)
      waves++
    }}
    drawWaves(c,0,2500,road,id,0,true)
    assert.equal(waves,0)
    for(const time of [0,.3,1.9,3.6])drawWaves(c,0,2500,road,id,time,false)
    assert.ok(waves>0)
  }
})

// По ватерлинии, носу, корме и лопасти весла в координатах исходных листов.
const marks={
  liner:[[28,252],[228,168],[195,199],[150,222],[111,234],[66,244],[43,230]],
  barge:[[259,219],[306,246],[491,120],[495,135],[470,104],[372,205]],
  skiff:[[25,174],[74,164],[152,141],[210,112],[243,66]],
  cutter:[[27,455],[78,471],[227,339],[174,390],[145,442]],
  raft:[[10,336],[62,363],[71,367],[249,257],[223,228]],
  launch:[[10,198],[114,161],[213,85],[168,126]]
}

function trace(id,time,center,width,reduced=false,river=300){
  const images=[],wake=[]
  const art={hulls:'hulls',skiff:'skiff',launch:'launch',flotilla:'flotilla'}
  let painting=false
  const c={
    save(){},restore(){},beginPath(){},stroke(){},ellipse(){},fill(){},
    createLinearGradient(){return {addColorStop(){}}},scale(){},clip(){},closePath(){},
    translate(x,y){painting=true;this.x=x;this.y=y},
    rotate(angle){this.angle=angle},
    moveTo(x,y){if(!painting)wake.push([x,y])},
    lineTo(x,y){if(!painting)wake.push([x,y])},
    drawImage(name,sx,sy,sw,sh,dx,dy,w,h){
      if(sw==null)return
      const {x,y,angle}=this
      const cos=Math.cos(angle),sin=Math.sin(angle)
      const kind=name==='hulls'?(sy?'raft':'skiff'):name==='launch'?name:sy?'cutter':sx?'barge':'liner'
      const points=marks[kind].map(([cx,cy])=>{
        const a=(cx-sx)*w/sw+dx,b=(cy-sy)*h/sh+dy
        return [x+a*cos-b*sin,y+a*sin+b*cos]
      })
      images.push({kind,x,y,angle,points})
    }
  }
  drawVessels(c,art,river,id,center,width,time,reduced,(_,draw)=>{painting=false;draw()})
  return {images,wake}
}

test('На пяти реках все ватерлинии, вёсла и следы за кормой остаются внутри берегов',()=>{
  const seen=new Set()
  for(const {id} of stations){
    if(!surroundings(id).river){
      assert.deepEqual(vessels(id,300,1450,3450,0),[])
      continue
    }
    // Сравниваем с многоугольником реальной заливки воды между сечениями Canvas.
    const bank=render(-850,4200,300,id).polygons[4].map(p=>unproject(...p))
    const margin=([x,y])=>{
      const [a,b]=unproject(x,y)
      const i=(a-bank[0][0])/8,j=Math.floor(i)
      const edge=k=>bank.at(k)[1]
      const lo=edge(j)+(edge(j+1)-edge(j))*(i-j)
      const hi=edge(-1-j)+(edge(-2-j)-edge(-1-j))*(i-j)
      return Math.min(b-lo,hi-b)
    }
    for(let tick=0;tick<=660;tick++){
      const {images,wake}=trace(id,tick/4,1450,3450)
      assert.ok(images.length&&wake.length)
      for(const {kind,points} of images){
        seen.add(kind)
        for(const p of points)assert.ok(margin(p)>8,kind+' у берега на станции '+id)
      }
      for(const boat of vessels(id,300,1450,3450,tick/4)){
        if(!boat.hull.crew)continue
        const {anchor,elapsed,push}=stroke(boat)
        if(elapsed<=push)assert.ok(margin(anchor)>8)
      }
      for(const p of wake)assert.ok(margin(p)>4,'след у берега на станции '+id)
    }
  }
  assert.deepEqual(seen,new Set(Object.keys(marks)))
})

test('У лодочника на Анимас плавный курс, прокрутка не сдвигает суда, неподвижные суда без следа',()=>{
  let last
  for(let tick=0;tick<=122*4;tick++){
    const t=tick/4,u=1960-t*19
    const {images,wake}=trace(4,t,u,100)
    assert.equal(images.length,1)
    const boat=images[0]
    assert.equal(boat.kind,'skiff')
    if(last){
      assert.ok(last.x>boat.x&&last.y<boat.y)
      assert.ok(Math.abs(last.angle-boat.angle)<.03)
    }
    last=boat
    assert.ok(wake.length)
    for(const [x,y] of wake)assert.ok(x>boat.x&&y<boat.y)
  }
  for(const id of [0,2,4,7,8]){
    const initial=trace(id,0,1559,1024)
    const wide=trace(id,0,1680,1800)
    for(const boat of initial.images)assert.ok(wide.images.some(b=>b.x===boat.x&&b.y===boat.y&&b.kind===boat.kind))
    const still=trace(id,0,1559,1024,true)
    assert.deepEqual(still.images,initial.images)
    assert.deepEqual(trace(id,35,1559,1024,true),still)
    assert.deepEqual(still.wake,[])
  }
})

test('Встречные катера расходятся с пассажирскими и грузовыми судами на разных сторонах русла',()=>{
  for(const id of [7,8]){
    const met=new Set()
    for(let tick=0;tick<=660;tick++){
      const fleet=vessels(id,300,1450,3450,tick/4)
      for(const boat of fleet.filter(b=>b.speed>0)){
        assert.equal(boat.kind,'cutter')
        for(const other of fleet.filter(b=>b.speed<0)){
          const reach=boat.hull.half+other.hull.half
          if(Math.abs(boat.u-other.u)>reach)continue
          met.add(other.kind)
          const across=b=>unproject(b.x,b.y)[1]
          assert.ok(across(boat)-across(other)>boat.hull.beam+other.hull.beam)
        }
      }
    }
    assert.deepEqual(met,new Set(['liner',id===7?'launch':'barge']))
  }
})

test('В начальном окне каждого речного уровня есть судно над бегунком на планшете',t=>{
  const saved=globalThis.window
  globalThis.window={devicePixelRatio:1}
  t.after(()=>{if(saved===undefined)delete globalThis.window;else globalThis.window=saved})
  for(const s of stations.filter(s=>surroundings(s.id).river)){
    const shift=new Shift(levels.find(l=>l.station===s))
    const j=shift.junctions,rail=new Railway(s,j)
    for(const [w,h] of [[1024,768],[768,1024]]){
      const ctx=new Proxy({measureText:text=>({width:text.length*8})},{get:(o,k)=>o[k]??(()=>{})})
      const f=Object.assign(Object.create(Field.prototype),{
        shift,s,j,rail,l:rail.length,canvas:{clientWidth:w,clientHeight:h},center:0,
        district:surroundings(s.id),back:{getContext:()=>ctx},throws:{}
      })
      f.resize()
      f.focus(s.id?'Б':'А',true)
      f.landscape()
      const boats=vessels(s.id,f.river,f.center,w/f.z,0)
      assert.ok(boats.some(b=>{
        const [x,y]=f.screen(b.x,b.y)
        const r=b.hull.half*1.3*f.z
        return x>r&&x<w-r&&y>h*.25+r&&y<h-74-r/2
      }),s.name+' '+w)
    }
  }
})

test('У весла и шеста обе кисти на древке. Опора неподвижна до выхода из воды',()=>{
  for(const [id,start,kind] of [[4,1960,'skiff'],[0,686,'raft']]){
    const find=t=>vessels(id,148,start,175,t).find(b=>b.kind===kind)
    const first=stroke(find(0))
    let highest=0,travel=0,hand=0,last
    for(let i=0;i<=180;i++){
      const boat=find(first.period*i/180)
      const p=stroke(boat)
      const [x,y]=p.tip
      const [a,b]=p.upper
      const [u,v]=p.lower
      assert.ok(Math.abs((x-a)*(v-b)-(y-b)*(u-a))<1e-6)
      assert.ok(Math.hypot(a-u,b-v)>5)
      const angle=boat.angle+Math.atan(boat.hull.slope)
      const point=[boat.x+x*Math.cos(angle)-y*Math.sin(angle),
        boat.y+boat.bob(boat.t)+x*Math.sin(angle)+y*Math.cos(angle)]
      if(boat.t<=first.push){
        assert.ok(Math.hypot(point[0]-first.anchor[0],point[1]-first.anchor[1])<1e-6)
        travel=Math.max(travel,x-first.tip[0])
      }
      if(last)assert.ok(Math.hypot(point[0]-last[0],point[1]-last[1])<1.5)
      last=point
      highest=Math.max(highest,p.lift)
      hand=Math.max(hand,Math.hypot(u-first.lower[0],v-first.lower[1]))
    }
    assert.ok(travel>12&&highest>.99&&hand>5)
  }
})
