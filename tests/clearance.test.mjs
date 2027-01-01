import test from 'node:test'
import assert from 'node:assert/strict'
import {stations,levels} from '../game/campaign.mjs'
import {Field} from '../game/field.mjs'
import {Railway,crossX,unproject} from '../game/railway.mjs'
import {Shift} from '../game/simulation.mjs'
import {surroundings} from '../game/neighborhood.mjs'
import {platform} from '../game/platforms.mjs'
import {stationSite} from '../game/station.mjs'
import {loadingBounds} from '../game/scenery.mjs'
import {platformCast} from '../game/walkers.mjs'
import {intersects} from '../game/depth.mjs'

// Одно широкое окно на станцию. Берём именно те участки, которые поле
// передало в отрисовку путей, включая продолжения за краями камеры.
function landscape(s){
  const shift=new Shift(levels.find(level=>level.station===s))
  const j=shift.junctions,rail=new Railway(s,j),l=rail.length
  const tracks=rail.tracks.bind(rail)
  rail.tracks=(...args)=>(rail.paths=tracks(...args))
  const noop=()=>{}
  const main=platform(rail,1),{apron}=stationSite(rail,main),pads=[]
  // Снимаем обе заливки каждой площадки из drawForecourt. Смещение цоколя
  // вниз на y в проекции даёт сдвиг (−crossX*y, y) в координатах поля.
  let lift
  const context=new Proxy({
    measureText:t=>({width:t.length*8}),
    transform(a,b,c,d,x,y){lift=y},
    fillRect(a,b,w,h){
      const patch=[main,apron].find(p=>a===p.start&&b===p.inner&&w===p.end-p.start)
      if(!patch||lift===undefined)return
      const label=(patch===main?'настил Т1':'площадка вокзала')+(lift?' (цоколь)':'')
      pads.push({label,patch,lift,foot:box(a-crossX*lift,a+w-crossX*lift,b+lift,b+h+lift)})
      lift=undefined
    }
  },{get:(o,k)=>o[k]??noop})
  const field=Object.assign(Object.create(Field.prototype),{
    s,j,l,rail,w:l+1020,h:1024,z:1,r:1,min:100,max:l,center:l/2+30,cross:0,
    back:{getContext:()=>context},district:surroundings(s.id),throws:{},shift
  })
  field.landscape()
  return {field,main,apron,pads}
}

const tag=o=>o.label??o.name+'['+o.index+'] x='+Math.round(o.x)
const box=(a0,a1,b0,b1)=>({a0,a1,b0,b1})

// Берём оба края балласта по нормали к соседним сечениям, как в drawPaths.
// На повороте проверяем ещё четыре нормали самого четырёхугольника.
function checkBallast(props,{lane,frames},station){
  const axis=frames.map(f=>f.b)
  const lo=Math.min(...axis)-27,hi=Math.max(...axis)+27+4
  const nearby=props.filter(({foot:f})=>f.b0<hi&&f.b1>lo)
  if(!nearby.length)return
  for(const lift of [0,1,4]){
    const edge=(f,d)=>{
      const [x,y]=f.point(d)
      return unproject(x,y+lift)
    }
    let left=edge(frames[0],-27),right=edge(frames[0],27)
    for(let i=1;i<frames.length;i++){
      const p=edge(frames[i],-27),q=edge(frames[i],27)
      const quad=[left,right,q,p]
      left=p;right=q
      const a=quad.map(v=>v[0]),b=quad.map(v=>v[1])
      const bounds=box(Math.min(...a),Math.max(...a),Math.min(...b),Math.max(...b))
      for(const o of nearby){
        const f=o.foot
        if(!intersects(bounds,f))continue
        const apart=quad.some(([x,y],k)=>{
          const [u,v]=quad[(k+1)%4],da=y-v,db=u-x
          const range=quad.map(([a,b])=>a*da+b*db)
          const mid=((f.a0+f.a1)*da+(f.b0+f.b1)*db)/2
          const radius=((f.a1-f.a0)*Math.abs(da)+(f.b1-f.b0)*Math.abs(db))/2
          return mid+radius<=Math.min(...range)||mid-radius>=Math.max(...range)
        })
        assert.ok(apart,station+' — '+tag(o)+' и балласт ветви '+lane)
      }
    }
  }
}

