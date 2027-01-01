import test from 'node:test'
import assert from 'node:assert/strict'
import {engines,levels} from '../game/campaign.mjs'
import {engineFacts} from '../game/engine-facts.mjs'
import {debutModels,collection,engraving,speedRank} from '../game/album.mjs'
import {axles} from '../game/rolling.mjs'

test('Дебют каждой модели происходит один раз, в Хановере — два новых листа',()=>{
  const appearances=levels.flatMap(l=>debutModels(l).map(id=>[l.id+1,id]))
  assert.deepEqual(appearances,[[1,0],[2,2],[2,1],[4,3],[7,4],[10,5],[17,6],[29,7]])
  for(const l of levels){
    const current=collection(l.id)
    for(const t of l.trains)assert.ok(current.includes(t.model))
    assert.deepEqual(current.filter(i=>!collection(l.id-1).includes(i)),debutModels(l).sort())
  }
})

test('Альбом указывает год постройки, оси соответствуют модели',()=>{
  assert.equal(engineFacts.length,engines.length)
  for(const [id,[name]] of engines.entries()){
    const facts=engineFacts[id]
    const plate=engraving(id,true)
    for(const value of [name,facts.year,facts.wheels,facts.builder,facts.detail])assert.ok(plate.includes(value))
    const wheels=axles({kind:'engine',id,west:false})
    const driven=wheels.filter(([,r])=>r>5)
    const n=driven.length
    assert.equal(facts.wheels,[(wheels.length-n)*2,n*2,0].join('-'))
    assert.equal(new Set(driven.map(([,r])=>r)).size,1)
  }
})

test('Шкала на карточке и в альбоме сравнивает скорость без обещания времени прибытия',()=>{
  const order=engines.map((_,id)=>id).sort((a,b)=>speedRank(a)-speedRank(b))
  assert.deepEqual(order,[5,0,1,2,4,3,7,6])
  for(const [index,id] of order.entries()){
    const rank=index+1
    assert.equal(speedRank(id),rank)
    for(const large of [false,true]){
      const sheet=engraving(id,large)
      assert.ok(sheet.includes(engineFacts[id].pace))
      assert.ok(sheet.includes('aria-valuenow="'+rank+'"'))
      assert.equal(sheet.match(/class="filled"/g).length,rank)
      assert.equal(sheet.match(/class="(filled|empty)"/g).length,engines.length)
      assert.match(sheet,/Медленно.*Быстро/)
      assert.doesNotMatch(sheet,/от въезда до прибытия|\d+ с(екунд|<)/)
    }
  }
})
