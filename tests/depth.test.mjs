import test from 'node:test'
import assert from 'node:assert/strict'
import {stations} from '../game/campaign.mjs'
import {junctions} from '../game/simulation.mjs'
import {Railway,project,unproject,crossSlope} from '../game/railway.mjs'
import {Field} from '../game/field.mjs'
import {surroundings} from '../game/neighborhood.mjs'
import {arrange,compareGround,footprint,intersects,support,frameOrder,wireLayers} from '../game/depth.mjs'
import {telegraph,drawWire} from '../game/scenery.mjs'

const sheets=[['town',16],['regions',9],['stations',10],['depot',3]]

function* permutations(items){
  if(!items.length)yield []
  for(const item of items){
    for(const rest of permutations(items.filter(o=>o!==item)))yield [item,...rest]
  }
}

test('У правого угла дома ель видна перед стеной, хотя корень выше середины цоколя на экране',()=>{
  // В правой части крыльца корень ели лежит перед стеной, хотя
  // середина всего здания на экране ниже корня.
  const house={name:'regions',index:3,x:0,y:0,size:200,key:'дом'}
  const spruce={name:'town',index:1,x:85,y:-51,size:100,key:'перед'}
  const back={...spruce,y:-120,key:'за'}
  const inside={...spruce,x:-16,y:-24,key:'внутри'}
  const p=footprint(house),q=footprint(spruce)
  assert.ok(q.depth<p.depth)
  assert.equal(intersects(p,q),false)
  assert.equal(intersects(p,footprint(inside)),true)
  assert.ok(compareGround(p,q)<0)
  assert.ok(compareGround(q,p)>0)
  for(const input of permutations([house,spruce,back,inside])){
    const output=arrange(input)
    assert.deepEqual(output.map(o=>o.key),['за','дом','перед'])
    assert.ok(output[0].depth<output[1].depth && output[1].depth<output[2].depth)
  }
})

test('Соседние основания могут касаться краями и углами без общей площади',()=>{
  const p={a0:1,a1:10,b0:-3,b1:8}
  for(const [a0,b0,overlap] of [[10,0,false],[6,8,false],[10,8,false],[-2,0,false],
    [5,-6,false],[9.999,7.999,true],[2,1,true],[-1,-5,true]]){
    const q={a0,a1:a0+3,b0,b1:b0+3}
    assert.equal(intersects(p,q),overlap)
    assert.equal(intersects(q,p),overlap)
  }
})

test('За левым углом дома видна крона, на ближней стороне ель закрывает стену',()=>{
  const house={name:'regions',index:3,x:0,y:0,size:200}
  const spruce={name:'town',index:1,x:-86,y:-17,size:80}
  const rear={...spruce,y:-63}
  assert.ok(compareGround(footprint(rear),footprint(house))<0)
  assert.ok(compareGround(footprint(house),footprint(spruce))<0)
  for(const input of permutations([spruce,rear,house])){
    assert.deepEqual(arrange(input).map(o=>o.y),[rear.y,house.y,spruce.y])
  }
})

test('У двух елей с общей опорой результат не зависит от порядка посадки',()=>{
  const large={name:'town',index:1,x:0,y:0,size:100}
  const small={...large,y:6,size:50}
  assert.equal(footprint(large).depth,footprint(small).depth)
  const result=arrange([large,small])
  assert.equal(result.length,2)
  assert.deepEqual(arrange([small,large]),result)
})

test('Дерево за краем стены не меняет порядок перекрытия дома и ближней ели',()=>{
  const house={name:'regions',index:3,x:0,y:0,size:200,key:'дом'}
  const spruce={name:'town',index:1,x:63,y:-39,size:100,key:'ель'}
  const tree={name:'town',index:0,x:115,y:-38,size:100,key:'дерево'}
  // Крона перекрывает край рисунка, корень правее фасада. Если добавить
  // сравнение центров дерева и дома к двум перекрытиям, получится цикл.
  const crown=footprint(tree),wall=footprint(house)
  assert.ok(crown.min<wall.max)
  assert.ok(crown.front-crown.left>wall.front+wall.right)
  for(const input of permutations([house,spruce,tree])){
    const order=arrange(input).map(o=>o.key)
    assert.deepEqual(order,['дом','ель','дерево'])
  }
})

