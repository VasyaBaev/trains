import test from 'node:test'
import assert from 'node:assert/strict'
import {stations,levels} from '../game/campaign.mjs'
import {Railway,unproject,crossX,bodyWidth,bufferFace} from '../game/railway.mjs'
import {junctions,route} from '../game/simulation.mjs'
import {consist} from '../game/consist.mjs'
import {platformCast} from '../game/walkers.mjs'
import {footprint} from '../game/depth.mjs'
import {stationSite} from '../game/station.mjs'
import {winterLevels} from '../game/winter-campaign.mjs'
import {platform,landing,passengerPosition,drawPlatforms,drawFreight} from '../game/platforms.mjs'

const yards=stations.map(s=>new Railway(s,junctions(s)))
const stops=levels.flatMap(level=>{
  const rail=yards[level.station.id]
  return level.trains.filter(t=>t.target).map(t=>{
    const chosen=Object.fromEntries(route(level.station,t))
    const train=consist(rail,{...t,chosen},t.end)
    return {level,t,train,rail,stop:landing(rail,t,train)}
  })
})
const isPassenger=t=>[1,4,5,7].includes(t.wagon)

test('На всех станциях настилы обходят стрелки, упоры и балласт соседних путей',()=>{
  for(const rail of yards){
    const lanes=rail.s.id<2?2:rail.s.id<5?3:4
    const lines=rail.tracks(0,rail.length)
    for(let lane=2;lane<=lanes;lane++){
      const deck=platform(rail,lane)
      assert.ok(deck.start>0)
      assert.ok(deck.z>0)
      assert.ok(deck.outer-deck.inner>=15)
      for(let a=deck.start;a<=deck.end;a++){
        assert.equal(rail.line(lane).side(a),deck.outer+30)
        for(const {line,lane:other} of lines){
          if(a<rail.stop(other)+bufferFace-16)continue
          const b=line.side(a)
          assert.ok(b<=deck.inner-deck.z-33 || b>=deck.outer+30,`${rail.s.name}, путь ${lane}, a=${a}`)
        }
      }
    }
  }
})

test('Первый путь использует существующий перрон без дополнительного настила',()=>{
  for(const rail of yards){
    const upper=rail.line(1).side(0)
    const {main,start,end,inner,outer}=platform(rail,1)
    assert.equal(main,true)
    assert.ok(start+crossX*outer<=rail.stop(1)-60+1e-7)
    assert.ok(start<=rail.stop(1)+bufferFace)
    assert.ok(end>rail.stop(1)+300)
    assert.deepEqual([inner,outer],[upper-138,upper-32])
    // Приподнятый настил проецируется на z единиц ближе к соседнему пути.
    const raised=platform(rail,2)
    drawPlatforms({
      beginPath(){},closePath(){},fill(){},
      lineTo(x,y){assert.ok(Math.abs(unproject(x,y)[1]-upper)>=31-raised.z-1e-8)}
    },rail)
  }
})

test('В первой смене оба пассажира выходят на главный перрон и идут к вокзалу',()=>{
  const {stop,t,rail}=stops.find(({level,t})=>level.id===0 && isPassenger(t))
  assert.equal(t.target,1)
  assert.equal(stop.car.id,1)
  assert.equal(stop.door,stop.car.a)
  const walkers=[0,1].map(index=>passengerPosition(stop,index,5,false))
  assert.ok(walkers.every(p=>p.a>stop.door))
  const {hall,entrance}=stationSite(rail,stop.deck)
  const front=footprint(hall)
  for(const p of walkers){
    assert.ok(p.a>front.a0&&p.a<front.a1)
    assert.ok(Math.abs(p.a-entrance.a)<1e-7)
    assert.ok(Math.abs(p.b-entrance.b)<1e-7)
    assert.ok(p.b>front.b1&&p.b<front.b1+10)
    assert.equal(p.z,0)
    assert.equal(p.walking,false)
    assert.ok(p.a>=stop.deck.start+12 && p.a<=stop.deck.end-12)
    assert.ok(p.b>stop.deck.inner && p.b<stop.deck.outer)
  }
})

test('От двери к ступеням и вдоль настила можно пройти все пассажирские рейсы кампании',()=>{
  assert.equal(new Set(stops.map(({level})=>level.id)).size,levels.length)
  const seen=new Set()
  for(const {t,stop} of stops){
    if(!isPassenger(t))continue
    seen.add(t.target)
    const {deck,car,door,sill,rise}=stop
    assert.equal(deck.main,t.target===1)
    assert.equal(sill,car.b-14*bodyWidth)
    assert.ok(deck.outer<sill)
    assert.equal(car.phase,0)
    if(t.wagon===7)assert.equal(car.id,4)
    for(const i of [0,1]){
      const initial=passengerPosition(stop,i,0,false)
      assert.deepEqual([initial.a,initial.b,initial.z],[door,sill,rise])
      let previous=initial
      for(let frame=1;frame<=300;frame++){
        const p=passengerPosition(stop,i,frame/60,false)
        assert.ok(p.distance>=previous.distance && p.distance-previous.distance<1)
        assert.ok(p.a>=deck.start+12 && p.a<=deck.end-12)
        assert.ok(p.b<=previous.b && p.b>=deck.inner+7)
        assert.ok(p.z>=deck.z && p.z<=previous.z)
        if(p.b>deck.outer || p.z>deck.z)assert.equal(p.a,door)
        if(p.a!==door){
          assert.equal(p.z,deck.z)
          assert.ok(p.b<=deck.outer-7)
          if(deck.main)assert.ok(Math.abs(p.b-stop.entrance.b)<=Math.abs(stop.path-stop.entrance.b)+1e-8)
        }
        previous=p
      }
      const still=passengerPosition(stop,i,0,true)
      assert.deepEqual(still,passengerPosition(stop,i,5,true))
      assert.ok(Math.abs(previous.a-still.a)<=8.01&&Math.abs(previous.b-still.b)<1e-8)
      assert.ok(!still.walking&&still.alpha===1)
    }
  }
  assert.deepEqual([...seen].sort(),[1,2,3,4])
})

