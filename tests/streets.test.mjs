import test from 'node:test'
import assert from 'node:assert/strict'
import {levels,stations} from '../game/campaign.mjs'
import {Field} from '../game/field.mjs'
import {Shift} from '../game/simulation.mjs'
import {Railway,project} from '../game/railway.mjs'
import {intersects} from '../game/depth.mjs'
import {surroundings} from '../game/neighborhood.mjs'
import {boulevardAxis,cityBlocks} from '../game/streets.mjs'
import {trafficAt,streetLife,sideTraffic,lampLevel} from '../game/street-life.mjs'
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
  ...town.furniture.map(({kind,a,b})=>box(a,b,kind==='bench'?19:3,4))
]

test('На изгибах бульвара переулки прорезают водостоки, бордюры оставляют перекрёстки открытыми',()=>{
  for(const s of cities){
    const a=96+2*[408,348,426,384][s.id-6]
    const strips=[],curbs=[]
    let points=[]
    const c=new Proxy({
      beginPath(){points=[]},
      moveTo(x,y){points.push([x,y])},
      lineTo(x,y){points.push([x,y])},
      fill(){
        if(points.length<4||points.length%2)return
        const [x,y]=points[0],[end]=points[points.length/2-1]
        const start=points.at(-1)[1]
        const d=val=>Math.round((boulevardAxis(s.id,x)-val)*100)/100
        const span=[Math.min(d(y),d(start)),Math.max(d(y),d(start))]
        if(span[1]-span[0]<100)return
        if(x===a-33&&end===a+33)strips.push(span)
        if((Math.abs(x-a)===33||Math.abs(end-a)===33)&&end-x===6)curbs.push(span)
      }
    },{get:(target,key)=>target[key]??(()=>{})})
    cityBlocks({c,s,upper:-100,lower:120,x0:-100,w:1800,road:400,waterline:320,noise:()=>.5,put(){},wharf(){}})
    for(const center of [0,237,474,711]){
      const r=center?30:44
      assert.ok(strips.some(([lo,hi])=>lo<=center+r-10&&hi>center+r),s.name)
      if(center)assert.ok(strips.some(([lo,hi])=>lo<center-r&&hi>=center-r+10),s.name)
      assert.ok(curbs.length>0&&curbs.every(([lo,hi])=>lo>=center+r||hi<=center-r),s.name)
    }
  }
})

test('Закруглённые концы газонов не заходят на бордюр даже на изгибе улицы',()=>{
  for(const s of cities){
    let a,b,angle,arcs,count=0
    const c=new Proxy({
      translate(x,y){a=x;b=y;angle=0},
      rotate(v){angle=v},
      beginPath(){arcs=[]},
      arc(...values){arcs.push(values)},
      fill(){
        if(!arcs?.length)return
        assert.equal(arcs.length,2)
        assert.ok(arcs[0][0]>0&&arcs[0][0]===-arcs[1][0])
        count++
        for(const [u,v,r,start,end] of arcs){
          assert.ok(r>0&&Math.abs(end-start-Math.PI)<1e-7)
          for(let i=0;i<=12;i++){
            const t=start+(end-start)*i/12
            const x=u+r*Math.cos(t),y=v+r*Math.sin(t)
            const along=a+x*Math.cos(angle)-y*Math.sin(angle)
            const across=b+x*Math.sin(angle)+y*Math.cos(angle)
            const distance=across<0?boulevardAxis(s.id,along)-across:across-400
            assert.ok(Math.abs(distance)>51.5,s.name+' у проспекта')
            for(let k=1;k<=3;k++)assert.ok(Math.abs(distance-k*237)>37,s.name+' у боковой улицы')
          }
        }
      }
    },{get:(target,key)=>target[key]??(()=>{})})
    cityBlocks({c,s,upper:-100,lower:120,x0:-100,w:1800,road:400,waterline:320,noise:()=>.1,put(){},wharf(){}})
    assert.ok(count>10,s.name)
  }
})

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

test('В Нью-Йорке машины отъезжают от тротуара и прибывают с дальнего конца переулка',()=>{
  const field=scene(stations[9]),fixed=obstacles(field)
  const {sideStreets,pedestrians}=field.town
  assert.ok(sideStreets.length>4)
  for(const street of sideStreets){
    const {a,b,depart,arrive,side}=street
    assert.equal(sideTraffic(street,0).b,b)
    assert.equal(sideTraffic(street,arrive).b,b)
    assert.equal(sideTraffic(street,(depart+arrive)/2),null)
    assert.equal(sideTraffic(street,depart+3).b,b+side*90)
    assert.equal(sideTraffic(street,arrive-3).b,b+side*90)
    assert.notEqual(sideTraffic(street,0).dir,sideTraffic(street,arrive).dir)
    for(let time=0;time<80;time+=.23){
      const p=sideTraffic(street,time)
      if(!p)continue
      const bounds=box(p.a,p.b,14,25)
      assert.equal(p.a,a)
      assert.ok(Math.abs(p.b-b)<=730)
      assert.ok(!fixed.some(o=>intersects(bounds,o)),'дом или фонарь '+a+', '+p.b)
      for(const {move,offset} of pedestrians){
        const q=move(time+offset)
        assert.ok(!intersects(bounds,box(q.a,q.b,4,4)),'пешеход '+a+', '+p.b)
      }
    }
  }
})

test('Уличные фонари плавно включаются по кварталам и гаснут без скачка на стыке цикла',()=>{
  const lamps=scene(stations[9]).town.furniture.filter(f=>f.kind==='lamp')
  assert.ok(new Set(lamps.map(({a,b})=>lampLevel(a,b,4))).size>2)
  for(const {a,b} of lamps){
    assert.equal(lampLevel(a,b,0),0)
    assert.equal(lampLevel(a,b,12),1)
    assert.equal(lampLevel(a,b,40),0)
    for(let frame=0;frame<=48*30;frame++){
      const delta=lampLevel(a,b,(frame+1)/30)-lampLevel(a,b,frame/30)
      assert.ok(Math.abs(delta)<.017)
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
