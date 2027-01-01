import test from 'node:test'
import assert from 'node:assert/strict'
import {profile} from '../game/profile.mjs'
test('Сохранение проходит по порядку и переживает повтор',()=>{
  let slot
  const storage={setItem:(k,v)=>{slot=v},getItem:()=>slot}
  const p=profile(storage)
  p.complete(2)
  assert.equal(p.value.completed,0)
  p.value.audio=false
  p.complete(0)
  p.complete(0)
  assert.deepEqual(profile(storage).value,{completed:1,audio:false})
  slot='{broken'
  assert.equal(profile(storage).value.completed,0)
  assert.equal(profile(null).complete(0),false)
})
