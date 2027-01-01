import test from 'node:test'
import assert from 'node:assert/strict'
import {levels,stations,trainKind} from '../game/campaign.mjs'
import {winterLevels,winterStation as station} from '../game/winter-campaign.mjs'
import {Shift,actual} from '../game/simulation.mjs'
import {Railway} from '../game/railway.mjs'
import {consist} from '../game/consist.mjs'
import {boardLine,scheduleRows,shiftTitle} from '../game/schedule.mjs'
import {sidingLabel,switchTarget,transitLabel} from '../game/signs.mjs'

// Касания с экрана, включая переход между стрелками. Не выставляем points напрямую.
const taps=[
  [[5,'Б'],[13,'А'],[18,'Б'],[31,'Б'],[34,'В']],
  [[2,'Б'],[5,'В'],[12,'Б'],[24,'Б'],[27,'В'],[30,'А'],[35,'Б'],[46,'Б'],[51,'А']],
  [[2,'Б'],[8,'А'],[21,'Б'],[31,'Б'],[34,'В'],[44,'В'],[46,'А'],[50,'Б'],[60,'Б'],[63,'В']]
]

test('Перевал со своим расписанием не занимает места в американской кампании',()=>{
  assert.equal(stations.length,10)
  assert.equal(levels.length,33)
  assert(!stations.includes(station))
  assert.deepEqual(winterLevels.map(l=>l.id),[0,1,2])
  assert.deepEqual(winterLevels.map(l=>l.trains.length),[3,5,7])
  const [freight,express,passenger]=winterLevels[0].trains
  assert.equal(trainKind(freight),'freight')
  assert.equal(express.target,0)
  assert.equal(trainKind(passenger),'passenger')
  const gift=winterLevels[2].trains.at(-1)
  assert.deepEqual(winterLevels.flatMap(l=>l.trains).filter(t=>t.gift),[gift])
  assert.equal(gift.target,3)
  assert.equal(trainKind(gift),'freight')
})

test('Диски, рычаги и обе версии зимнего расписания показывают одни и те же три платформы и путь',()=>{
  assert.equal(transitLabel(station),'Путь 1 → Дуранго')
  assert.equal(transitLabel(station,false,true),'Путь 1 → Силвертон')
  for(const l of winterLevels){
    assert.equal(shiftTitle(l),'Смена '+(l.id+1)+' из 3')
    const shift=new Shift(l)
    const rows=scheduleRows(station,l.trains)
    for(const [i,t] of shift.trains.entries()){
      const name=t.target?sidingLabel(t.target,station):t.west?'Силвертон':'Дуранго'
      assert.equal(rows[i].route,'Путь 1 → '+name)
      assert.equal(boardLine(shift,t)[2],rows[i].route)
    }
  }
  const destinations=['Путь 1','Платформа 1','Платформа 2','Платформа ¾']
  for(const Б of [0,1])for(const В of [0,1])for(const А of [0,1]){
    for(const key of ['Б','В','А']){
      const points={Б,В,А}
      const chosen={Б:key==='Б'?Б:1,В:key==='А'?0:В,А}
      const label=destinations[actual(station,{chosen})]
      const target=switchTarget(station,key,points)
      assert.equal(target.label,label)
      assert.equal(target.disk,label.split(' ').at(-1))
    }
  }
})

// Проверяем и встречу на соседних путях, и хвост уходящего поезда у края.
function checkSpacing(shift,rail){
  const {time}=shift
  const visible=shift.trains.filter(t=>t.phase==='moving'||time-t.doneAt<3.5)
  if(visible.length<2)return
  const stock=visible.map(t=>consist(rail,t,time).cars)
  for(let i=0;i<stock.length;i++)for(let k=0;k<i;k++){
    for(const a of stock[i])for(const b of stock[k]){
      assert.ok(Math.hypot(a.a-b.a,a.b-b.b)>80,'Недостаточный зазор в '+time)
    }
  }
}

for(const level of winterLevels)test('Зимняя смена '+(level.id+1)+' проходима с запасом на перевод и свайп',()=>{
  for(const delay of [0,2]){
    const shift=new Shift(level)
    const rail=new Railway(station,shift.junctions)
    let last=0,position=.5
    for(const [second,key] of taps[level.id]){
      const now=second+delay,x=shift.junctions[key]
      assert.ok(now-last>=.8+.85*Math.abs(position-x)*station.span)
      while(shift.time<now){
        shift.advance(Math.min(.1,now-shift.time))
        if(!delay)checkSpacing(shift,rail)
        assert(!shift.finished)
      }
      assert.ok(shift.toggle(key),'Занята стрелка '+key+' в '+now)
      last=now
      position=x
    }
    shift.advance(level.duration)
    assert.equal(shift.finished.kind,'win')
    assert(shift.trains.every(t=>t.phase==='done'&&actual(station,t)===t.target))
  }
})

test('Без касаний две ошибки прибытия и лобовое столкновение после гудка',()=>{
  for(const level of winterLevels){
    const events=[]
    const shift=new Shift(level,type=>events.push(type))
    shift.advance(level.duration)
    assert.equal(shift.finished.id,1)
    if(level.id===2){
      assert.equal(shift.finished.kind,'crash')
      assert.match(shift.finished.reason,/Лобовое столкновение/)
      assert.deepEqual(events.slice(-2),['alarm','crash'])
      assert(shift.time>8&&shift.time<8.2)
    }else{
      assert.equal(shift.finished.kind,'error')
      assert.equal(shift.time,shift.trains[0].end)
      assert.ok(shift.finished.reason.endsWith(level.id?'Платформа ¾':'Платформа 2'))
    }
  }
})

test('Забытый перевод к Дуранго ведёт к аварии скорого у упора',()=>{
  const events=[]
  const shift=new Shift(winterLevels[0],type=>events.push(type))
  assert(shift.toggle('Б')&&shift.toggle('А'))
  shift.advance(shift.level.duration)
  assert.equal(shift.finished.kind,'crash')
  assert.equal(shift.finished.id,2)
  assert.match(shift.finished.reason,/Путь 1 → Дуранго/)
  assert(events.includes('alarm'))
})

test('Без последнего перевода подарок попадает на соседнюю платформу, смена не засчитана',()=>{
  const shift=new Shift(winterLevels[2])
  for(const [second,key] of taps[2].slice(0,-1)){
    shift.advance(second-shift.time)
    assert(shift.toggle(key))
  }
  shift.advance(shift.level.duration)
  const last=shift.trains.at(-1)
  assert.equal(shift.finished.kind,'error')
  assert.equal(shift.finished.id,last.id)
  assert.equal(actual(station,last),1)
  assert.match(shift.finished.reason,/Платформа ¾/)
})
