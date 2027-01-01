import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stations} from '../game/campaign.mjs'
import {winterStation} from '../game/winter-campaign.mjs'
import {winterProp} from '../game/snow.mjs'
import {Railway,project,unproject} from '../game/railway.mjs'
import {junctions} from '../game/simulation.mjs'
import {platform} from '../game/platforms.mjs'
import {facade,stationSite} from '../game/station.mjs'
import {building} from '../game/scenery.mjs'
import {footprint,compareGround} from '../game/depth.mjs'

function near(value,expected){
  assert.ok(Math.abs(value-expected)<1e-7,`${value} вместо ${expected}`)
}

test('Передний и задний края прямоугольника сохраняют обе оси и длины в любой части поля',()=>{
  for(const a of [-800,0,3400])for(const b of [-970,0,1300]){
    const [x,y]=project(a,b)
    for(const [da,db,dx,dy] of [[100,0,100,-50],[0,100,116,42],[100,100,216,-8]]){
      const [u,v]=project(a+da,b+db)
      near(u-x,dx)
      near(v-y,dy)
      const [i,j]=unproject(u,v)
      near(i,a+da)
      near(j,b+db)
    }
  }
})

// Столбцы, строки и номера ячеек с измеренными цоколями.
const sheets={
  stations:[2,5,stations.map(s=>s.id)],
  regions:[3,3,[0,1,3,5,6,7,8]],
  town:[4,4,[5]],
  depot:[3,1,[0,1,2]],
  'winter-objects':[3,3,[0,1,2]],
  'winter-forest':[2,2,[3]]
}

// Проверяем размер самого файла. После переупаковки старые замеры могут
// по-прежнему давать правильные наклоны, но совсем в другой ячейке.
function atlas(name){
  const b=readFileSync(new URL('../assets/'+name+'.webp',import.meta.url))
  switch(b.toString('ascii',12,16)){
    case 'VP8X': return {width:b.readUIntLE(24,3)+1,height:b.readUIntLE(27,3)+1}
    case 'VP8L': return {width:(b.readUInt16LE(21)&16383)+1,height:((b.readUIntLE(22,3)>>6)&16383)+1}
    case 'VP8 ': return {width:b.readUInt16LE(26)&16383,height:b.readUInt16LE(28)&16383}
    default: assert.fail('Не удалось прочитать размеры листа '+name)
  }
}

// Перехватываем фактические преобразования перед отрисовкой в Canvas.
function render(o,img,columns){
  const matrices=[],pieces=[]
  let placement
  const g={setTransform(...m){matrices.push(m)},drawImage(...args){pieces.push(args)}}
  const canvas={ownerDocument:{createElement:()=>({getContext:()=>g})}}
  const c={canvas,drawImage(...args){placement=args}}
  const {name,index,x,y,size,anchor}=o
  building(c,img,name,index,x,y,size,columns,anchor)
  const [surface,dx,dy,width,height]=placement
  const scale=width/surface.width
  near(scale,height/surface.height)
  near(scale,size/(img.width/columns))
  assert.equal(matrices.length,2)
  assert.equal(pieces.length,2)
  return (piece,u,v)=>{
    const [a,b,c,d,e,f]=matrices[piece]
    const [,srcX,srcY,w,h,x0,y0,dw,dh]=pieces[piece]
    const side=img.width/columns
    assert.deepEqual([srcX,srcY,w,h],[index%columns*side+x0,Math.floor(index/columns)*side+y0,dw,dh])
    assert(u>=x0&&u<=x0+w&&v>=y0&&v<=y0+h)
    return [dx+scale*(a*u+c*v+e),dy+scale*(b*u+d*v+f)]
  }
}

for(const [name,[columns,rows,expected]] of Object.entries(sheets)){
  test('Измеренные стены, одинаковая высота стоек и опоры · '+name,()=>{
    const img=atlas(name)
    const indices=Array.from({length:rows*columns},(_,i)=>i).filter(i=>facade(name,i))
    assert.deepEqual(indices,expected)
    for(const index of indices){
      const {d,u,v,x0,y0,x1,y1}=facade(name,index)
      assert.deepEqual([img.width,img.height],[d*columns,d*rows])
      assert(x0<u&&u<x1)
      for(const [x,y,size] of [[-480,928,105],[931,-410,330]]){
        const o={name,index,x,y,size,anchor:v/d}
        const foot=footprint(o)
        const pixel=render(o,{...img},columns)
        for(const [i,a,b,slope] of [[0,x0,y0,42/116],[1,x1,y1,-.5]]){
          const [cx,cy]=pixel(i,u,v)
          near(cx,foot.front)
          near(cy,foot.base)
          const [px,py]=pixel(i,a,b)
          near((py-cy)/(px-cx),slope)
          near(px-cx,(a-u)*size/d)
          const [pa,pb]=unproject(px,py)
          near(pa,i?foot.a1:foot.a0)
          near(pb,i?foot.b1:foot.b0)
          const [tx,ty]=pixel(i,a,b-50)
          near(tx,px)
          near(py-ty,50*size/d)
        }
      }
    }
  })
}

test('У трёх зимних вокзалов все углы цоколя опираются на настил',()=>{
  for(const [index,s] of [winterStation,stations[0],stations[4]].entries()){
    const rail=new Railway(s,junctions(s)),deck=platform(rail,1)
    const {hall,apron}=stationSite(rail,deck,true)
    assert.equal(hall.name,'winter-objects')
    assert.equal(hall.index,index)
    const f=footprint(hall)
    assert(apron.start>=deck.start&&apron.end<=deck.end&&apron.outer===deck.inner)
    assert(f.a0>=apron.start+15&&f.a1<=apron.end-15)
    assert(f.b0>=apron.inner+15&&f.b1<=deck.outer-15)
  }
})

test('В летнем и зимнем лесу глубина определяется корнем дерева при любой высоте кроны',()=>{
  const trees=[0,1,2,3].map(index=>({name:'town',index,anchor:.95}))
  for(const index of [3,4,6])trees.push(winterProp({name:'winter-objects',index}))
  for(const tree of trees){
    const at=(size,y)=>footprint({...tree,x:70,y,size})
    const small=at(60,230),large=at(150,230)
    assert(small.tree&&large.tree)
    assert(large.top<small.top)
    near(large.depth,230)
    near(small.depth,large.depth)
    assert(compareGround(large,at(60,240))<0)
    assert(compareGround(small,at(150,220))>0)
  }
})
