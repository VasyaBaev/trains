import test from 'node:test'
import assert from 'node:assert/strict'
import {pins,locations,leg,pose,routes} from '../game/atlas.mjs'
import {stations,engines} from '../game/campaign.mjs'
import {Field} from '../game/field.mjs'

test('С начала кампании видны все перегоны, номера станций разделены',()=>{
  assert.equal(pins.length,stations.length)
  assert.equal(locations.length,pins.length)
  for(const [i,[x,y]] of pins.entries()){
    assert.ok(x>6&&x<144&&y>6&&y<94)
    for(const [px,py] of pins.slice(i+1))assert.ok(Math.hypot(px-x,py-y)>14)
    if(i+1===pins.length)continue
    const route=leg(i)
    assert.ok(route.startsWith('M'+pins[i]+' C'))
    assert.ok(route.endsWith(' '+pins[i+1]))
    assert.ok(route.includes(' S'))
  }
  for(const unlocked of [0,3,9]){
    const svg=routes(unlocked)
    assert.equal(svg.match(/data-leg=/g).length,stations.length-1)
    assert.equal((svg.match(/class="open"/g)||[]).length,unlocked)
    assert.equal((svg.match(/class="future"/g)||[]).length,stations.length-1-unlocked)
  }
})

test('На карте паровоз и устье трубы следуют повороту, обратный ход зеркален',()=>{
  for(const id of engines.keys()){
    for(const dy of [-1,0,1]){
      const left=pose(10,10,-1,dy,1,7,id,3)
      const right=pose(10,10,1,dy,-1,7,id,3)
      assert.equal(left.angle,-right.angle)
      assert.ok(Math.abs(left.outlet[0]+right.outlet[0]-20)<1e-8)
      assert.equal(left.outlet[1],right.outlet[1])
      assert.ok(left.outlet[1]<10)
    }
  }
})

test('Бегунок меняет центр и цель синхронно, сохраняет поперечное смещение',()=>{
  const f={min:125,max:1525,cross:23}
  for(const k of [-.2,0,.16,.5,.73,1,1.4]){
    f.dirty=false
    Field.prototype.scrub.call(f,k)
    assert.equal(f.center,125+1400*Math.max(0,Math.min(k,1)))
    assert.equal(f.goal,f.center)
    assert.equal(f.cross,23)
    assert.equal(f.dirty,true)
  }
  f.max=f.min
  Field.prototype.scrub.call(f,.5)
  assert.equal(f.center,f.min)
})
