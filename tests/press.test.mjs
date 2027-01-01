import test from 'node:test'
import assert from 'node:assert/strict'
import {Sound} from '../game/audio.mjs'
import {pressBuffer} from '../game/press.mjs'

function createBuffer(channels,count,sampleRate){
  assert.equal(channels,1)
  const values=new Float32Array(count)
  return {sampleRate,duration:count/sampleRate,getChannelData:()=>values}
}

test('Печатный станок делает три оттиска и завершает работу сильным ударом',()=>{
  const clip=pressBuffer({createBuffer}),data=clip.getChannelData(0)
  assert.equal(clip.duration,1.23)
  const rms=(from,to)=>{
    const part=data.subarray(clip.sampleRate*from,clip.sampleRate*to)
    return Math.sqrt(part.reduce((sum,x)=>sum+x*x,0)/part.length)
  }
  const peak=data.reduce((p,x)=>Math.max(p,Math.abs(x)),0)
  assert(peak>.99 && peak<=1)
  const hits=[.232,.522,.812].map(t=>rms(t,t+.05))
  assert(hits.every(v=>v>rms(.3,.35)*1.6))
  assert(rms(1.008,1.058)>Math.max(...hits))
})

test('Задержка печати, пауза, отключение и повтор с уже готовым буфером',()=>{
  const sound=new Sound()
  const sources=[]
  const gain={
    setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}
  }
  sound.ctx={
    currentTime:2,
    destination:{},
    createBuffer,
    createGain:()=>({gain,connect(){},disconnect(){}}),
    createBufferSource(){
      const source={
        connect(node){return node},
        start(t){this.from=t},
        stop(t){this.to=t},
        disconnect(){this.disconnected=true}
      }
      sources.push(source)
      return source
    }
  }
  sound.play('press')
  const first=sources[0]
  assert.equal(first.from,2.2)
  assert.equal(first.to,3.43)
  sound.pause()
  assert(first.disconnected)
  assert.equal(first.to,undefined)
  assert.equal(sound.voices.size,0)
  sound.play('press')
  assert.equal(sources[1].buffer,first.buffer)
  sound.setEnabled(false)
  assert(sources[1].disconnected)
  sound.play('press')
  assert.equal(sources.length,2)
  sound.setEnabled(true)
  sound.play('press')
  sources[2].onended()
  assert.equal(sound.voices.size,0)
})