test('Ящики и бочки остаются на погрузочном настиле всех грузовых и почтовых рейсов',()=>{
  for(const {t,rail,train,stop} of stops){
    if(isPassenger(t))continue
    const {deck}=stop
    let drawn=false
    const c={
      save(){},restore(){},beginPath(){},lineTo(){},moveTo(){},closePath(){},fill(){},
      quadraticCurveTo(){},stroke(){},
      drawImage(img,sx,sy,sw,sh,x,y,w){
        const [a,b]=unproject(x+w/2,y+23+deck.z)
        assert.ok(a>=deck.start+w/2 && a<=deck.end-w/2)
        assert.ok(b>=deck.inner+7 && b<=deck.outer-7)
        drawn=true
      }
    }
    drawFreight(c,rail,t,train,1,false,{town:{width:1440}})
    assert.ok(drawn)
  }
})

test('После открытия семафора точка высадки остаётся на месте остановки',()=>{
  const exits=stops.filter(({t})=>isPassenger(t)&&t.exit!=null)
  assert.ok(exits.length)
  for(const {rail,t,stop} of exits){
    const leaving={...t,chosen:{...Object.fromEntries(route(rail.s,t)),Д:t.exit},departed:t.ready}
    const parked=landing(rail,leaving,consist(rail,leaving,t.end))
    const moving=landing(rail,leaving,consist(rail,leaving,t.ready+1))
    assert.equal(parked.door,stop.door)
    assert.notEqual(parked.door,moving.door)
    for(const i of [0,1]){
      assert.deepEqual(passengerPosition(parked,i,3,false),passengerPosition(stop,i,3,false))
    }
  }
})

test('Каждая пассажирская остановка ведёт к своему входу или на безопасную часть островка',()=>{
  let count=0
  for(const l of [...levels,...winterLevels]){
    const s=l.station,rail=new Railway(s,junctions(s))
    for(const t of l.trains.filter(t=>t.target&&isPassenger(t))){
      count++
      const chosen=Object.fromEntries(route(s,t))
      const train=consist(rail,{...t,chosen},t.end)
      for(const snow of s.winter?[true]:[0,4].includes(s.id)?[false,true]:[false]){
        const stop=landing(rail,t,train,snow),{deck,door,entrance}=stop
        const context=s.name+' / '+(l.id+1)+' / '+t.id
        const f=deck.main?footprint(stationSite(rail,deck,snow).hall):null
        if(f)assert.ok(door>=f.a0&&door<=f.a1,context+' — дверь вагона у фасада')
        assert.ok(door-8>=deck.start&&door+8<=deck.end,context+' — лестница')
        const last=[0,1].map(i=>passengerPosition(stop,i,4.3,false))
        for(const [index,p] of last.entries()){
          assert.ok(!p.walking&&p.z===deck.z,context)
          if(f){
            assert.ok(p.a>=f.a0&&p.a<=f.a1&&p.b>f.b1&&p.b<=f.b1+8,context)
            assert.ok(Math.abs(p.a-entrance.a-index*entrance.second)<1e-7,context)
          }else if(deck.stairs){
            assert.ok(p.a<deck.stairs.a-deck.stairs.half&&p.b===deck.stairs.b,context)
          }else assert.ok(p.a<door&&p.a>deck.start,context)
        }
        for(let frame=0;frame<300;frame++){
          const people=[0,1].map(i=>passengerPosition(stop,i,frame/60,false)).filter(p=>p.alpha>.05)
          for(const p of people){
            if(p.z>deck.z)assert.equal(p.a,door)
            else assert.ok(p.b<=deck.outer&&p.b>=deck.inner&&p.a>deck.start&&p.a<deck.end,context)
            if(f)assert.ok(p.b>f.b1,context)
          }
          if(people.length===2)assert.ok(Math.hypot(people[0].a-people[1].a,people[0].b-people[1].b)>9,context)
          if(f&&people.length)for(const q of platformCast(deck,t.end+frame/60)){
            for(const p of people)assert.ok(Math.hypot(p.a-q.a,p.b-q.b)>10,context+' — встречающие')
          }
        }
      }
    }
  }
  assert.equal(count,69)
})
