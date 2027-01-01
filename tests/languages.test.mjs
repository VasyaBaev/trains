import test from 'node:test'
import assert from 'node:assert/strict'
import {languages,loadPack} from '../game/locale.mjs'
import {uiText} from '../game/locales/ui.mjs'
import {report,paper} from '../game/locales/news.mjs'
import {levels,engines,wagons,stations} from '../game/campaign.mjs'

for(const code of Object.keys(languages).filter(code=>code!=='ru')){
  test('Complete campaign translation · '+code, async()=>{
    const pack=await loadPack(code)
    const data=pack.campaign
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
    if(!pack.ui)return
    const keys=o=>Object.keys(o).sort()
    const valid=value=>{
      if(typeof value==='function')return
      if(typeof value==='object')return Object.values(value).forEach(valid)
      assert.ok(typeof value==='string'&&value.trim().length)
      assert.doesNotMatch(value,/[А-Яа-яЁё]|undefined|[<>]/)
    }
    assert.deepEqual(keys(pack.ui),keys(uiText))
    assert.deepEqual(keys(pack.report),keys(report))
    assert.deepEqual(keys(pack.paper),keys(paper))
    assert.deepEqual(pack.help.map(pair=>pair.length),[2,2,2,2])
    assert.equal(pack.paper.alt.length,4)
    assert.deepEqual(pack.directions.map(pairs=>pairs.length),[0,1,1,1,1,2,2,2,2,2])
    for(const pair of pack.directions.flat())assert.equal(pair.length,2)
    valid(pack)
    for(const n of [0,1,2,3,5,11,21,59,100]){
      valid(pack.formatSeconds(n))
      assert.deepEqual(numbers(pack.formatShift(n,33)),[String(n),'33'].sort())
      assert.deepEqual(numbers(pack.formatCount(n,33)),[String(n),'33'].sort())
    }
    const who=pack.paper.subject(pack.ui.passenger,7,'Atlantic','passenger')
    assert.match(who,/Atlantic/)
    for(const key of ['collision','derail','wrongExit','late','missed','wrongBay']){
      const [headline,body]=pack.paper[key]
      const lead=key==='wrongBay'?body(who,1,pack.paper.crowd.passenger,2):body(who,1,2)
      valid([headline,lead])
      assert.match(lead,/Atlantic/)
      if(key==='derail'||key==='wrongBay')assert.deepEqual(numbers(lead),['1','2','7'])
    }
  })
}
