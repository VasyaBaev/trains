import test from 'node:test'
import assert from 'node:assert/strict'
import {levels} from '../game/campaign.mjs'
import {Shift,junctions,route,trainLength} from '../game/simulation.mjs'
import {Railway} from '../game/railway.mjs'
import {consist,outlet} from '../game/consist.mjs'

const make=s=>new Railway(s,junctions(s))
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} ≠ ${b}`)

test('Расстояние между крайними осями совпадает с длиной блокировки для каждого рейса',()=>{
  for(const {station,trains} of levels){
    const rail=make(station)
    for(const t of trains){
      const train=consist(rail,{...t,chosen:{}},t.start+.4*t.travel)
      const {engine,cars}=train,last=cars.at(-1)
      const span=Math.abs(engine.d-last.d)+engine.scale*(engine.half+last.half)
      near(span,trainLength(station,t)*rail.length)
      assert.ok(outlet(engine).every(Number.isFinite))
      assert.equal(cars.length,2+Number(t.model>=2)+Number(t.wagon===7))
      assert.equal(Math.sign(last.d-engine.d),t.west?-1:1)
    }
  }
})

test('У развилки паровоз и вагон последовательно проходят промежуточные ракурсы',()=>{
  const shift=new Shift(levels[0]),rail=make(shift.s),t=shift.trains[0]
  const at=shift.next(t).at
  const straight=consist(rail,t,at)
  shift.toggle('А')
  shift.advance(at)
  const diverging=consist(rail,t,at)
  near(diverging.travel,straight.travel)
  near(diverging.engine.x,straight.engine.x)
  near(diverging.engine.y,straight.engine.y)
  const phases=[new Set(),new Set()]
  let firstTurn=[null,null]
  for(let i=0;i<600;i++){
    const time=at+i/60
    const train=consist(rail,t,time)
    train.cars.forEach(({phase},n)=>{
      phases[n].add(phase)
      if(phase!==0)firstTurn[n]??=time
    })
    assert.deepEqual(outlet(consist(rail,t,time,true)),outlet(train.engine))
  }
  assert.ok(firstTurn[0]+1<firstTurn[1])
  for(const set of phases)assert.ok(set.size>=22)
  const stop=consist(rail,t,t.end)
  const still=consist(rail,t,t.end+2)
  near(stop.travel,still.travel)
  assert.deepEqual(stop.cars,still.cars)
})

test('Устье трубы не перескакивает в момент отправления, колёса меняют направление',()=>{
  const shift=new Shift(levels[17]),rail=make(shift.s),t=shift.trains[0]
  shift.toggle('Б')
  shift.advance(t.ready)
  const last=consist(rail,t,shift.time)
  assert.ok(shift.release(t.id))
  const next=consist(rail,t,shift.time)
  assert.deepEqual(last.cars,next.cars)
  assert.deepEqual(outlet(last.engine),outlet(consist(rail,t,shift.time-.2,true)))
  assert.ok(last.travel<consist(rail,t,shift.time+.1).travel)
  const at=shift.next(t).at
  const before=consist(rail,t,at)
  shift.toggle('Д')
  shift.advance(at-shift.time)
  const after=consist(rail,t,at)
  near(before.travel,after.travel)
  near(before.wagon.x,after.wagon.x)
  near(before.wagon.y,after.wagon.y)
})

test('В и Г остаются заперты между крайними осями на коротком пути в обоих направлениях',()=>{
  for(const {station,trains} of levels.filter(l=>l.station.id>=8)){
    const rail=make(station)
    for(const raw of trains.filter(t=>t.target===3||t.target===4)){
      // В графике путь 4 принимает грузы без возврата. Проверяем и обратный
      // ход тем же составом в изолированной смене.
      const {travel}=raw
      const roundTrip={...raw,start:0,end:travel,exit:0,ready:travel+2,deadline:travel+11}
      const shift=new Shift({station,trains:[roundTrip],duration:2*travel+5})
      const [t]=shift.trains
      for(const [key,value] of route(station,t))if(value)shift.toggle(key)
      const key=t.secondary?'Г':'В'
      const at=shift.junctions[key]
      const switchDistance=rail.line(t.target).distance((1-at)*rail.length)
      for(const direction of ['moving','return']){
        if(direction==='return'){
          shift.advance(t.ready-shift.time)
          assert.ok(shift.release(t.id))
        }
        const crossing=direction==='moving'?at*travel:t.departed+(1-at)*travel
        const start=direction==='moving'?crossing:crossing-4
        shift.advance(start-shift.time)
        let samples=0
        for(;!shift.finished&&shift.time<crossing+4;shift.advance(.025)){
          const {engine,cars}=consist(rail,t,shift.time)
          const last=cars.at(-1)
          if(engine.d-engine.half*engine.scale<switchDistance && last.d+last.half*last.scale>switchDistance){
            assert.equal(shift.toggle(key),false,station.name+' '+key+' '+direction+' '+shift.time)
            samples++
          }else if(samples>0)break
        }
        assert.ok(samples>0)
        shift.advance(.15)
        assert.ok(shift.toggle(key))
      }
    }
  }
})
