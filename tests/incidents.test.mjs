import test from 'node:test'
import assert from 'node:assert/strict'
import {levels} from '../game/campaign.mjs'
import {Shift} from '../game/simulation.mjs'

// Номера смен как на карте. Меняем только рычаги, семафор и ход времени.
function start(number) {
  const events = []
  const shift = new Shift(levels[number - 1], (type, train) => events.push([type, train?.id]))
  const until = seconds => shift.advance(seconds - shift.time)
  const fail = (kind, id, reason) => {
    until(shift.level.duration)
    assert.equal(shift.finished?.kind, kind)
    assert.equal(shift.finished.id, id)
    assert.match(shift.finished.reason, reason)
    const last = events.length
    shift.advance(1)
    assert.equal(shift.toggle('А'), false)
    assert.equal(shift.release(id), false)
    assert.equal(events.length, last)
    assert.deepEqual(events.at(-1), [kind, id])
  }
  return {shift, events, until, fail}
}

test('Неверный тупик на первой смене даёт ошибку без тревоги и аварии', () => {
  const {shift, events, fail} = start(1)
  fail('error', 1, /тупик 1.*тупике 2/)
  assert(shift.time >= shift.trains[0].end)
  assert.deepEqual(events, [['enter', 1], ['enter', 2], ['error', 1]])
})

test('Сквозной состав на пути к упору сначала даёт тревогу, затем разбивается', () => {
  const {shift, events, until, fail} = start(2)
  const train = shift.trains[0]
  const point = shift.next(train)
  assert.equal(point.key, 'Б')
  until(point.at - 0.1)
  assert.deepEqual(events, [['enter', 1]])
  until(point.at + 0.1)
  assert.deepEqual(events.at(-1), ['alarm', 1])
  assert.equal(shift.finished, null)
  until(train.end - 0.1)
  assert.equal(shift.finished, null)
  fail('crash', 1, /тупике 1/)
  assert.deepEqual(events, [['enter', 1], ['alarm', 1], ['crash', 1]])
})

test('На пути 2 перевод Г к тупику 4 опасен именно для нижнего экспресса', () => {
  const {shift, events, fail} = start(14)
  assert(shift.toggle('Г'))
  fail('crash', 2, /тупике 4/)
  assert.deepEqual(events.slice(-2), [['alarm', 2], ['crash', 2]])
  assert(shift.time < shift.trains[0].end)
})

test('Проезд мимо запланированной остановки не считается катастрофой', () => {
  const {events, fail} = start(3)
  fail('error', 1, /Пропущена остановка.*тупике 2/)
  assert.deepEqual(events, [['enter', 1], ['error', 1]])
})

test('Без вмешательства встречные поезда сталкиваются до конца перегона', () => {
  const {shift, events, fail} = start(7)
  fail('crash', 1, /Лобовое столкновение/)
  assert.deepEqual(events, [['enter', 1], ['enter', 2], ['alarm', 1], ['crash', 1]])
  assert(shift.trains.slice(0, 2).every(t => shift.time < t.end))
})

test('Раннее открытие семафора не заменяет сигнал в окно отправления', () => {
  const {shift, events, until, fail} = start(18)
  const t = shift.trains[0]
  assert(shift.toggle('Б'))
  assert.equal(shift.release(t.id), false)
  until(t.ready - 0.1)
  assert.equal(t.phase, 'waiting')
  assert.equal(shift.release(t.id), false)
  until(t.deadline)
  assert.equal(shift.finished, null)
  fail('error', t.id, /Пропущено отправление.*Канзас-Сити/)
  assert.equal(events.some(([type]) => type === 'depart'), false)
})

test('При открытом семафоре неверная стрелка Д приводит в другой город', () => {
  const {shift, events, until, fail} = start(18)
  const t = shift.trains[0]
  assert(shift.toggle('Б'))
  until(t.ready)
  assert(shift.release(t.id))
  assert.equal(shift.release(t.id), false)
  assert.equal(shift.next(t).key, 'Д')
  fail('error', t.id, /Чикаго.*Канзас-Сити/)
  assert.deepEqual(events.slice(-2), [['depart', t.id], ['error', t.id]])
})

test('Под поездом рычаг не меняет путь и не щёлкает, после хвоста разблокируется', () => {
  const {shift, events, until} = start(1)
  const [first, second] = shift.trains
  assert(shift.toggle('А'))
  const at = shift.next(first).at
  until(at)
  assert.equal(first.chosen.А, 1)
  assert.equal(shift.toggle('А'), false)
  until(at + 1)
  assert.equal(shift.toggle('А'), false)
  assert.equal(shift.points.А, 1)
  assert.equal(events.filter(([type]) => type === 'click').length, 1)
  until(shift.next(second).at - 1)
  assert(shift.toggle('А'))
  assert.equal(first.chosen.А, 1)
  assert.equal(shift.points.А, 0)
})

test('Дробные шаги фиксируют маршрут в ту же секунду, что крупный шаг',()=>{
  const {shift}=start(1)
  for(let i=0;i<104;i++) shift.advance(.1)
  assert.equal(shift.toggle('А'),false)
})

test('У встречных поездов есть минимум две секунды на реакцию после гудка',()=>{
  for(const level of levels) for(const t of level.trains.filter(t=>t.meet)){
    const west=level.trains.find(x=>x.west && x.start>t.start)
    assert(west && west.start<=t.start+t.travel*.32-2)
  }
})

test('Встречный запирает рычаг Б на обратном ходе',()=>{
  const {shift,until}=start(7)
  shift.toggle('Б')
  shift.toggle('А')
  const west=shift.trains.find(t=>t.west)
  until(west.start+west.travel*(1-shift.junctions.Б)+.15)
  assert.equal(shift.finished,null)
  assert.equal(shift.toggle('Б'),false)
  until(west.end)
  assert(shift.toggle('Б'))
})

test('На обратном пути вагоны проходят А до паровоза',()=>{
  const {shift,until}=start(18)
  shift.toggle('Б')
  const t=shift.trains[0]
  until(t.ready)
  assert(shift.release(t.id))
  until(t.departed+t.travel*(1-shift.junctions.А)-.2)
  assert.equal(shift.toggle('А'),false)
  until(shift.time+.5)
  assert(shift.toggle('А'))
})
