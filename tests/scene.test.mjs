import test from 'node:test'
import assert from 'node:assert/strict'
import {local,consist} from '../game/consist.mjs'
import {axles} from '../game/rolling.mjs'
import {yaw,wheelColumn,turns} from '../game/locomotives.mjs'
import {levels,stations} from '../game/campaign.mjs'
import {junctions,route} from '../game/simulation.mjs'
import {Railway,gauge,project,unproject,bufferFace,crossSlope} from '../game/railway.mjs'
import {building,entrance} from '../game/scenery.mjs'
import {walls,stationSite,facade} from '../game/station.mjs'
import {footprint} from '../game/depth.mjs'
import {platform} from '../game/platforms.mjs'
import {Field} from '../game/field.mjs'

test('Камера сохраняет исходные пропорции и направление поперечных досок при прокрутке',()=>{
  for(const z of [.58,.84,1,1.42])for(const cross of [-87,0,65]){
    const camera={z,cross,w:1024,h:768,center:1280,base:104}
    const at=(a,b)=>Field.prototype.screen.call(camera,...project(a,b))
    const [x,y]=at(1280,cross)
    assert.ok(Math.abs(x-512)<1e-7)
    for(const [a,b,tilt] of [[1,0,-.5],[0,1,42/116]]){
      const [i,j]=at(1280+a*100,cross+b*100)
      assert.ok(Math.abs((j-y)/(i-x)-tilt)<1e-7)
    }
  }
  for(const [key,n,count] of [['regions',3,9],['town',4,16],['depot',3,3]]){
    for(let i=0;i<count;i++){
      let draw
      const halves=[],axes=[]
      const g={drawImage(...args){halves.push(args)},setTransform(...args){axes.push(args)}}
      const canvas={ownerDocument:{createElement(){return {getContext:()=>g}}}}
      const wall=facade(key,i)
      const ctx={canvas,drawImage(...args){draw=args}}
      building(ctx,{width:n*(wall?.d??250)},key,i,250,140,175,n)
      if(!wall){
        assert.equal(draw[3],draw[4])
        assert.equal(draw[7],draw[8])
        continue
      }
      assert.equal(halves.length,2)
      assert.equal(halves[0][3]+halves[1][3],wall.d)
      assert.ok(Math.abs(draw[3]/draw[0].width-draw[4]/draw[0].height)<1e-8)
      const {u,v,x0,y0,x1,y1}=wall
      for(const [j,x,y,slope] of [[0,x0,y0,crossSlope],[1,x1,y1,-.5]]){
        const [sx,tilt,skew,sy,dx,dy]=axes[j]
        assert.deepEqual([sx,skew,sy,dx],[1,0,1,0])
        assert.ok(Math.abs((y+tilt*x+dy-v-wall.pad)/(x-u)-slope)<1e-8,key+i)
        assert.ok(Math.abs(tilt*u+dy-wall.pad)<1e-8)
        assert.deepEqual(halves[j].slice(3,5),halves[j].slice(7,9))
      }
    }
  }
})

test('Все десять вокзалов стоят четырьмя углами на полу, оба фасада параллельны осям',()=>{
  for(const s of stations){
    const rail=new Railway(s,junctions(s)),deck=platform(rail,1)
    const {hall,apron}=stationSite(rail,deck),foot=footprint(hall)
    const {u,v,x0,y0,x1,y1,side,face}=walls(s.id)
    // Независимо проецируем крайние точки стен на листе. Ни одна стойка
    // не становится уже или ниже из-за поправки наклона стены.
    const projectWall=(x,y,slope)=>[hall.x+(x-188)*hall.size/376,
      hall.y+(y-v+(x-u)*slope)*hall.size/376]
    const [x,y]=projectWall(u,v,0),[l,t]=projectWall(x0,y0,side),[r,k]=projectWall(x1,y1,face)
    assert.ok(Math.abs((t-y)/(l-x)-crossSlope)<1e-8,s.name)
    assert.ok(Math.abs((k-y)/(r-x)+.5)<1e-8,s.name)
    assert.ok(Math.abs(projectWall(x1,y1+50,face)[1]-k-50*hall.size/376)<1e-8)
    assert.ok(apron.start>=deck.start&&apron.end<=deck.end&&apron.outer===deck.inner,s.name)
    for(const [a,b] of [[l,t],[r,k],[x,y],[l+r-x,t+k-y]].map(p=>unproject(...p))){
      assert.ok(a>=apron.start+15&&a<=apron.end-15&&b>=apron.inner+15&&b<=deck.outer-15,s.name)
      assert.ok(Math.min(Math.abs(a-foot.a0),Math.abs(a-foot.a1))<1e-7)
      assert.ok(Math.min(Math.abs(b-foot.b0),Math.abs(b-foot.b1))<1e-7)
    }
  }
})

