import test from 'node:test'
import assert from 'node:assert/strict'
import {stations,levels} from '../game/campaign.mjs'
import {Railway,project,unproject,crossX,bodyWidth,bufferFace} from '../game/railway.mjs'
import {junctions,route} from '../game/simulation.mjs'
import {consist} from '../game/consist.mjs'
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
    assert.ok(Math.abs(end+crossX*outer-360-rail.stop(1))<1e-7)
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
  assert.ok(walkers[0].a>walkers[1].a && walkers[1].a>stop.door)
  for(const p of walkers){
    const [x,y]=project(p.a,p.b)
    assert.ok(x<=178.00001 && x>=112)
    assert.ok(y+x/2<=rail.line(1).side(0)-60)
    assert.equal(p.b,stop.path)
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
          if(deck.main)assert.ok(p.a>door)
        }
        previous=p
      }
      assert.deepEqual(previous,passengerPosition(stop,i,0,true))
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
