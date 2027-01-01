import test from 'node:test'
import assert from 'node:assert/strict'
import {local} from '../game/consist.mjs'
import {firstView,viewStep,views} from '../game/locomotives.mjs'
import {paintBody} from '../tooling/sprites/livery.mjs'

const angles=Array.from({length:views},(_,i)=>firstView+i*viewStep)

// Снимаем команды мастерской до сглаживания. У маски Canvas область
// отсечения сохраняется в стеке, а текущий путь живёт независимо от стека.
function trace(id,phase){
  let mask,points=[],matrix
  const fills=[],images=[],saved=[]
  const c={
    beginPath(){points=[]},
    moveTo(...pt){points.push(pt)},lineTo(...pt){points.push(pt)},
    quadraticCurveTo(x,y,a,b){points.push([a,b])},
    fill(){fills.push({points,color:this.fillStyle})},
    clip(){mask=points},
    save(){saved.push([matrix,mask])},
    restore(){[matrix,mask]=saved.pop()},
    transform(...args){matrix=args},
    drawImage(...args){images.push({matrix,mask,args})},
    createLinearGradient(){return {addColorStop(){}}},
    arc(){},stroke(){},closePath(){}
  }
  paintBody(c,{kit:'kit',crew:'crew'},{id,phase,kind:'wagon',scale:.92})
  assert.equal(saved.length,0)
  return {fills,images}
}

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
