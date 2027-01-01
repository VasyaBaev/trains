import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {levels} from '../game/campaign.mjs'
import {local,outlet,portrait} from '../game/consist.mjs'
import {section} from '../tooling/sprites/parts.mjs'
import {axles,chimney,radius} from '../game/livery.mjs'
import {fleet,cell,density,turns,views,firstView,viewStep,stamp,wheelColumn,yaw} from '../game/locomotives.mjs'

const parts=Object.assign({},...levels.map(fleet))
const angles=Array.from({length:views},(_,i)=>firstView+viewStep*i)
const radians=value=>value*Math.PI/180

test('Полный парк имеет лист на каждый тип и масштаб. Размеры PNG совпадают с шагом по рядам и фазам',()=>{
  assert.equal(Object.keys(parts).length,25)
  for(const [name,part] of Object.entries(parts)){
    const bytes=readFileSync(new URL('../assets/rolling/'+name+'.png',import.meta.url))
    const [w,h]=cell(part)
    assert.equal(bytes.toString('ascii',1,4),'PNG')
    assert.equal(bytes.readUInt32BE(16),w*density*turns,name)
    assert.equal(bytes.readUInt32BE(20),h*density*views,name)
    assert.equal(bytes[25],3,'Нужна палитра для '+name)
    assert.ok(w*density*turns<=4096&&h*density*views<=4096)
  }
})

test('Все 9200 прямоугольников выводятся одним вызовом без поворота, перекоса и отдельной ходовой части',()=>{
  let count=0
  for(const [name,part] of Object.entries(parts)){
    const [w,h,anchor]=cell(part)
    const step=2*Math.PI*radius(part)*part.scale/turns
    for(const [row,deg] of angles.entries()){
      const pose={...part,x:81,y:194,angle:radians(deg)}
      for(let col=0;col<turns;col++){
        const calls=[]
        stamp({drawImage(...args){calls.push(args)}},{[name]:name},pose,col*step)
        assert.deepEqual(calls,[[name,col*w*density,row*h*density,w*density,h*density,
          81-w/2,194-anchor,w,h]])
        assert.equal(wheelColumn(pose,-col*step),(turns-col)%turns)
        assert.equal(wheelColumn(pose,(turns+col)*step),col)
        count++
      }
    }
  }
  assert.equal(count,9200)
})

test('Поворот в обе стороны проходит соседние ряды, источник пара остаётся в трубе при движении навстречу',()=>{
  for(const part of Object.values(parts).filter(p=>p.kind==='engine')){
    let previous,mouth
    for(let a=-300;a<=360;a++){
      const pose={...part,x:341,y:516,angle:radians(a/10)}
      const phase=yaw(pose)
      assert.ok(Math.abs(phase-a/10)<=1.500001)
      if(previous!=null)assert.ok(phase===previous||phase===previous+3)
      const [x,y]=outlet(pose)
      const [dx,dy]=local(phase,pose.scale)(...chimney(part.id,part.west))
      assert.ok(Math.hypot(x-341-dx,y-512-dy)<1e-8)
      if(mouth)assert.ok(Math.hypot(x-mouth[0],y-mouth[1])<2)
      previous=phase
      mouth=[x,y]
    }
  }
})

test('Под ранними вагонами две оси, под поздними и тендерами две двухосные тележки',()=>{
  for(const part of Object.values(parts)){
    const wheels=axles(part)
    if(part.kind==='engine'){
      if(part.id===5)assert.deepEqual(wheels.map(([,r])=>r>5),[false,true,true,true,true])
      continue
    }
    const pos=wheels.map(([u])=>u)
    assert.equal(pos.length,part.kind==='wagon'&&part.id<2?2:4)
    assert.deepEqual(pos,pos.map(u=>-u).reverse())
    assert.equal(pos.at(-1),part.half)
    if(pos.length===4)assert.ok(pos[1]-pos[0]<pos[2]-pos[1])
    for(let i=1;i<pos.length;i++)assert.ok(pos[i]-pos[i-1]>2*radius(part))
  }
})

test('Сечение котла и цистерны следует оси состава независимо от масштаба',()=>{
  let last=1
  for(const angle of angles){
    const {dx,dy,face}=section(angle,local(angle,.92))
    const [x,y]=local(angle,1.12)(32,0,0)
    assert.ok(Math.abs(dx*y-dy*x)<1e-8)
    assert.ok(Math.abs(Math.hypot(dx,dy)-1)<1e-8)
    assert.equal(face,section(angle,local(angle,1.12)).face)
    assert.ok(face<last&&face>.19)
    if(angle===0)assert.ok(face>.67&&face<.69)
    if(angle===-30)assert.ok(face>.88)
    last=face
  }
})

test('Портрет на финише и значок на карте повторяют прямой ракурс каждой машины',()=>{
  for(const part of Object.values(parts).filter(p=>p.kind==='engine'&&!p.west)){
    const {span,anchor,scale,mouth}=portrait(part.id)
    assert.equal(scale,part.scale)
    const [dx,dy]=outlet({...part,angle:0,x:0,y:0})
    assert.ok(Math.abs((mouth[0]-.5)*span-dx)<1e-8)
    assert.ok(Math.abs((mouth[1]-anchor)*span-dy)<1e-8)
    assert.ok(mouth[0]>.1&&mouth[1]>.03)
  }
})