test('Все ячейки листов дают конечные основания, посадки внутри фундамента отбрасываются',()=>{
  for(const [name,count] of sheets){
    for(let index=0;index<count;index++){
      const object={name,index,x:42,y:-18,size:160}
      const f=footprint(object)
      const label=name+'['+index+']'
      assert.equal(f.tree,name==='town'&&index<4,label)
      assert.ok(f.a1>f.a0 && f.b1>f.b0 && Number.isFinite(f.depth),label)
      const [x,y]=project(f.a0,f.b1)
      assert.ok(Math.hypot(x-f.front,y-f.base)<1e-7,label)
      const shifted=footprint({...object,y:object.y+16,anchor:.93})
      assert.ok(Math.abs(f.depth-shifted.depth)<1e-7,label)
      if(f.tree)continue
      const [u,v]=project((f.a0+f.a1)/2,(f.b0+f.b1)/2)
      for(let tree=0;tree<4;tree++){
        const root={name:'town',index:tree,x:u,y:v-6,size:50}
        const outside={...root,x:u+250}
        assert.equal(intersects(f,footprint(root)),true,label)
        assert.equal(compareGround(f,footprint(outside)),0,label)
        for(const pair of [[root,object],[object,root]]){
          const result=arrange([...pair,outside])
          assert.equal(result.length,2,label)
          assert.ok(result.some(o=>o.name===name&&o.index===index),label)
          assert.equal(result.find(o=>o.foot.tree)?.x,outside.x,label)
        }
      }
    }
  }
})

// Совмещаем центры оснований, затем раздвигаем их на сумму полуширин
// и заданный зазор по одной оси. Вторая пара сторон остаётся напротив.
function offset(lo,hi,start,end,direction,gap){
  return (lo+hi-start-end)/2+direction*((hi-lo+end-start)/2+gap)
}

test('38 × 38 пар со всех четырёх сторон при заходе, касании и разрыве',()=>{
  const tiles=sheets.flatMap(([name,count])=>Array.from({length:count},(_,index)=>({name,index})))
  assert.equal(tiles.length,38)
  for(const p of tiles)for(const q of tiles){
    const fixed={...p,key:1,size:160,x:0,y:0}
    const moving={...q,key:2,size:96,x:0,y:0}
    const f=footprint(fixed),origin=footprint(moving)
    for(const [da,db] of [[1,0],[-1,0],[0,1],[0,-1]]){
      for(const gap of [-1,0,3]){
        const [x,y]=project(
          offset(f.a0,f.a1,origin.a0,origin.a1,da,gap),
          offset(f.b0,f.b1,origin.b0,origin.b1,db,gap))
        const moved={...moving,x,y},g=footprint(moved)
        const where=p.name+'['+p.index+'] / '+q.name+'['+q.index+'] по ('+da+','+db+'), зазор '+gap
        assert.equal(intersects(f,g),gap<0,where)
        assert.equal(intersects(g,f),gap<0,where)
        const output=arrange([fixed,moved])
        assert.deepEqual(output,arrange([moved,fixed]),where)
        const keys=output.map(o=>o.key)
        if(gap<0){
          // При пересечении оснований исключить только посадку в стене.
          if(f.tree!==g.tree)assert.deepEqual(keys,f.tree?[2]:[1],where)
          else assert.deepEqual(keys.toSorted(),[1,2],where)
        }else{
          // С ростом a объект удаляется от камеры, с ростом b приближается.
          assert.deepEqual(keys,da>0||db<0?[2,1]:[1,2],where)
          assert.ok(output[0].depth<output[1].depth,where)
        }
      }
    }
  }
})

// Вызываем тот же landscape, что при сдвиге камеры, с настоящими точками
// вокзала, вторых зданий и деревьев. Измерение текста нужно для табличек.
function landscape(rail,center,cross,w){
  const noop=()=>{}
  const context=new Proxy({measureText:text=>({width:text.length*8})},
    {get:(obj,key)=>obj[key]??noop})
  const field=Object.assign(Object.create(Field.prototype),{
    rail,center,cross,w,h:768,z:1,r:1,min:100,max:rail.length,l:rail.length,s:rail.s,j:rail.j,
    district:surroundings(rail.s.id),back:{getContext:()=>context},throws:{},
    shift:{points:{А:0,Б:0,В:0,Г:0,Д:0}}
  })
  field.landscape()
  return field.props
}

test('Во всех районах порядок перекрытий сохраняется у перронов, в середине и на въезде',()=>{
  assert.equal(stations.length,10)
  for(const s of stations){
    const rail=new Railway(s,junctions(s))
    let previous
    for(const [center,cross,w] of [[370,-65,1024],[rail.length/2,0,768],[rail.length-230,80,1024]]){
      const items=landscape(rail,center,cross,w)
      const where=s.name+' x='+center
      assert.ok(items.length>0,where)
      if(center===370)assert.ok(items.some(o=>o.name==='stations'&&o.index===s.id),where)
      assert.deepEqual(arrange(items.toReversed()),items,where)
      // Отбор за краем кадра не должен менять порядок оставшихся объектов.
      const keys=items.map(o=>[o.name,o.index,o.x,o.y,o.size].join('/'))
      if(previous){
        const common=keys.filter(k=>previous.includes(k))
        assert.ok(common.length>1,where)
        assert.deepEqual(common,previous.filter(k=>keys.includes(k)),where)
      }
      previous=keys
      let pairs=0
      for(const [i,p] of items.entries()){
        if(i)assert.ok(items[i-1].depth<p.depth,where)
        for(const q of items.slice(i+1)){
          const a=p.foot,b=q.foot
          if(a.tree!==b.tree)assert.equal(intersects(a,b),false,where)
          const d=compareGround(a,b)
          if(d===0)continue
          pairs++
          assert.ok(d<0 && compareGround(b,a)>0,
            where+' '+p.name+'['+p.index+'] перед '+q.name+'['+q.index+']')
        }
      }
      assert.ok(pairs>0,where)
    }
  }
})

