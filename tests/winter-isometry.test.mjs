import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stations} from '../game/campaign.mjs'
import {neighborhood} from '../game/neighborhood.mjs'
import {bankAt} from '../game/river.mjs'
import {stationSite} from '../game/station.mjs'
import {footprint} from '../game/depth.mjs'
import {platform,landing,passengerPosition} from '../game/platforms.mjs'
import {consist} from '../game/consist.mjs'
import {winterLevels,winterStation} from '../game/winter-campaign.mjs'
import {Railway,project,unproject,gauge,bufferFace} from '../game/railway.mjs'
import {junctions,route} from '../game/simulation.mjs'
import {heading,platformCast} from '../game/walkers.mjs'
import {rims,bankShear} from '../game/drifts.mjs'
import {crossing,drawOwl,flight,crateLid,byLake,passScenery} from '../game/snow.mjs'

test('У всех трёх пролётов общая ось со входным путём и равные отступы от рельсов',()=>{
  const rail=new Railway(winterStation,junctions(winterStation))
  const {start,step,spans,outer,inner,drop}=crossing
  assert.equal(spans,3)
  assert.ok(drop>64)
  for(let i=0;i<=spans*4;i++){
    const a=start+step*i/4
    for(const branch of [0,1,2,3]){
      const {b,dy}=rail.line(branch).frame(a)
      assert.equal(dy,0)
      assert.equal(b-inner,outer-b)
      assert.ok(outer-b>gauge/2)
    }
    const [x,y]=project(a,outer)
    const [u,v]=project(a,inner)
    assert.ok(Math.abs(y-v+(x-u)/2-(outer-inner))<1e-8)
  }
})

test('Направление совы совпадает с направлением человека на той же траектории',()=>{
  const axes=[[-1,1],[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0]]
  for(const [col,pair] of axes.entries())assert.equal(heading(...unproject(...project(...pair))),col)
  const poses=Array.from({length:8},()=>new Set())
  let last=flight(3)
  for(let i=301;i<2000;i++){
    const t=i/100
    const now=flight(t),next=flight(t+.00001),prev=flight(t-.00001)
    const delta=unproject(next.x-prev.x,next.y-prev.y)
    assert.equal(now.col,heading(...delta))
    assert.ok(Math.hypot(now.x-last.x,now.y-last.y)<2)
    assert.ok([0,1,7].includes((now.col-last.col+8)%8))
    poses[now.col].add(now.row)
    last=now
  }
  for(const frames of poses)assert.deepEqual(frames,new Set([0,1,2,3,4,5]))
})

test('Кадры полёта, посадки и покоя лежат внутри листа и привязаны к посылке',()=>{
  const b=readFileSync(new URL('../assets/winter-owl.webp',import.meta.url))
  assert.equal(b.toString('ascii',12,16),'VP8X')
  const art={'winter-owl':{width:b.readUIntLE(24,3)+1,height:b.readUIntLE(27,3)+1}}
  const field={perch:[211,320],shift:{time:0},reduced:false}
  const ctx={beginPath(){},ellipse(){},fill(){},drawImage(atlas,u,v,w,h,x,y,d,e){
    const p=flight(field.shift.time,field.reduced)
    assert.equal(w,h)
    assert.equal(d,e)
    assert.equal(atlas.height,h*7)
    assert.equal(u,p.col*w)
    assert.equal(v,p.row*h)
    assert.ok(u>=0&&v>=0&&u+w<=atlas.width&&v+h<=atlas.height)
    if(p.row===6){
      assert.ok(Math.abs(x+[77,82][p.col]*d/160-211)<1e-8)
      assert.ok(Math.abs(y+133*e/160-320)<1e-8)
    }else{
      assert.ok(Math.abs(x+d/2-p.x-211)<1e-8&&Math.abs(y+54-p.y-320)<1e-8)
    }
  }}
  for(const reduced of [false,true]){
    field.reduced=reduced
    for(let i=0;i<2200;i++){
      field.shift.time=i/100
      drawOwl(ctx,art,field)
      if(reduced)assert.deepEqual(flight(i/100,true),flight(0))
    }
  }
  assert.deepEqual(flight(20),flight(0))
  assert.deepEqual(flight(22),flight(0))
  assert.equal(flight(1.2).col,1)
})

