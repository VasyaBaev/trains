import test from 'node:test'
import assert from 'node:assert/strict'
import {winterProgress} from '../game/winter.mjs'
import {winterCopy} from '../game/winter-text.mjs'
import {winterLevels} from '../game/winter-campaign.mjs'
import {languages} from '../game/locale.mjs'
import {profile} from '../game/profile.mjs'
import {Shift} from '../game/simulation.mjs'
import {chronicle} from '../game/chronicle.mjs'

test('A midnight-first win leaves earlier stamps and the American save alone',()=>{
  const data=new Map()
  const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
  const main=profile(storage)
  main.complete(0)
  const game=winterProgress(storage)
  assert.equal(game.next,0)
  game.complete(2)
  game.complete(2)
  assert.equal(game.count,1)
  assert.equal(game.next,0)
  const resume=winterProgress(storage)
  assert.ok(resume.done(2))
  resume.complete(0)
  assert.equal(resume.next,1)
  resume.complete(1)
  assert.equal(winterProgress(storage).next,-1)
  assert.equal(profile(storage).value.completed,1)
})

test('Invalid stamps are ignored and storage errors keep the in-memory win',()=>{
  const saved=winterProgress({getItem:()=>'-2'})
  assert.equal(saved.count,0)
  assert.equal(saved.complete(5),false)
  assert.equal(saved.complete(1),false)
  assert.ok(saved.done(1))
})

test('Every playable language has all winter titles, actions and platform numbers',()=>{
  assert.deepEqual(Object.keys(winterCopy).sort(),Object.keys(languages).sort())
  for(const [locale,copy] of Object.entries(winterCopy)){
    assert.equal(copy.length,16,locale)
    assert.ok(copy.every(t=>t.trim()),locale)
    assert.ok(copy[11].includes('¾'),locale)
    assert.ok(copy[12].includes('¾'),locale)
  }
})

test('The evening newspaper follows the winter station clock and platform names',()=>{
  for(const level of winterLevels){
    const game=new Shift(level)
    game.advance(level.duration)
    const html=chronicle(game)
    assert.match(html,/Lantern Pass Chronicle/)
    assert.match(html,/31 декабря 1900/)
    assert.match(html,/23:[0-5][0-9]:[0-5][0-9]/)
    if(level.id===1)assert.match(html,/Платформа ¾/)
    assert.doesNotMatch(html,/Point of Rocks|тупик/i)
  }
})
