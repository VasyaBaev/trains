import test from 'node:test'
import assert from 'node:assert/strict'
import {levels} from '../game/campaign.mjs'
import {junctions,route} from '../game/simulation.mjs'
import {Railway} from '../game/railway.mjs'
import {consist} from '../game/consist.mjs'
import {Sound} from '../game/audio.mjs'
import {motionHit,jointSpacing} from '../game/joints.mjs'

function run(level,index=0){
  const {station,trains}=levels[level-1]
  const rail=new Railway(station,junctions(station))
  const raw=trains[index]
  const t={...raw,chosen:Object.fromEntries(route(station,raw)),phase:'moving'}
  const field={rail,w:rail.length,screen:x=>[x],shift:{time:t.start,trains:[t]}}
  return {field,t}
}

function record({field,t},fps=60){
  const hits=[],history=new WeakMap()
  for(let frame=0;frame<t.travel*fps;frame++){
    const time=(t.departed??t.start)+frame/fps
    field.shift.time=time
    const hit=motionHit(history,field,t)
    if(!hit?.joint)continue
    const prev=consist(field.rail,t,time-1/fps)
    const cur=consist(field.rail,t,time)
    assert.notEqual(Math.floor(prev.travel/jointSpacing),Math.floor(cur.travel/jointSpacing))
    assert.equal(motionHit(history,field,t),undefined)
    hits.push({...hit,...hit.joint,time})
  }
  return hits
}

test('Стыки привязаны к пройденной дуге, быстрый поезд стучит чаще, перед упором наступает тишина',()=>{
  const slow=run(1),fast=run(1)
  fast.t.travel=slow.t.travel/2
  fast.t.end=fast.t.start+fast.t.travel
  const slowHits=record(slow),fastHits=record(fast)
  const first=hits=>hits.filter(h=>h.time<4)
  assert.ok(first(slowHits).length>1)
  assert.ok(first(fastHits).length>first(slowHits).length)
  assert.ok(fastHits[0].interval<slowHits[0].interval)
  assert.ok(slowHits[0].pan>0 && slowHits.at(-1).pan<0)
  for(const [hits,{t}] of [[slowHits,slow],[fastHits,fast]]){
    assert.ok(hits.at(-1).time<=t.end-.55)
    assert.ok(hits.at(-1).strength<hits.at(-3).strength)
  }
  const panned=run(1)
  panned.field.screen=()=>[-500]
  const low=record(panned,25)
  assert.equal(low.length,slowHits.length)
  assert.ok(low.every((hit,i)=>Math.abs(hit.time-slowHits[i].time)<.041 && hit.pan<0))
})

test('У встречного поезда и при отправлении с платформы звук движется слева направо',()=>{
  const meet=run(7,levels[6].trains.findIndex(t=>t.west))
  const back=run(18)
  back.t.phase='return'
  back.t.departed=back.t.ready
  back.t.chosen.Д=back.t.exit
  for(const trip of [meet,back]){
    const hits=record(trip)
    assert.ok(hits.length>3)
    assert.ok(hits[0].pan<0 && hits.at(-1).pan>0)
  }
})

test('На стоянке, в паузе, после пропуска кадров и выключения звука удары не накапливаются',()=>{
  const sound=new Sound()
  const {field,t}=run(1),events=[]
  sound.ctx={}
  sound.play=(...args)=>events.push(args)
  const pass=seconds=>{
    for(let i=0;i<seconds*60;i++){
      field.shift.time+=1/60
      sound.roll(field)
    }
  }
  pass(2)
  assert.deepEqual(new Set(events.map(e=>e[0])),new Set(['joint','chuff']))
  assert.ok(events.every(e=>e[1]===t.model))
  events.length=0
  field.shift.time+=4
  sound.roll(field)
  sound.setEnabled(false)
  pass(2)
  sound.setEnabled(true)
  sound.roll(field)
  sound.pause()
  field.shift.time+=3
  sound.roll(field)
  for(const state of ['future','waiting','done']){
    t.phase=state
    pass(1)
  }
  assert.equal(events.length,0)
})