test('Верхняя плоскость обоих лестничных проёмов параллельна шпалам и рельсам',()=>{
  for(const [u,v] of [[21,10],[16,6]]){
    const lines=[]
    const c={save(){},restore(){},beginPath(){this.points=[]},lineTo(...p){this.points.push(p)},
      closePath(){},fill(){lines.push(this.points)},moveTo(){},stroke(){},arc(){},fillRect(){}}
    entrance(c,342,-157,0,u,v)
    const corners=lines[0].map(pt=>unproject(...pt).map(Math.round))
    assert.deepEqual(corners,[[342-u,-157-v],[342+u,-157-v],[342+u,-157+v],[342-u,-157+v]])
  }
})

function checkContact({line,travel},part,where){
  const headRadius=2.15 // Полуширина металлической головки в drawTracks
  const phase=yaw(part),column=wheelColumn(part,travel)
  assert.ok(phase>=-30&&phase<=36&&phase%3===0)
  assert.ok(Math.abs(phase-part.angle*180/Math.PI)<=1.5+1e-8)
  assert.ok(Number.isInteger(column)&&column>=0&&column<turns)
  const theta=phase*Math.PI/180,cos=Math.cos(theta),sin=Math.sin(theta)
  for(const [u] of axles(part)){
    const d=u*part.scale
    const ideal=line.frame(line.axis(part.d+d))
    for(const side of [-gauge/2,gauge/2]){
      const [dx,dy]=project(d*cos-side*sin,d*sin+side*cos)
      const x=part.x+dx,y=part.y+dy
      const [x0,y0]=ideal.point(side)
      const [a,b]=unproject(x-x0,y-y0)
      // На изгибе жёсткая рама сдвигает колёса вдоль рельса.
      // Ищем опору на той же нити с учётом этого смещения.
      const along=a*ideal.dx+b*ideal.dy
      const f=line.frame(ideal.a+ideal.dx*along)
      const [rx,ry]=f.point(side)
      const gap=Math.hypot(...unproject(x-rx,y-ry))
      const [tx,ty]=project(f.dx,f.dy)
      const screen=Math.abs((x-rx)*ty-(y-ry)*tx)/Math.hypot(tx,ty)
      if(!(gap<=headRadius&&screen<=1.7)){
        assert.fail(`${where}, ${part.kind}, ось ${u}, нить ${side}: ${gap} на поле, ${screen} в проекции`)
      }
    }
  }
}

test('Колёса цельных кадров с шагом 3° остаются на своих рельсах при прибытии и отправлении',()=>{
  for(const {id,station,trains} of levels){
    const rail=new Railway(station,junctions(station))
    for(const t of trains){
      const chosen=Object.fromEntries(route(station,t))
      const departed=t.exit==null?null:t.ready
      if(departed!=null)chosen.Д=t.exit
      const trip={...t,chosen,departed}
      for(const start of departed==null?[t.start]:[t.start,departed]){
        for(let tick=0;tick<=40*t.travel;tick++){
          const time=start+tick/40
          const train=consist(rail,trip,time)
          const where=`Смена ${id+1}, рейс ${t.id}, ${time} с`
          for(const part of train.cars)checkContact(train,part,where)
        }
      }
      if(t.target){
        const {engine}=consist(rail,trip,t.end)
        const [front]=unproject(...local(yaw(engine),engine.scale)(-40,0,0))
        assert.ok(engine.a+front>rail.stop(t.target)+bufferFace+10)
      }
    }
  }
})