test('Вокзалы, площадки и деревья свободны от пересечений с соседними основаниями, балластом и лестницами',()=>{
  for(const s of stations){
    const {field:{rail,props,entrances,boards},main,apron,pads}=landscape(s)
    const hall=props.find(o=>o.name==='stations'&&o.index===s.id)?.foot
    assert.ok(hall&&apron.start>main.start&&apron.end<main.end&&apron.outer===main.inner&&
      hall.a0>apron.start&&hall.a1<apron.end&&hall.b0>apron.inner&&hall.b1<main.outer,
      s.name+' — все стены стоят на объединённой площадке')
    for(const patch of [apron,main]){
      const parts=pads.filter(p=>p.patch===patch)
      assert.ok(parts.some(p=>p.lift>0)&&parts.some(p=>p.lift===0&&p.foot.b1>=patch.outer),
        s.name+' — настил и цоколь')
    }
    assert.equal(entrances.length,s.id>=6?2:0,s.name)
    const decks=[]
    const warehouses=props.filter(o=>o.loading).map(o=>({foot:loadingBounds(o.foot),label:'настил склада'}))
    for(const path of rail.paths){
      checkBallast([...props,...pads,...warehouses],path,s.name)
      const n=path.lane
      if(n<2||n>4)continue
      const {start,end,inner,outer,z}=platform(rail,n)
      // Пятно основания и видимая плоскость приподнятого настила.
      for(const h of new Set([0,z]))decks.push({n,foot:box(start+crossX*h,end+crossX*h,inner-h,outer-h)})
    }
    for(const {foot,label} of [...pads,...warehouses]){
      for(const d of decks)assert.ok(!intersects(foot,d.foot),s.name+' — '+label+' и настил Т'+d.n)
      for(const {foot:f} of boards){
        const [a,b]=unproject(f.front,f.base)
        assert.ok(!intersects(foot,box(a,a+f.right,b-f.left/crossX,b)),s.name+' — '+label+' и табличка')
      }
    }
    for(const {a,b,half,radius,z} of entrances){
      const n=z===0?1:2,{start,end,inner,outer}=platform(rail,n)
      assert.ok(a-half>=start&&a+half<=end&&b-radius>=inner&&b+radius<=outer,s.name+' — лестница Т'+n)
    }
    for(const [i,o] of props.entries()){
      const f=o.foot,where=s.name+' — '+tag(o)
      for(let k=0;k<i;k++){
        if(intersects(f,props[k].foot))assert.fail(where+' и '+tag(props[k]))
      }
      for(const {a,b,half,radius} of entrances){
        assert.ok(!intersects(f,box(a-half,a+half,b-radius,b+radius)),where+' и лестница')
      }
      for(const {patch,foot,label} of pads){
        // На основном перроне стоят только сам вокзал и штабель ящиков.
        if(o.name==='stations'||patch===main&&o.name==='town'&&o.index===6)continue
        assert.ok(!intersects(f,foot),where+' и '+label)
      }
      for(const {n,foot} of decks)assert.ok(!intersects(f,foot),where+' и настил Т'+n)
    }
    const nearby=props.filter(o=>intersects(o.foot,box(main.start,main.end,main.inner,main.outer)))
    for(let i=0;i<240;i++)for(const p of platformCast(main.outer,i/10)){
      const a=p.a+main.shift
      for(const o of nearby)assert.ok(!intersects(o.foot,box(a-.1,a+.1,p.b-.1,p.b+.1)),
        s.name+' — пешеход '+p.id+' и '+tag(o))
    }
  }
})
