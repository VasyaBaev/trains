import test from 'node:test'
import assert from 'node:assert/strict'
import {levels} from '../game/campaign.mjs'
import {Shift} from '../game/simulation.mjs'
import {bulletin,chronicle} from '../game/chronicle.mjs'

test('При пропуске тупика 4 заметка называет стрелку пути 2',()=>{
  const shift=new Shift(levels[12])
  shift.toggle('Б')
  shift.toggle('В')
  shift.advance(shift.level.duration)
  const t=shift.trains.find(t=>t.id===shift.finished.id)
  assert.equal(t.secondary,true)
  assert.equal(t.target,4)
  const news=bulletin(shift)
  assert.equal(news.plate,1)
  assert.match(news.tip,/стрелке Г.*тупик 4/)
  assert.match(chronicle(shift),/Holly Chronicle.*Холли.*1886/s)
})

test('Разные выпуски для опоздания и неверного направления после стоянки',()=>{
  for(const depart of [false,true]){
    const shift=new Shift(levels[17])
    const t=shift.trains[0]
    shift.toggle('Б')
    shift.advance(t.ready)
    if(depart)assert.ok(shift.release(t.id))
    shift.advance(shift.level.duration)
    const news=bulletin(shift)
    assert.equal(news.plate,Number(depart))
    assert.match(news.lead,depart?/по соседней ветке/:/не получил сигнала/)
    assert.match(news.tip,depart?/Чикаго.*Канзас-Сити/:/Канзас-Сити.*семафор/)
    assert.match(chronicle(shift),/St\. Louis Chronicle.*Сент-Луис.*1894/s)
  }
})
