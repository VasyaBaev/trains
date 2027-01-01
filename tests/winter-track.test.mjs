import test from 'node:test'
import assert from 'node:assert/strict'
import {stations} from '../game/campaign.mjs'
import {winterStation} from '../game/winter-campaign.mjs'
import {Railway,unproject} from '../game/railway.mjs'
import {junctions} from '../game/simulation.mjs'
import {turnouts,sleepers} from '../game/turnouts.mjs'
import {drawTracks,switchFoot} from '../game/track.mjs'

// Разделяющая ось двух прямоугольников на плоскости макета.
function box([a,b],halfWidth,halfDepth,x=1,y=0){
  return {a,b,axes:[[x,y],[-y,x]],
    radius:(u,v)=>halfWidth*Math.abs(u*x+v*y)+halfDepth*Math.abs(v*x-u*y)}
}
function separate(p,q,gap=0){
  return [...p.axes,...q.axes].some(([u,v])=>
    Math.abs(u*(p.a-q.a)+v*(p.b-q.b))>=p.radius(u,v)+q.radius(u,v)+gap)
}

test('У стрелок все шпалы раздельны и нигде не заходят на тумбу рычага',()=>{
  for(const s of [...stations,winterStation]){
    const rail=new Railway(s,junctions(s))
    const joints=Object.values(turnouts(rail))
    const supports=joints.map(j=>box(unproject(...switchFoot(rail,j.key)),11,10))
    const ties=sleepers(rail.tracks(-100,rail.length+100),joints)
    const planks=ties.map(({frame:f,from,to})=>
      box(unproject(...f.point((from+to)/2)),4.7,(to-from)/2,f.dx,f.dy))
    for(const [i,p] of planks.entries()){
      for(const q of supports)assert.ok(separate(p,q),s.name+' · рычаг у '+p.a)
      for(let k=i+1;k<planks.length;k++){
        const q=planks[k]
        if(Math.abs(q.a-p.a)>110||Math.abs(q.b-p.b)>110)continue
        assert.ok(separate(p,q,1),s.name+' · шпалы у '+p.a+' и '+q.a)
      }
    }
  }
})

// Камни объединены в статичные группы по цвету. Собираем их отдельно
// от непрерывных полос основания и проверяем общий участок двух видов.
function draw(rail,left,right,snow){
  const colors=new Set(),patches=[]
  let path
  const c={
    beginPath(){path=null},
    moveTo(x,y){path=[[x,y]]},
    lineTo(x,y){path?.push([x,y])},
    closePath(){if(path)patches.push([this.fillStyle,path])},
    fill(){colors.add(this.fillStyle)},
    fillRect(){},stroke(){}
  }
  drawTracks(c,rail,left,right,snow)
  return {colors,patches}
}

test('На снежных станциях и мосту под шпалами остаётся серый щебень при сдвиге камеры',()=>{
  for(const s of [stations[0],stations[4],winterStation]){
    const rail=new Railway(s,junctions(s)),l=rail.length
    const dry=draw(rail,0,l,false)
    const winter=draw(rail,0,l,true)
    assert.ok(dry.colors.has('#ecd098'))
    assert.equal(winter.colors.has('#ecd098'),false)
    assert.ok(winter.colors.has('#808894')&&winter.colors.has('#f6fcff'))
    const part=view=>view.patches.filter(([,points])=>{
      const [a]=unproject(...points[0])
      return a>.29*l&&a<l
    })
    const patches=part(winter)
    assert.deepEqual(patches,part(draw(rail,.5*l,l+500,true)))
    const covered=(start,end)=>patches.some(([,points])=>{
      const [a]=unproject(...points[0])
      return a>=start&&a<=end
    })
    for(const j of Object.values(turnouts(rail)))assert.ok(covered(j.a-10,j.a+10))
    if(s.winter)assert.ok(covered(.8*l,.9*l))
  }
})
