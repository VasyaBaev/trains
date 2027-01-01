import test from 'node:test'
import assert from 'node:assert/strict'
import {stations} from '../game/campaign.mjs'
import {junctions} from '../game/simulation.mjs'
import {Railway,crossX,project,unproject} from '../game/railway.mjs'
import {neighborhood,surroundings} from '../game/neighborhood.mjs'
import {arrange,intersects} from '../game/depth.mjs'

// Снимаем заливки с карты. Проверка использует настоящие границы настилов
// и троп, даже если после изменения сцены маршрут человека остался старым.
function scene(station,x0,w){
  const j=junctions(station),rail=new Railway(station,j)
  const upper=rail.line(1).side(0),lower=rail.line(j.Г?6:j.Б?0:2).side(0)
  const high=j.В?Math.min(upper,rail.line(3).side(0)):upper
  const ground=[]
  let origin
  const c=new Proxy({
    transform(u,v,z,t,x,y){
      if(z===crossX&&v===-.5)origin=unproject(x,y)
    },
    restore(){origin=null},
    fillRect(x,y,w,h){
      if(!origin||w<15||h<15)return
      const a=origin[0]+x,b=origin[1]+y
      ground.push({a,b,w,h})
    }
  },{get:(target,key)=>target[key]??(()=>{})})
  const {objects,road,pedestrians}=neighborhood(c,{},station,high,lower,x0,w,-1100,2100)
  const lines=(j.Г?[0,1,2,3,4,6]:j.В?[0,1,2,3]:j.Б?[0,1,2]:[1,2]).map(n=>rail.line(n))
  return {ground,road,pedestrians,props:arrange(objects),lines}
}

const villages=stations.slice(0,6)
test('Сельские жители ходят по земле дворов и тропинок, вне фундаментов, путей и колеи повозок',()=>{
  for(const s of villages){
    const {ground,road,pedestrians,props,lines}=scene(s,-500,3400)
    const {traffic}=surroundings(s.id)
    assert.ok(pedestrians.length>=3,s.name)
    for(const {id,move,offset} of pedestrians){
      const directions=new Set()
      for(let i=0;i<320;i++){
        const {a,b,direction,walking}=move(offset+i/4)
        if(walking)directions.add(direction)
        const [x]=project(a,b)
        if(x<0||x>2400)continue
        const where=s.name+' · '+id+' · '+Math.round(a)+', '+Math.round(b)
        assert.ok(lines.every(line=>Math.abs(b-line.side(a))>35),where+' у путей')
        if(traffic)assert.ok(Math.abs(b-road)>36,where+' на дороге')
        assert.ok(ground.some(p=>a>=p.a&&a<=p.a+p.w&&b>=p.b&&b<=p.b+p.h),where+' вне дорожки')
        const feet={a0:a-5,a1:a+5,b0:b-5,b1:b+5}
        assert.ok(!props.some(p=>intersects(p.foot,feet)),where+' в здании или дереве')
      }
      assert.ok(directions.size>=2,s.name)
    }
  }
})

test('На границе соседних участков камеры сохраняются позы и фазы шага жителей',()=>{
  for(const s of villages){
    const positions=({pedestrians},t)=>pedestrians.flatMap(({id,move,offset})=>{
      const p=move(t+offset)
      const [x]=project(p.a,p.b)
      return x>=480&&x<1024?[[id,p]]:[]
    })
    const left=scene(s,0,1024),right=scene(s,480,1024)
    for(const t of [0,1,4,12,20,35,60])assert.deepEqual(positions(left,t),positions(right,t),s.name)
  }
})
