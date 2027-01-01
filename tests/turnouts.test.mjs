import test from 'node:test'
import assert from 'node:assert/strict'
import {levels,stations,destination,itinerary} from '../game/campaign.mjs'
import {actual,junctions,route} from '../game/simulation.mjs'
import {Railway,gauge,unproject} from '../game/railway.mjs'
import {turnouts,blade} from '../game/turnouts.mjs'
import {switchFoot,drawStand,drawSwitch,drawBuffer,drawBufferFront,bufferFace} from '../game/track.mjs'
import {switchLabel,transitCity,transitLabel} from '../game/signs.mjs'

const yards=stations.map(s=>new Railway(s,junctions(s)))

function recorder(){
  return {
    fills:[],labels:[],save(){},restore(){},closePath(){},stroke(){},ellipse(){},arc(){},fillRect(){},
    beginPath(){this.path=[]},
    lineTo(x,y){this.path.push([x,y])},
    fill(){if(this.path.length)this.fills.push(this.path)},
    fillText(...args){this.labels.push(args)}
  }
}

test('Показания входных стрелок следуют за переводами вплоть до конечного пути',()=>{
  for(const rail of yards){
    const s=rail.s,keys=Object.keys(rail.j)
    for(let mask=0;mask<2**keys.length;mask++){
      const points=Object.fromEntries(keys.map((key,i)=>[key,(mask>>i)&1]))
      for(const key of keys){
        const c=recorder()
        drawStand(c,rail,key,points[key],.45,points)
        const [x,y]=switchFoot(rail,key)
        const [[number,tx,ty]]=c.labels
        assert.equal(tx,x)
        assert.ok(ty<y)
        const label=switchLabel(s,key,points)
        if(key==='Д'){
          assert.equal(label,s.cities[points.Д])
          assert.equal(number,points.Д?'↗':'→')
          continue
        }
        const chosen={...points}
        if(key==='А'||key==='В')chosen.Б=1
        if(key==='А')chosen.В=0
        const target=actual(s,{chosen,secondary:key==='Г'})
        assert.equal(label,target?'Тупик '+target:key==='Г'?'Путь 2':'Путь 1')
        assert.equal(number,target?String(target):key==='Г'?'2':'1')
      }
    }
  }
})

test('В расписании остановки указывают тупик, а проезд без остановки — путь и город',()=>{
  const seen=new Set()
  for(const {station:s,trains} of levels)for(const t of trains){
    const key=t.secondary?'Г':'Б'
    const expected=t.secondary?'Путь 2':'Путь 1'
    if(t.target){
      assert.equal(destination(t,s),'Тупик '+t.target)
      assert.equal(itinerary(t,s),(s.id?expected+' → ':'')+'Тупик '+t.target)
      continue
    }
    const city=transitCity(s,t.secondary,t.west)
    assert.ok(city)
    assert.equal(destination(t,s),expected+' → '+city)
    assert.equal(itinerary(t,s),expected+' → '+city)
    assert.equal(switchLabel(s,key,Object.fromEntries(route(s,t))),expected)
    assert.equal(transitLabel(s,t.secondary,t.west),expected+' → '+city)
    seen.add(expected)
  }
  assert.deepEqual([...seen].sort(),['Путь 1','Путь 2'])
})

test('Сквозные пути имеют города в обоих направлениях, на первом макете только тупики',()=>{
  for(const {s,j} of yards){
    for(const secondary of [false,true]){
      const out=transitCity(s,secondary)
      const back=transitCity(s,secondary,true)
      if(secondary?!j.Г:!j.Б){
        assert.equal(out+back,'')
        continue
      }
      assert.ok(out && back && out!==back)
      if(secondary)assert.notEqual(out,transitCity(s))
    }
  }
  assert.equal(transitLabel(stations[1]),'Путь 1 → Йорк')
  assert.equal(transitLabel(stations[5],true),'Путь 2 → Флинт')
  assert.equal(transitLabel(stations[9],false,true),'Путь 1 → Нью-Йорк')
})

test('Каждое перо сходит в одну точку во всех слоях и плавно расширяется к пятке',()=>{
  for(const rail of yards)for(const j of Object.values(turnouts(rail))){
    for(const position of [0,.25,.5,.75,1]){
      const c=recorder()
      drawSwitch(c,rail,j.key,Number(position>=.5),position)
      for(const [index,arm] of j.arms.entries()){
        const points=blade(j,arm,position)
        assert.equal(points[0].width,0)
        assert.equal(points.at(-1).width,2.15)
        assert.equal(points.at(-1).offset,arm.side*gauge/2)
        for(let i=1;i<points.length;i++)assert.ok(points[i].width>points[i-1].width)
        const [tx,ty]=points[0].frame.point(points[0].offset)
        const layers=c.fills.slice(index*4,index*4+4)
        assert.equal(layers.length,4)
        for(const poly of layers){
          for(const [x,y] of [poly[0],poly.at(-1)])assert.ok(Math.hypot(tx-x,ty-4.2-y)<1e-8)
        }
      }
    }
  }
})

test('Передняя балка упора образует отдельный слой и заканчивается у плоскости остановки',()=>{
  for(const rail of yards){
    for(let lane=1;lane<=(rail.j.Г?4:rail.j.В?3:2);lane++){
      const back=recorder(),front=recorder()
      drawBuffer(back,rail,lane)
      drawBufferFront(front,rail,lane)
      assert.equal(back.fills.length,1)
      const top=front.fills[2].map(([x,y])=>unproject(x,y+27))
      const a=top.map(([u])=>u)
      assert.ok(Math.abs(Math.max(...a)-rail.stop(lane)-bufferFace)<1e-8)
      assert.ok(Math.abs(Math.min(...a)-rail.stop(lane)-(bufferFace-9))<1e-8)
      assert.equal(bufferFace,-35)
    }
  }
})
