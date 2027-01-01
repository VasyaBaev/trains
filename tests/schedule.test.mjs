import test from 'node:test'
import assert from 'node:assert/strict'
import {levels,stamp} from '../game/campaign.mjs'
import {Shift} from '../game/simulation.mjs'
import {boardLine,scheduleRows,scheduleTitle,shiftTitle} from '../game/schedule.mjs'

test('Краткое и полное расписание показывают одинаковые маршруты всех рейсов',()=>{
  assert.equal(scheduleTitle,'Расписание')
  let count=0
  for(const level of levels){
    const shift=new Shift(level)
    assert.equal(shiftTitle(level),'Смена '+(level.id+1)+' из 33')
    const rows=scheduleRows(shift.s,level.trains)
    assert.deepEqual(rows,scheduleRows(shift.s,shift.trains).map(r=>({...r,active:false})))
    assert.ok(rows.every((row,i)=>!i||rows[i-1].time<=row.time))
    count+=rows.length
    for(const t of shift.trains){
      const [type,model,route,when]=boardLine(shift,t)
      const item=rows.find(r=>r.time===t.start&&r.title===type+' · '+model&&r.route===route)
      assert.ok(item,shiftTitle(level)+' · '+route)
      assert.equal(when,item.label+' '+stamp(item.when))
      assert.doesNotMatch(route,/Навстречу|[ТП]\d/)
      if(t.exit!=null){
        t.phase='waiting'
        const [,engine,out]=boardLine(shift,t)
        assert.ok(rows.some(r=>r.time===t.ready&&r.title==='Отправление · '+engine&&r.route===out&&r.when===t.deadline))
      }
    }
  }
  assert.equal(count,237)
})

test('Отсчёт до стрелки отличается от времени въезда и согласуется с числом секунд',()=>{
  const shift=new Shift(levels[0])
  const [first,second]=shift.trains
  assert.deepEqual(boardLine(shift,second).slice(-2),['Въезд','00:10'])
  for(const [time,word] of [[0,'11 секунд'],[6,'5 секунд'],[9,'2 секунды'],[10,'1 секунда']]){
    shift.advance(time-shift.time)
    assert.deepEqual(boardLine(shift,first).slice(-2),['Стрелка А',word])
  }
})

test('На стоянке прибытие завершено, отправление выделено до сигнала',()=>{
  const shift=new Shift(levels[17]),t=shift.trains[0]
  const rows=()=>scheduleRows(shift.s,shift.trains)
  shift.toggle('Б')
  shift.advance(t.end)
  assert.ok(rows()[0].past&&rows()[1].active)
  assert.deepEqual(boardLine(shift,t).slice(-2),['Стоянка','2 секунды'])
  shift.advance(t.ready-t.end)
  assert.deepEqual(boardLine(shift,t).slice(-2),['Отправить','9 секунд'])
  assert.ok(shift.release(t.id))
  assert.ok(rows()[1].past&&!rows()[1].active)
  assert.equal(boardLine(shift,t)[4],'Стрелка Д')
})
