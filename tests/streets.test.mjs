import test from 'node:test'
import assert from 'node:assert/strict'
import {levels,stations} from '../game/campaign.mjs'
import {Field} from '../game/field.mjs'
import {Shift} from '../game/simulation.mjs'
import {Railway,project} from '../game/railway.mjs'
import {intersects} from '../game/depth.mjs'
import {surroundings} from '../game/neighborhood.mjs'
import {boulevardAxis} from '../game/streets.mjs'
import {trafficAt,streetLife} from '../game/street-life.mjs'
import {bankAt,riverOffset} from '../game/river.mjs'

const cities=stations.slice(6)
function scene(s,x0=-360,w=3930){
  const shift=new Shift(levels.find(l=>l.station===s))
  const j=shift.junctions,rail=new Railway(s,j),l=rail.length
  const context=new Proxy({measureText:t=>({width:t.length*8})},{get:(o,k)=>o[k]??(()=>{})})
  const field=Object.assign(Object.create(Field.prototype),{
    s,j,l,rail,w,h:1024,z:1,r:1,min:100,max:l,center:w/2+x0,cross:0,
    back:{getContext:()=>context},district:surroundings(s.id),throws:{},shift
  })
  field.landscape()
  return field
}
const box=(a,b,u,v)=>({a0:a-u,a1:a+u,b0:b-v,b1:b+v})
const obstacles=({town,props})=>[
  ...props.map(p=>p.foot),
  ...town.furniture.map(({kind,a,b})=>box(a,b,kind==='bench'?19:kind==='parked'?14:3,kind==='parked'?25:4))
]

test('Пешеходы обходят клумбы, фасады и скамьи, не выходят на рельсы и мостовую',()=>{
  for(const s of cities){
    const field=scene(s)
    const {town,rail}=field
    const fixed=obstacles(field)
    const paths=rail.tracks(-400,3900).map(p=>p.line)
    assert.ok(town.pedestrians.length>5)
    for(let tick=0;tick<240;tick++){
      const people=[]
      for(const {move,offset} of town.pedestrians){
        const {a,b}=move(tick/3+offset)
        const [x]=project(a,b)
        if(x< -300||x>3300)continue
        const label=s.name+' · '+Math.round(a)+', '+Math.round(b)
        const feet=box(a,b,4,4)
        assert.ok(!fixed.some(p=>intersects(p,feet)),label+' — занято')
        assert.ok(!people.some(p=>intersects(p,feet)),label+' — встречный прохожий')
        people.push(feet)
        assert.ok(Math.abs(b-boulevardAxis(s.id,a))>=48,label+' — проезжая часть')
        if(s.id!==7)assert.ok(Math.abs(b-town.road)>=48,label+' — ближняя улица')
        assert.ok(paths.every(p=>Math.abs(p.side(a)-b)>31),label+' — пути')
      }
    }
  }
})

test('Колёса остаются в полосе, встречные автомобили разъезжаются на обеих улицах',()=>{
  for(const s of cities){
    const field=scene(s)
    const fixed=obstacles(field)
    const {lanes,road}=field.town
    if(s.id===9)assert.deepEqual(lanes.map(l=>l.dir),['SW','NE','NE','SW'])
    for(let k=0;k<185;k++){
      const vehicles=trafficAt(lanes,-250,3200,k*.37)
      for(const [i,{a,b,vehicle,angle}] of vehicles.entries()){
        const axis=b<0?u=>boulevardAxis(s.id,u):()=>road
        const label=s.name+' · '+Math.round(a)+', '+Math.round(b)
        for(const side of [-15,15])for(const end of [-1,1]){
          const d=(vehicle?36:25)*end
          const u=a+d*Math.cos(angle)-side*Math.sin(angle)
          const v=b+d*Math.sin(angle)+side*Math.cos(angle)
          assert.ok(Math.abs(v-axis(u))<42,label+' — бордюр')
          assert.ok(!fixed.some(p=>intersects(p,box(u,v,1,1))),label+' — препятствие')
        }
        for(const other of vehicles.slice(i+1)){
          const separation=Math.abs((other.b-axis(other.a))-(b-axis(a)))
          assert.ok(Math.abs(other.a-a)>77||separation>=36,label+' — встречный транспорт')
        }
      }
    }
  }
})

test('Поперечная дорожка к берегу и судно используют одно русло',()=>{
  for(const id of [7,8])for(const sign of [-1,1]){
    const base=418
    for(let a=-500;a<3500;a+=11){
      const b=bankAt(a,base,id,sign)
      const [x]=project(a,b)
      assert.ok(Math.abs(b-(base+290+sign*90+riverOffset(x,id,sign)))<1e-6)
    }
  }
})

test('При сдвиге камеры уличное движение непрерывно, при ограничении движения оно остановлено',()=>{
  for(const s of cities){
    const sample=(field,time,reduced=false,start=0)=>{
      const entries=[]
      streetLife(null,{},field.town,time,reduced,field.center,field.w/2,x=>x>=start+500&&x<=start+1000,
        f=>entries.push([f.front,f.base,f.left,f.right]))
      return entries
    }
    const left=scene(s,0,1024)
    for(const start of [0,284,566,942,1530,1772,2138]){
      const a=scene(s,start,1024),b=scene(s,start+480,1024)
      for(const t of [0,2,5,11,16,35,119]){
        assert.deepEqual(sample(a,t,false,start),sample(b,t,false,start),s.name+' · '+start+' · '+t)
      }
    }
    assert.deepEqual(sample(left,0,true),sample(left,12,true))
    assert.notDeepEqual(sample(left,0),sample(left,12))
  }
})
