import test from 'node:test'
import assert from 'node:assert/strict'
import {local} from '../game/consist.mjs'
import {firstView,viewStep,views,fleet} from '../game/locomotives.mjs'
import {levels} from '../game/campaign.mjs'
import {paintBody} from '../tooling/sprites/livery.mjs'

const angles=Array.from({length:views},(_,i)=>firstView+i*viewStep)

// Снимаем команды мастерской до сглаживания. У маски Canvas область
// отсечения сохраняется в стеке, а текущий путь живёт независимо от стека.
function trace(id,phase,vehicle={kind:'wagon',scale:.92}){
  let mask,points=[],matrix,order=0
  const fills=[],images=[],saved=[],strokes=[]
  const seated={width:512}
  const c={
    beginPath(){points=[]},
    moveTo(...pt){points.push(pt)},lineTo(...pt){points.push(pt)},
    quadraticCurveTo(x,y,a,b){points.push([a,b])},
    fill(){fills.push({points,color:this.fillStyle,order:order++})},
    stroke(){strokes.push({points,order:order++})},
    fillRect(...rect){fills.push({rect,points:[],order:order++})},
    clip(){mask=points},
    save(){saved.push([matrix,mask])},
    restore(){[matrix,mask]=saved.pop()},
    transform(...args){matrix=args},
    drawImage(...args){images.push({matrix,mask,args,order:order++})},
    createLinearGradient(){return {addColorStop(){}}},
    createRadialGradient(){return {addColorStop(){}}},
    arc(){},ellipse(){},closePath(){},translate(){},rotate(){},scale(){},fillText(){}
  }
  paintBody(c,{kit:'kit',crew:'crew',seated},{id,phase,...vehicle})
  assert.equal(saved.length,0)
  return {fills,images,strokes,driver:images.find(i=>i.args[0]===seated)}
}

const vehicles=Object.values(Object.assign({},...levels.map(fleet)))

test('Открытая лавка остаётся за котлом, ближний поручень перед машинистом',()=>{
  for(const part of vehicles.filter(v=>v.kind==='engine'&&v.id<2))for(const phase of angles){
    const {driver,fills,images,strokes}=trace(part.id,phase,part)
    const p=local(phase,part.scale)
    const pipe=(a,b)=>strokes.find(({points})=>{
      const [x,y]=p(...a),[u,v]=p(...b)
      return points.length===2&&points[0][0]===x&&points[0][1]===y&&points[1][0]===u&&points[1][1]===v
    })
    const atlantic=part.id===0
    const seat=fills.find(f=>f.color===(atlantic?'#943e21':'#ce8239'))
    const back=atlantic?pipe([-28,-12,16],[-28,-12,55]):pipe([30,-13,33],[30,13,33])
    const front=atlantic?pipe([-28,12,16],[-28,12,55]):pipe([12,13,29],[30,13,29])
    const boiler=atlantic?fills.find(f=>f.rect):images.find(i=>i.args[1]===19&&i.args[2]===650)
    assert.ok(back.order<driver.order&&seat.order<driver.order)
    assert.ok(driver.order<boiler.order&&boiler.order<front.order)
  }
})

test('Во всех закрытых кабинах машинист виден только через боковое окно',()=>{
  for(const part of vehicles.filter(v=>v.kind==='engine'&&v.id>=2))for(const phase of angles){
    const {driver}=trace(part.id,phase,part)
    const p=local(phase,part.scale),center=part.west?-20.5:20.5
    const window=[[-8.5,32.5],[-8.5,45],[-5,48.4],[5,48.4],[8.5,45],[8.5,32.5]]
    assert.deepEqual(driver.mask,window.map(([x,z])=>p(center+x,14,z)))
  }
})

test('Кромки конверта лежат в плоскости синего борта при каждом повороте',()=>{
  for(const angle of angles){
    const {images}=trace(3,angle)
    assert.equal(images.length,1)
    const {matrix,args}=images[0]
    const [a,b,c,d,x,y]=matrix
    const [u,v,width,height]=args.slice(-4)
    const p=local(angle,.92)
    for(const i of [u,u+width])for(const j of [v,v+height]){
      const [px,py]=p(i,14,31-j)
      assert.ok(Math.hypot(px-x-a*i-c*j,py-y-b*i-d*j)<1e-7)
    }
  }
})

test('Панели сдвижной двери не пересекают торец товарного вагона',()=>{
  for(const angle of angles){
    const {fills}=trace(2,angle)
    const p=local(angle,.92)
    const door=fills.find(f=>f.color==='#be4023')
    assert.deepEqual(door.points,[p(-11,14.5,16),p(11,14.5,16),p(11,14.5,45),p(-11,14.5,45)])
    // Длинная грань двери не должна создавать лишнюю стенку в глубине.
    for(const f of fills){
      if(f.points.some(([x,y])=>Math.hypot(x-p(-11,14.5,16)[0],y-p(-11,14.5,16)[1])<1e-7)){
        assert.ok(f.points.every(([x])=>x>=p(-11,14,16)[0]-1e-7))
      }
    }
  }
})

test('Маской пассажиров остаются оконные арки при наличии штор',()=>{
  for(const id of [4,5,7])for(const angle of angles){
    const {images}=trace(id,angle),p=local(angle,.92)
    assert.equal(images.length,3)
    for(const [i,u] of [-20,-7,20].entries()){
      assert.deepEqual(images[i].mask,[p(u-5,14,28),p(u-5,14,41),p(u+5,14,41),p(u+5,14,28)])
    }
  }
})
