import test from 'node:test'
import assert from 'node:assert/strict'
import {levels} from '../game/campaign.mjs'
import {Field} from '../game/field.mjs'
import {Railway} from '../game/railway.mjs'
import {junctions,route} from '../game/simulation.mjs'
import {consist} from '../game/consist.mjs'

const canvas={save(){},restore(){},beginPath(){},ellipse(){},fill(){},moveTo(){},lineTo(){},stroke(){}}
function trip(level,t){
  const {station:s}=level
  const rail=new Railway(s,junctions(s))
  const chosen=Object.fromEntries(route(s,t))
  const departed=t.exit==null?null:t.ready+3
  if(departed!=null)chosen.Д=t.exit
  const doneAt=departed==null?t.end:departed+t.travel
  const train={...t,departed,doneAt,chosen,phase:'done'}
  const field=Object.assign(Object.create(Field.prototype),{
    s,rail,l:rail.length,shift:{time:doneAt,trains:level.trains},reduced:true,center:0,cross:0,
    canvas:{clientWidth:1024,clientHeight:768},back:{},r:1
  })
  const hasWindow='window' in globalThis
  if(!hasWindow)globalThis.window={devicePixelRatio:1}
  try{field.resize()}finally{if(!hasWindow)delete globalThis.window}
  field.scrub(t.west||departed!=null?1:0)
  function draw(age,centers=[]){
    const alpha=[]
    field.shift.time=doneAt+age
    field.drawTrain(canvas,train,(foot,paint,a)=>{
      centers.push((foot.min+foot.max)/2)
      alpha.push(a)
    })
    return alpha
  }
  return {field,train,draw}
}

test('Хановер-Джанкшен — на 19,3 с первый состав всё ещё виден на продолжении пути',()=>{
  const l=levels[1]
  const {draw}=trip(l,l.trains[0])
  for(const t of [19.15,19.3,20,21])assert.deepEqual(draw(t-16),[1,1,1])
})

test('Сакраменто — к появлению встречного состава хвост освободил путь без рывка',()=>{
  const l=levels[8],next=l.trains[4]
  const {field,train,draw}=trip(l,l.trains[2])
  const start=next.start-train.doneAt
  const before=consist(field.rail,train,train.doneAt).cars.at(-1).x
  let last=before,step=field.l/train.travel/40
  for(let i=0;i<=start*40;i++){
    const x=[]
    draw(i/40,x)
    const tail=Math.max(...x)
    if(i===0)assert.ok(Math.abs(tail-before)<1e-6)
    else{
      assert.ok(last>tail&&Math.abs(last-tail-step)<.06)
      step=last-tail
    }
    last=tail
  }
  const other=consist(field.rail,next,next.start).cars.at(-1)
  assert.ok(other.x-last>100)
  assert.equal(field.shift.time,next.start)
  assert.equal(train.doneAt,36)
})

test('Хвост транзита и отправления остаётся непрозрачным до ухода за край камеры',()=>{
  const seen=new Set()
  for(const l of levels)for(const t of l.trains){
    if(t.target&&t.exit==null)continue
    const {field,draw}=trip(l,t)
    for(const cross of [-100,0,100]){
      field.cross=cross
      for(let age=0;age<=18;age+=.25){
        // Сначала наблюдаем полный путь, включая свободный выбег, затем
        // проверяем тот же кадр в пределах реального окна планшета.
        const full=[],width=field.w
        field.w=16000
        const all=draw(age,full)
        field.w=width
        assert.ok(all.length>=2&&all.every(a=>a===1))
        const visible=full.some(x=>Math.abs(field.screen(x,0)[0]-width/2)<=width/2+30)
        if(!visible)continue
        const opacity=draw(age)
        assert.ok(opacity.length===all.length&&opacity.every(a=>a===1),
          `Смена ${l.id+1}, рейс ${t.id}, после выезда ${age} с, сдвиг ${cross}`)
        if(age>=.5)seen.add(t.west?'встречный':t.secondary?'второй':t.target?'отправление':'первый')
      }
    }
    // Давний рейс не должен даже рассчитывать новые положения осей.
    for(const line of field.rail.lines.values())line.pose=()=>assert.fail('Лишний расчёт состава')
    assert.deepEqual(draw(45),[])
  }
  assert.equal(seen.size,4)
})
