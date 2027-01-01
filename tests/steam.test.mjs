import assert from 'node:assert/strict'
import test from 'node:test'
import {drawSteam,loadSteam} from '../game/steam.mjs'

// Записываем команды Canvas без графической библиотеки и без растрового сравнения.
const original=globalThis.Image
try{
  globalThis.Image=class { async decode(){} }
  await loadSteam()
}finally{
  if(original===undefined)delete globalThis.Image
  else globalThis.Image=original
}

function frame(sample,time=1,seed=1,reduced=false){
  const images=[],ages=[],stack=[]
  const c={
    globalAlpha:.72,
    save(){stack.push(this.globalAlpha)},
    restore(){this.globalAlpha=stack.pop()},
    drawImage(img,sx,sy,sw,sh,x,y,w,h){
      assert(String(img.src).endsWith('/assets/steam.webp'))
      assert(sx>=0 && sy>=0 && sx+sw<=288 && sy+sh<=288)
      assert(this.globalAlpha>0 && this.globalAlpha<=.72)
      images.push({sx,sy,x,y,w,h,alpha:this.globalAlpha})
    }
  }
  drawSteam(c,age=>{ages.push(age);return sample(age)},time,92,seed,reduced)
  assert.equal(c.globalAlpha,.72)
  assert.equal(stack.length,0)
  assert.equal(ages[0],0)
  assert(ages.length<=13 && ages.every(age=>age>=0 && age<=1.08))
  return images
}

test('У устья нет отдельной неподвижной картинки, порции пара появляются по мере движения',()=>{
  assert.deepEqual(frame(()=>null),[])
  for(let id=0;id<3;id++){
    assert.deepEqual(frame(age=>age===0?[145,61]:null,2,id),[])
    const fresh=frame(age=>age<.14?[145,61]:null,2,id)
    assert.ok(fresh.length && fresh.every(i=>i.sy>=96 && i.y+i.h/2<61))
  }
})

test('После поворота шлейф помнит предыдущие координаты, пауза не сдвигает пар',()=>{
  const arc=age=>[165+age*71,83-Math.sin(age*3)*31]
  const first=frame(arc,3)
  assert(first.some(im=>im.sy===96))
  assert(first.some(im=>im.sy===192))
  assert.notDeepEqual(first,frame(age=>[165-age*71,83],3))
  assert.notDeepEqual(first,frame(arc,3.23))
  assert.deepEqual(first,frame(arc,3))
})

test('При уменьшенном движении у трубы нет статичной струи',()=>{
  const source=()=>[35,70]
  const images=frame(source,1,2,true)
  assert.equal(images.length,0)
  assert.deepEqual(images,frame(source,30,2,true))
})
