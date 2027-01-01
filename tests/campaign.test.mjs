import test from 'node:test'
import assert from 'node:assert/strict'
import {levels,stations,engines,wagons} from '../game/campaign.mjs'
import {Shift,route,junctions} from '../game/simulation.mjs'

test('10 станций, 33 смены, 8 локомотивов и полное покрытие типов вагонов',()=>{
  assert.equal(stations.length,10)
  assert.equal(levels.length,33)
  const trains=levels.flatMap(l=>l.trains)
  assert.equal(new Set(trains.map(t=>t.model)).size,8)
  assert.equal(new Set(trains.map(t=>t.wagon)).size,8)
  assert(trains.every(t=>engines[t.model] && wagons[t.wagon]))
  assert.deepEqual(levels[0].trains.map(t=>[t.end,t.target]),[[20,2],[30,1]])
  assert.equal(levels[0].duration,35)
  assert(levels.some(l=>l.trains[1].start>0 && l.trains[1].end<l.trains[0].end))
})

// Воспроизводим график только внешними касаниями. Перемещение между рычагами тоже занимает время.
for(const l of levels) test('Смена '+(l.id+1)+' · '+l.title,()=>{
  const shift=new Shift(l)
  const j=junctions(l.station)
  const moves=[]
  for(const t of l.trains){
    for(const [key,value] of route(l.station,t)){
      moves.push({at:t.start+t.travel*j[key],key,value,x:j[key]})
    }
    if(t.exit!=null){
      moves.push({at:t.ready+3,key:'signal',id:t.id,x:1})
      moves.push({at:t.ready+3+t.travel*(1-j.Д),key:'Д',value:t.exit,x:j.Д})
    }
  }
  let last=.5
  let hand=0
  for(const m of moves.sort((a,b)=>a.at-b.at)){
    const signal=m.key==='signal'
    if(!signal && shift.points[m.key]===m.value) continue
    const swipe=Math.abs(last-m.x)*l.station.span*.85
    const earliest=hand+swipe+.8
    const when=signal ? m.at : Math.max(earliest,m.at-2,(shift.locks[m.key]||0)+.05)
    assert(when<=m.at-(signal?0:.3) && earliest<=m.at,JSON.stringify({m,when,earliest}))
    shift.advance(when-shift.time)
    assert(signal?shift.release(m.id):shift.toggle(m.key),JSON.stringify({m,now:shift.time,fail:shift.finished}))
    last=m.x
    hand=when
  }
  shift.advance(l.duration)
  assert.equal(shift.finished?.kind,'win',JSON.stringify(shift.finished))
  assert(shift.trains.every(t=>t.phase==='done'))
})