test('Резервный шум кешируется, запись чередует пары и пауза снимает все голоса',()=>{
  const sound=new Sound(),sources=[]
  const gain={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}
  sound.ctx={
    currentTime:2,destination:{},
    createGain:()=>({gain,connect(){},disconnect(){}}),
    createBuffer(channels,n,rate){
      assert.equal(channels,1)
      const data=new Float32Array(n)
      return {getChannelData:()=>data,duration:n/rate}
    },
    createBufferSource(){
      const src={
        playbackRate:{},connect(node){return node},disconnect(){this.off=true},
        start(time){this.from=time},stop(time){this.to=time}
      }
      sources.push(src)
      return src
    }
  }
  sound.play('joint',0,0,.65,{interval:.12})
  assert.equal(sources.length,2)
  const [a,b]=sources
  assert.equal(a.buffer,b.buffer)
  assert.equal(a.from,2)
  assert.equal(b.from,2.12)
  assert.ok(a.playbackRate.value>b.playbackRate.value)
  const wave=a.buffer.getChannelData(0)
  assert.ok(wave.every(x=>Math.abs(x)<=1))
  assert.ok(wave.some(x=>Math.abs(x)>.99))
  sound.play('chuff')
  assert.notEqual(sources[2].buffer,a.buffer)
  const joints=Array.from({length:6},()=>({duration:.18}))
  sound.rail={joints}
  for(const variant of [2,0,1]){
    sound.play('joint',0,0,1,{variant})
    assert.equal(sources.at(-2).buffer,joints[variant*2])
    assert.equal(sources.at(-1).buffer,joints[variant*2+1])
  }
  sound.pause()
  assert.ok(sources.every(s=>s.off))
  assert.equal(sound.voices.size,0)
})

test('Четыре выдоха на медленном обороте и собственный ритм на быстром ходу',()=>{
  const passes=[1,18].map(level=>{
    const {field,t}=run(level)
    const history=new WeakMap(),beats=[],joints=new Set()
    let steamOnly=0
    for(let frame=0;frame<=60*t.travel;frame++){
      field.shift.time=frame/60
      const hit=motionHit(history,field,t)
      if(hit?.joint)joints.add(hit.joint.variant)
      if(!hit?.chuff)continue
      if(!hit.joint)steamOnly++
      assert.ok(field.shift.time<=t.end-.55)
      beats.push({...hit.chuff,time:field.shift.time})
    }
    assert.equal(joints.size,3)
    assert.equal(new Set(beats.map(b=>b.variant)).size,4)
    assert.ok(steamOnly>0)
    assert.ok(beats.at(-1).interval>beats[0].interval)
    return beats.filter(b=>b.time<4)
  })
  const [slow,fast]=passes
  assert.ok(fast.length>slow.length*2)
  assert.ok(fast[0].interval<slow[0].interval)
})

test('В звуковом банке есть шесть разных ударов, четыре выдоха и три сигнала',async()=>{
  const {readFile}=await import('node:fs/promises')
  const {splitRail}=await import('../game/samples.mjs')
  const bytes=await readFile(new URL('../assets/rail.wav',import.meta.url))
  assert.equal(bytes.toString('ascii',0,4),'RIFF')
  assert.equal(bytes.readUInt16LE(22),1)
  assert.equal(bytes.readUInt16LE(34),16)
  const rate=bytes.readUInt32LE(24)
  const pcm=new Int16Array(bytes.buffer,bytes.byteOffset+44,(bytes.length-44)/2)
  const ctx={
    createBuffer:(_,n)=>{const data=new Float32Array(n);return {getChannelData:()=>data}}
  }
  const bank=splitRail(ctx,{sampleRate:rate,length:pcm.length,numberOfChannels:1,getChannelData:()=>pcm})
  const clips=[...bank.joints,...bank.chuffs,bank.twin,bank.chime,bank.guard]
  assert.equal(clips.length,13)
  assert.equal(clips.reduce((n,c)=>n+c.getChannelData(0).length,0),pcm.length)
  for(const [i,clip] of clips.entries()){
    const data=clip.getChannelData(0)
    assert.ok(data.some(x=>Math.abs(x)>20000))
    assert.equal(data[0],0)
    assert.equal(data.at(-1),0)
    for(const prev of clips.slice(0,i))assert.notDeepEqual(data,prev.getChannelData(0))
  }
})

test('Перед первой сменой ждём декодирования только при включённом звуке и не дольше четверти секунды',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const sound=new Sound()
  let ready
  sound.ready=new Promise(resolve=>{ready=resolve})
  let started=false
  const first=sound.beforeShift().then(()=>{started=true})
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(started,false)
  ready()
  await first
  assert.equal(started,true)

  sound.ready=new Promise(()=>{})
  started=false
  const slow=sound.beforeShift().then(()=>{started=true})
  t.mock.timers.tick(249)
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(started,false)
  t.mock.timers.tick(1)
  await slow
  assert.equal(started,true)
  sound.setEnabled(false)
  await sound.beforeShift()
})