test('Лапы совы опираются на крышку и крылья складываются у ящика',()=>{
  for(const size of [52,60,120]){
    const [x,y]=crateLid({x:275,y:-130,size})
    assert.ok(Math.abs((x-275)/size+0.5-83/180)<1e-8)
    assert.ok(Math.abs((y+130)/size+.83-29/180)<1e-8)
  }
  for(const t of [3,19.999,25,41.999])assert.equal(flight(t).row,5)
})

test('Кромки сугробов идут вдоль двух осей, растения не попадают на лёд под виадуком',()=>{
  for(const [i,[x,y,u,v]] of rims.entries()){
    assert.ok(Math.abs((v-y)/(u-x)+bankShear(i)-(i<3?-.5:42/116))<1e-9)
  }
  const {start,step,spans,outer,drop}=crossing
  for(let i=0;i<120;i++){
    const t=i*Math.PI/60
    const [x,y]=project(start+step*spans/2+150*Math.cos(t),outer+33+106*Math.sin(t))
    assert.ok(byLake(x,y+drop))
  }
  assert.equal(byLake(...project(80,60)),false)
})

test('Корни деревьев и основания камней не лежат на льду при панорамировании',()=>{
  const ctx=new Proxy({
    canvas:{ownerDocument:{createElement:()=>({getContext:()=>ctx})}},
    createLinearGradient:()=>({addColorStop(){}})
  },{get:(target,key)=>target[key]??(()=>{})})
  const art={snow:{height:448},'winter-drifts':{width:768},'winter-ice':{}}
  for(const left of [-450,0,660]){
    const pass=passScenery(ctx,art,winterStation,left,1280,-960,1200)
    assert.ok(pass.objects.length>10)
    for(const o of pass.objects)assert.ok(!byLake(o.x,o.y,o.size*.44))
    for(const s of [stations[0],stations[4]]){
      const j=junctions(s),rail=new Railway(s,j)
      const high=Math.min(rail.line(1).side(0),j.В?rail.line(3).side(0):Infinity)
      const low=rail.line(j.Б?0:2).side(0)
      const {objects,waterline}=neighborhood(ctx,art,s,high,low,left,1280,-960,1200,true)
      const trees=objects.filter(o=>o.name==='town'&&o.index<=3||o.name==='regions'&&o.index===4)
      assert.ok(trees.length>0)
      for(const {x,y,size} of trees){
        const [a,b]=unproject(x,y)
        for(const u of [a-size*.23,a,a+size*.23]){
          assert.ok(b+size*.23<=bankAt(u,waterline,s.id,-1)||b-size*.23>=bankAt(u,waterline,s.id,1))
        }
      }
    }
  }
})

test('Перрон у упора охватывает вагон и здание, проход от дверей свободен',()=>{
  const rail=new Railway(winterStation,junctions(winterStation))
  const deck=platform(rail,1)
  const {hall,entrance}=stationSite(rail,deck,true)
  const foot=footprint(hall)
  assert.ok(deck.start<=rail.stop(1)+bufferFace)
  assert.ok(deck.end<rail.length*(1-rail.j.А))
  assert.ok(rail.length>crossing.start+crossing.spans*crossing.step+60)
  assert.ok(crossing.start>rail.length*(1-rail.j.Б))
  for(let t=0;t<77;t+=.2){
    for(const p of platformCast(deck,t)){
      assert.ok(p.a>deck.start&&p.a<deck.end)
      assert.ok(p.b>foot.b1&&p.b<deck.outer)
    }
  }
  const stops=winterLevels.flatMap(l=>l.trains).filter(t=>t.target===1)
  assert.ok(stops.length>0)
  for(const t of stops){
    const parked={...t,phase:'done',chosen:Object.fromEntries(route(winterStation,t))}
    const stop=landing(rail,t,consist(rail,parked,t.end))
    assert.ok(foot.a0<stop.door&&stop.door<foot.a1)
    for(const index of [0,1]){
      for(let frame=0;frame<240;frame++){
        const p=passengerPosition(stop,index,frame/60,false)
        assert.ok(p.a>=deck.start&&p.a<=deck.end)
        assert.ok(p.b>=foot.b1&&p.b<=stop.sill)
        if(p.z===0)assert.ok(p.b>=deck.inner&&p.b<=deck.outer)
      }
      for(const reduced of [false,true]){
        const p=passengerPosition(stop,index,3.8,reduced)
        assert.ok(!p.walking&&Math.abs(p.a-entrance.a)<=9&&Math.abs(p.b-entrance.b)<1e-8)
      }
    }
  }
})