test('Опоры стоят вне стен и стволов, оба провода доходят до изоляторов при прокрутке',()=>{
  for(const s of stations){
    const rail=new Railway(s,junctions(s))
    const end=rail.length+800
    const objects=landscape(rail,end/2,0,end)
    const {posts,wires}=telegraph(s.id,0,end)
    assert.equal(posts.length>0,surroundings(s.id).poles)
    assert.equal(wires.length,posts.length*2)
    for(const [i,{x,y}] of posts.entries()){
      const [a,b]=unproject(x,y)
      const root={a0:a-4,a1:a+4,b0:b-4,b1:b+4}
      assert.ok(!objects.some(o=>intersects(root,o.foot)),s.name+' '+x)
      if(!i)continue
      for(const [j,u] of [-16,16].entries()){
        const w=wires[(i-1)*2+j]
        const local=telegraph(s.id,x-90,x+50)
        assert.ok(local.wires.some(q=>q.x0===w.x0&&q.x1===w.x1&&q.b===w.b))
        let start,finish
        const c={beginPath(){},moveTo(...p){start=p},quadraticCurveTo(u,v,...p){finish=p},stroke(){}}
        drawWire(c,w,w.x0,w.x1)
        for(const [p,post] of [[start,posts[i-1]],[finish,posts[i]]]){
          assert.equal(p[0],post.x+u)
          assert.ok(Math.abs(p[1]-post.y+73-u*crossSlope)<1e-8)
        }
      }
    }
  }
})

test('Разные участки пролёта идут перед дальней елью, за ближней и над пешеходом',()=>{
  const wire={x0:0,x1:300,b:0,height:73,sag:13}
  const tree=(x,b)=>footprint({name:'town',index:1,x,y:b-x/2-15,size:125})
  // Ближнее дерево справа находится выше на экране, но ближе провода.
  const items=[{foot:tree(220,18)},{foot:support([145,-65],3,3,33)},{foot:tree(60,-40)}]
  const layers=wireLayers(items,[wire])
  assert.deepEqual([...layers.keys()],[0,3])
  assert.deepEqual(layers.get(0),[{wire,start:157.5,end:282.5}])
  const parts=[...layers.values()].flat().sort((a,b)=>a.start-b.start)
  assert.equal(parts[0].start,wire.x0)
  assert.equal(parts.at(-1).end,wire.x1)
  for(let i=1;i<parts.length;i++)assert.equal(parts[i-1].end,parts[i].start)
})

test('На пути мимо стены порядок фигуры, вагона, катера и повозки зависит от стороны фасада',()=>{
  const wall=arrange([{name:'regions',index:3,x:0,y:0,size:200}])[0]
  const fixed={...wall,fixed:wall}
  const {a0,a1,b0,b1}=wall.foot
  for(const [length,width] of [[4,4],[28,15],[37,11],[43,15]]){
    for(let a=a0;a<=a1;a+=2){
      for(const near of [true,false]){
        const center=project(a,near?b1+width+1:b0-width-1)
        const foot=support(center,length,width,90)
        const actor={foot,depth:foot.depth}
        const expected=near?[fixed,actor]:[actor,fixed]
        assert.deepEqual(frameOrder([actor,fixed]),expected)
        assert.deepEqual(frameOrder([fixed,actor]),expected)
      }
    }
  }
})

test('Опора поворачивающего вагона совпадает с проекцией четырёх углов на любой фазе',()=>{
  for(let degree=-55;degree<=55;degree++){
    const theta=degree*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta)
    const f=support([100,47],32,15,80,theta)
    const vertices=[]
    for(const a of [-32,32])for(const b of [-15,15]){
      const [x,y]=project(a*c-b*s,a*s+b*c)
      vertices.push([100+x,47+y])
    }
    const xs=vertices.map(([x])=>x)
    assert.ok(Math.abs(f.front-f.left-Math.min(...xs))<1e-7)
    assert.ok(Math.abs(f.front+f.right-Math.max(...xs))<1e-7)
    assert.ok(vertices.some(([x,y])=>Math.hypot(f.front-x,f.base-y)<1e-7))
    for(const [x,y] of vertices){
      const edge=f.base+(x-f.front)*(x<f.front?f.leftSlope:f.rightSlope)
      assert.ok(edge>=y-1e-7)
    }
  }
})
