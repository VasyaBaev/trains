import test from 'node:test'
import assert from 'node:assert/strict'
import {languages} from '../game/locale.mjs'
import {levels,engines,wagons,stations} from '../game/campaign.mjs'

for(const code of Object.keys(languages).filter(code=>code!=='ru')){
  test('Complete campaign translation · '+code, async()=>{
    const data=(await import('../game/locales/campaign-'+code+'.mjs')).default
    assert.deepEqual(data.stations.map(s=>s.length),stations.map(s=>3+s.cities.length))
    assert.deepEqual(data.shifts.map(s=>s.length),levels.map(()=>2))
    assert.deepEqual(data.engines.map(s=>s.length),engines.map(()=>3))
    assert.equal(data.wagons.length,wagons.length)
    for(const line of Object.values(data).flat(2)){
      assert.ok(typeof line==='string'&&line.trim().length)
      assert.doesNotMatch(line,/[А-Яа-яЁё]|undefined/)
    }
    const numbers=s=>s.match(/\d+/g)?.sort()??[]
    for(const l of levels)assert.deepEqual(numbers(data.shifts[l.id][1]),numbers(l.tip))
  })
}
