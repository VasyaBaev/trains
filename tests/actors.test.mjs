import test from 'node:test'
import assert from 'node:assert/strict'
import {stepPose,wheelAngle} from '../game/actors.mjs'

import {heading,turnToward,walkFrame,platformCast} from '../game/walkers.mjs'
import {crossX} from '../game/railway.mjs'

function close(actual,expected){
  assert(Math.abs(actual-expected)<1e-8,`${actual} ≠ ${expected}`)
}

test('Во время опоры копыта не скользят по дороге 2:1',()=>{
  for(const [stride,stance,direction] of [[116,.59,-1]]){
    const first=stepPose(0,stride,0,stance,27)
    for(let frame=1;frame<=24;frame++){
      const distance=frame/24*stride*stance
      const {forward,up}=stepPose(distance,stride,0,stance,27)
      close(up,0)
      close(direction*(distance+forward),direction*first.forward)
      close((distance+forward)/2-up,first.forward/2)
    }
  }
})

test('Граница шага непрерывна, копыта поднимаются поочерёдно',()=>{
  const stride=116,stance=.59,lift=31
  const leg=(cycle,id)=>stepPose(cycle*stride,stride,id/4,stance,lift)
  for(let i=0;i<4;i++){
    const top=(1+stance)/2-i/4
    close(leg(top,i).up,lift)
    close(leg(top,i+2).up,0)
    close(leg(top+1,i).up,lift)
    const before=leg(1-i/4-1e-12,i),after=leg(1-i/4+1e-12,i)
    close(before.forward,after.forward)
    close(before.up,after.up)
  }
})

test('Фаза колеса считается по пути независимо от размера и частоты кадров',()=>{
  for(const radiusX of [25,37]){
    for(const size of [46,79,120]){
      const rx=radiusX*size/360
      const circumference=2*Math.PI*rx
      close(wheelAngle(circumference,rx),-Math.PI*2)
      close(wheelAngle(circumference/4,rx),-Math.PI/2)
      close(wheelAngle(8,rx)+wheelAngle(13,rx),wheelAngle(21,rx))
    }
  }
})

test('Восемь ракурсов различают движение к зрителю, вдоль осей и за спину',()=>{
  const vectors=[[-1,1],[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0]]
  for(const [i,v] of vectors.entries()){
    assert.equal(heading(...v),i)
    for(let j=0;j<8;j++){
      const n=Math.min(Math.abs(i-j),8-Math.abs(i-j))
      const frames=Array.from({length:20},(_,t)=>turnToward(i,j,t/19))
      assert.equal(frames[0],i)
      assert.equal(frames.at(-1),j)
      assert.equal(new Set(frames).size,n+1)
    }
    const rows=[0,1,2,3,4].map(k=>walkFrame({direction:i,walking:true,distance:k*49/4},100).row)
    assert.deepEqual(rows,[0,1,0,2,0])
  }
})

test('Носильщик, дежурный и попутчики поворачивают на настиле, обходят проём и остаются в границах',()=>{
  const edge=-132
  const faces=new Set(),directions=new Map()
  let before=platformCast(edge,0)
  for(let t=1;t<=2400;t++){
    const row=platformCast(edge,t/60)
    for(const [i,p] of row.entries()){
      const u=p.a+crossX*edge,v=edge-p.b
      assert.ok(u>=-60 && u<=360 && v>=5 && v<=106)
      assert.ok(Math.abs(u-63*crossX)>21 || Math.abs(v-63)>10)
      const d=Math.hypot(p.a-before[i].a,p.b-before[i].b)
      assert.ok(d<.36)
      const delta=Math.abs(p.direction-before[i].direction)
      assert.ok(delta<=1 || delta===7)
      if(!directions.has(p.id))directions.set(p.id,new Set())
      directions.get(p.id).add(p.direction)
      if(p.walking)faces.add(p.direction)
    }
    before=row
  }
  assert.equal(faces.size,8)
  for(const set of directions.values())assert.ok(set.size>=5)
})

test('В режиме уменьшенного движения на перроне отсутствует ходьба',()=>{
  for(const greeting of [0,1]){
    const rest=platformCast(-98,0,greeting,true)
    assert.ok(rest.every(p=>!p.walking))
    assert.deepEqual(platformCast(-98,74,greeting,true),rest)
  }
})
