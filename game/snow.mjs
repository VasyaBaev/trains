import {heading} from './walkers.mjs'
import {project,unproject,clamp,crossX} from './railway.mjs'
import {snowBase,drift} from './drifts.mjs'

const q=new URLSearchParams(globalThis.location?.search)
const month=new Date().getMonth()
export const snowSeason=q.get('season')==='winter'||q.get('season')!=='summer'&&[11,0,1].includes(month)
export const snowy=s=>s.winter||snowSeason&&(s.id===0||s.id===4)
const sheet='winter-objects'

export function winterProp(o){
  const {name,index}=o
  if(name==='town'){
    if(index<=3){
      o.name=index===3?'winter-trim':sheet
      o.index=[4,3,3,2][index]
      o.anchor=index===3?.91:.896
      if(index===3)o.size*=.83
    }else if(index===4){
      o.name='winter-trim';o.index=3;o.anchor=.96
    }else if(index===5){
      o.name=sheet;o.index=5;o.anchor=.88
    }
  }else if(name==='regions'&&[1,3,4,5,6,7,8].includes(index)){
    o.name=index===4?'winter-trim':sheet
    o.index=index===4?1:5
    o.anchor=index===4?.80:.88
  }
  if(o.name===sheet&&o.index>=3&&o.index<=6){
    o.name='winter-forest'
    o.index=[0,1,3,2][o.index-3]
    o.anchor=[.882,.912,.96,611/640][o.index]
  }
  return o
}

const rand=(i,j)=>Math.abs(Math.sin(i*26.35+j*37.41)*28543.5)%1
// Coordinates in the track plane. The first and last piers are set into the banks.
export const crossing={start:887,step:96,spans:3,outer:124,inner:44,drop:104}
const {start:archStart,step:archStep,spans:arches,outer,inner,drop}=crossing
const length=arches*archStep
const plane=c=>c.transform(1,-.5,crossX,1-crossX/2,0,0)
function polygon(c,color,...points){
  c.fillStyle=color
  c.beginPath()
  for(const p of points)c.lineTo(...p)
  c.closePath();c.fill()
}

// The pond is defined at the feet of the piers, not on the upper rail plane.
// Use the same inverse transform to keep all trees off the ice and its shore.
const mid=archStart+length/2
export function byLake(x,y,r=0){
  const [a,b]=unproject(x,y-drop)
  return Math.hypot((a-mid)/(172+r),(b-outer-33)/(123+r))<=1
}

function lake(c,art){
  c.save()
  const [x,y]=project(mid,outer+33)
  c.translate(x,y+drop)
  plane(c)
  for(const [pad,tone] of [[12,'#f8faff'],[7,'#dce4f0'],[4,'#adc7db'],[2,'#e2f5ff'],[0,null]]){
    c.beginPath()
    for(let n=0;n<120;n++){
      const t=n*Math.PI/60
      const d=pad+7*Math.sin(4*t)+5*Math.cos(7*t)
      c.lineTo((150+d)*Math.cos(t),(106+d)*Math.sin(t))
    }
    c.closePath()
    if(tone){c.fillStyle=tone;c.fill()}
  }
  c.clip()
  c.save()
  c.transform(1-crossX/2,.5,-crossX,1,0,0)
  c.drawImage(art['winter-ice'],-235,-200,470,470)
  c.restore()
  // A soft shadow from the bridge and two contact shadows. No river current.
  const shade=c.createLinearGradient(0,-104,0,15)
  shade.addColorStop(0,'#48629699');shade.addColorStop(1,'#5778aa00')
  c.fillStyle=shade;c.fillRect(-200,-150,400,300)
  for(let i=1;i<arches;i++){
    const u=i*archStep-length/2
    c.fillStyle='#5f7ca35e'
    c.beginPath();c.ellipse(u,-47,24,29,0,0,Math.PI*2);c.fill()
    c.fillStyle='#ecf9ff'
    c.beginPath();c.ellipse(u,-42,20,15,0,0,Math.PI*2);c.fill()
  }
  c.restore()
}

function vault(c,u,color){
  c.beginPath()
  c.moveTo(u,0);c.lineTo(u+archStep,0);c.lineTo(u+archStep,drop)
  c.lineTo(u+archStep-10,drop);c.arc(u+archStep/2,64,archStep/2-10,0,Math.PI,true)
  c.lineTo(u+10,drop);c.lineTo(u,drop);c.closePath()
  c.fillStyle=color;c.fill()
}

function stoneFace(c,u,i){
  c.save()
  vault(c,u,'#9b8686')
  c.clip()
  for(let row=0;row<10;row++){
    for(let n=-1;n<5;n++){
      const left=u+24*n+(row%2)*12
      c.fillStyle=rand(i+n,row)>.51?'#bea69b':'#ae9a99'
      c.fillRect(left,row*11,23,10)
      c.fillStyle='#e6cbb1';c.fillRect(left,row*11,23,1.2)
    }
  }
  c.restore()
  const mid=u+archStep/2,r=archStep/2-10
  for(let j=0;j<13;j++){
    const t=Math.PI*(1+j/13),to=t+Math.PI/13
    const key=j===6
    c.beginPath();c.arc(mid,64,r+(key?13:9),t,to)
    c.arc(mid,64,r-(key?3:0),to,t,true);c.closePath()
    c.fillStyle=key?'#ffe5b4':j%2?'#d1bca9':'#eed7bb';c.fill()
    c.strokeStyle='#725d61';c.lineWidth=1;c.stroke()
  }
}

// The sloping retaining wall carries the embankment all the way to the water.
// The outside contour follows the bank rather than ending as a vertical cut.
function abutment(c,u,side){
  c.save()
  c.translate(u,0)
  c.scale(side,1)
  c.beginPath()
  c.moveTo(0,0);c.lineTo(74,0)
  c.bezierCurveTo(62,13,36,49,26,drop-5)
  c.lineTo(0,drop-5);c.closePath()
  c.save();c.clip()
  for(let j=0;j<10;j++){
    for(let i=-1;i<5;i++){
      const x=i*18+(j%2)*9,y=j*10
      c.fillStyle='#786b73';c.fillRect(x,y,19,11)
      c.fillStyle=rand(i,j)>.6?'#aea197':'#bdaea4';c.fillRect(x+.6,y+1,17,9)
      c.fillStyle='#deccc0';c.fillRect(x+.6,y+.8,17,1)
    }
  }
  c.restore()
  c.strokeStyle='#8d98a9';c.lineWidth=7;c.stroke()
  c.fillStyle='#746577';c.fillRect(0,1,72,7)
  c.fillStyle='#f8fafc';c.fillRect(0,-1,75,5)
  c.restore()
}

function viaduct(c,art){
  lake(c,art)
  c.save()
  c.translate(...project(archStart,outer))
  c.transform(1,-.5,0,1,0,0)
  // The inside of each arch follows the transverse axis all the way to the far wall.
  // Clip to the space below the parapet so that no masonry pier pokes through the track.
  c.save()
  c.beginPath();c.rect(0,0,length,drop+10);c.clip()
  for(let d=outer-inner;d>0;d--){
    c.save();c.translate(-d*crossX,-d)
    for(let i=0;i<arches;i++)vault(c,i*archStep,d>29?'#263959':d>13?'#3d4a65':'#585972')
    c.restore()
  }
  c.restore()
  for(let i=0;i<arches;i++)stoneFace(c,i*archStep,i)
  abutment(c,0,-1);abutment(c,length,1)
  for(let i=0;i<=arches;i++){
    const u=i*archStep
    for(const [height,w,d,col] of [[drop,16,15,'#594f60'],[drop-13,16,4,'#ddeeff'],[drop-16,11,26,'#af9590'],[63,13,5,'#685d6a'],[60,13,3,'#ffe6c7']]){
      c.fillStyle=col;c.fillRect(u-w,height-d,w*2,d)
      polygon(c,'#43445a',[u-w,height],[u-w-8*crossX,height-8],[u-w-8*crossX,height-d-8],[u-w,height-d])
    }
    c.fillStyle='#d7bba3';c.fillRect(u-10,63,3,25)
  }
  // A continuous snow shelf wraps both wing walls. A clean capping course
  // meets the track on top. No boulders or foliage are used to hide the join.
  for(const [u,side] of [[0,-1],[length,1]]){
    c.save();c.translate(u,0);c.scale(side,1)
    // Only the water-facing lip has an outline. Fade it into the same white
    // ground as the shore rather than outlining an isolated floating slab.
    const edge=()=>{
      c.beginPath()
      c.moveTo(76,3)
      c.bezierCurveTo(50,26,47,53,28,drop-25)
      c.bezierCurveTo(16,drop-5,-7,drop-15,-13,drop-1)
      c.bezierCurveTo(-9,drop+14,15,drop+10,24,drop+14)
      c.bezierCurveTo(49,drop+26,62,drop-4,98,drop+4)
      c.lineTo(102,6);c.closePath()
    }
    for(const [y,tone] of [[4,'#96b8cc'],[2,'#d1e7f6'],[0,'#fcfcff']]){
      c.save();c.translate(0,y)
      const ice=c.createLinearGradient(2,68,99,86)
      ice.addColorStop(0,y?tone:'#dadaef')
      ice.addColorStop(.47,tone);ice.addColorStop(1,'#fdfcff00')
      c.fillStyle=ice;edge();c.fill();c.restore()
    }
    c.restore()
  }
  for(const [top,height,color] of [[0,12,'#574c58'],[0,9,'#806b64'],[0,6,'#e0b88e'],[-1,4,'#fffaff']]){
    c.fillStyle=color;c.fillRect(-10,top,length+20,height)
  }
  c.restore()
  c.save();plane(c)
  c.fillStyle='#edf8ff';c.fillRect(archStart-10,inner,length+20,outer-inner)
  c.fillStyle='#94a9c7';c.fillRect(archStart-10,inner+7,length+20,outer-inner-14)
  c.restore()
}

export function passScenery(c,art,s,x0,w,y0,h){
  snowBase(c,art,x0,w,y0,h)
  viaduct(c,art)
  const objects=[]
  for(let row=-8;row<=8;row++){
    const step=123
    for(let i=Math.floor((x0-260)/step);i*step<x0+w+260;i++){
      const x=i*step+rand(i,row)*69
      const b=row*154+rand(row,i)*61
      const a=x-crossX*b
      if(a>475&&a<1340&&b>148&&b<458||b> -175&&b<345||b<0&&b> -456&&x<470&&x>-510)continue
      if(rand(i,row+81)<.15)continue
      const hut=b<0&&rand(row,i+3)>.82
      const index=hut?5:rand(i-1,row)>.54?4:3
      const size=(hut?153:104)+rand(i,row+20)*75
      objects.push({name:sheet,index,size,x,y:b-x/2,anchor:hut?.88:.896})
    }
  }
  // A clearing keeps the switch fan and both abutments free of trees.
  for(const [a,b,size,index] of [[511,-111,69,1],[270,300,83,1],[327,306,56,2],[840,-17,64,1],[803,-154,87,1],[822,-199,69,2]]){
    const [x,y]=project(a,b)
    objects.push({x,y,size,index,name:'winter-trim',anchor:index===1?.8:.91})
  }
  for(const [a,b,size] of [[36,-360,113],[9,-373,80],[508,-291,128],[557,-316,95],[616,-165,134],[722,-209,103],[790,-80,112],[843,-50,70],
    [252,320,122],[196,316,82],[547,306,119],[575,327,91],[1020,399,114],[1096,286,114],[1077,241,102],[924,-113,152],[1035,-89,99]]){
    const [x,y]=project(a,b)
    objects.push({x,y,size,name:sheet,index:a%2===0?4:3,anchor:.896})
  }
  for(const [i,a,b,size] of [
    [1,338,-105,58],[4,635,-125,71],[7,684,-92,43],[6,780,-28,52],[5,944,-52,83],
    [0,204,285,46],[3,380,278,61],[6,537,279,37],[2,615,315,68],[4,689,384,53],
    [7,810,387,61],[0,952,369,49],[3,1092,223,37]
  ])if(!byLake(...project(a,b),size*.44))drift(c,art,i,a,b,size)
  const onLand=objects.filter(o=>!byLake(o.x,o.y,o.size*.44))
  return {objects:onLand,put:(index,x,b,size,name)=>onLand.push({index,x,y:b-x/2,size,name:name??'town'}),pedestrians:[],furniture:[],lanes:[],road:0,waterline:0}
}

function light(c,x,y,r,power=1){
  c.save()
  c.globalAlpha*=power
  const glow=c.createRadialGradient(x,y,0,x,y,r)
  glow.addColorStop(0,'#fff4ac');glow.addColorStop(.15,'#ffc249cc')
  glow.addColorStop(.42,'#ff95194a');glow.addColorStop(1,'#ed7d1400')
  c.fillStyle=glow;c.fillRect(x-r,y-r,r*2,r*2)
  c.restore()
}

function lamp(c,x,y,intensity){
  c.fillStyle='#24365a';c.fillRect(x-7,y-10,14,20)
  c.fillRect(x-9,y-12,18,4)
  c.fillStyle='#597192';c.fillRect(x-5,y-15,10,3)
  c.fillStyle='#f5faff';c.beginPath();c.ellipse(x-1,y-14,8,2.6,-.32,0,Math.PI*2);c.fill()
  c.fillStyle=intensity?'#ffcb46':'#88a2b9';c.fillRect(x-5,y-7,10,13)
  if(intensity){
    c.fillStyle='#fff9d9';c.fillRect(x-3,y-6,6,10)
    light(c,x,y,42,intensity)
  }
}

export function lanterns(c,field){
  const {level,trains}=field.shift
  const awake=trains.filter(t=>t.phase==='done').length
  for(let i=0;i<=arches;i++){
    const [x,y]=project(archStart+archStep*i,outer)
    const lit=level.id===2||i<awake+(level.id===1?2:1)
    lamp(c,x,y+27,lit?.9:0)
  }
}

export function sparkle(c,o,shift,reduced){
  const {x,y,size,index}=o,t=reduced?0:shift.time
  if(o.name==='winter-trim'){
    if(index===0){
      light(c,x,y-.706*size,.35*size,.59+.085*Math.sin(t*2.7+x))
      c.fillStyle='#f6faff'
      c.beginPath();c.ellipse(x-size*.012,y-size*.821,size*.081,size*.026,-.32,0,Math.PI*2);c.fill()
    }
    return
  }
  if(o.name==='winter-forest'&&index===2){
    const k=shift.level.station.winter&&shift.level.id===2&&shift.time>shift.level.duration-4
    for(let i=0;i<13;i++){
      const ratio=i/16
      const dx=Math.sin(2.34*i)*ratio*.36
      light(c,x+dx*size,y+size*(ratio-.90),k?18:11,.66+.3*Math.cos(i*9+t*2.4))
    }
  }
  if(o.name===sheet&&index===0){
    light(c,x+.079*size,y-.684*size,size*.104,.56)
    const arrived=shift.level.id>0||shift.trains.some(t=>t.phase==='done')
    if(arrived)for(let i=0;i<5;i++)light(c,x+size*(i*.126-.195),y-size*(.15+i*.062),size*.1,.56)
  }
}

// Same eight columns as the walking figures. Six rows for wing beats,
// followed by two resting poses in the last row.
const beat=[0,1,2,3,4,5,4,3,2,1]

// Cubics are relative to the parcel stack. The route stays in world coordinates
// when the player pans. Its tangent, not the motion of the camera, selects a pose.
const path=[
  [4.7,0,0,-9,-166,280,-192,581,-234],
  [3,581,-234,775,-261,900,-315,1020,-261],
  [2.8,1020,-261,1180,-189,1050,-26,959,-75],
  [3.6,959,-75,764,-180,537,-72,345,-162],
  [2.9,345,-162,217,-222,15,-156,0,0]
]
export function flight(time,reduced=false){
  const phase=reduced?0:time%22
  let t=phase
  if(t<3||t>=20)return {x:0,y:0,col:t>1&&t<2.6?1:0,row:6}
  t-=3
  for(const [seconds,x0,y0,x1,y1,x2,y2,x3,y3] of path){
    if(t>=seconds){t-=seconds;continue}
    const k=t/seconds,m=1-k
    const val=(a,b,c,d)=>a*m*m*m+3*b*k*m*m+3*c*k*k*m+d*k*k*k
    const speed=(a,b,c,d)=>(b-a)*m*m+2*(c-b)*k*m+(d-c)*k*k
    const col=heading(...unproject(speed(x0,x1,x2,x3),speed(y0,y1,y2,y3)))
    // Fold the wings while stepping off the lid and before touching down.
    // The last beat mirrors the first, independent of the frame rate.
    const row=beat[(5+Math.round((phase-3)*240/17))%beat.length]
    return {x:val(x0,x1,x2,x3),y:val(y0,y1,y2,y3),col,row}
  }
}

// The top crate in town[6] has a lid at (83,29) in a 180 px square.
// Align the talons instead of the sprite centre. The head turns in the
// resting frames, but the two feet always stay on the very same lid.
export function crateLid({x,y,size,anchor=.83}){
  return [x+size*(83/180-.5),y+size*(29/180-anchor)]
}

export function drawOwl(c,art,field,pose=flight(field.shift.time,field.reduced)){
  const {x,y,row,col}=pose
  const [px,py]=field.perch
  const atlas=art['winter-owl'],cell=atlas.width/8
  if(row===6){
    const size=34
    c.fillStyle='#48261182'
    c.beginPath();c.ellipse(px,py,6.6,2.3,-.25,0,Math.PI*2);c.fill()
    c.drawImage(atlas,col*cell,row*cell,cell,cell,px-[77,82][col]*size/160,py-133*size/160,size,size)
  }else{
    // Keep the folded tail (row 5, column 4) just clear of the lid.
    const span=70
    c.drawImage(atlas,col*cell,row*cell,cell,cell,px+x-span/2,py+y-54,span,span)
  }
}

export function weather(c,field){
  const {w,h,shift,reduced,r}=field
  const pass=field.s.winter,t=reduced?0:shift.time
  c.save()
  c.setTransform(r,0,0,r,0,0)
  if(!reduced){
    const flakes=Math.min(175,w*h/(pass?5900:10500))
    c.fillStyle='#fff'
    for(let i=0;i<flakes;i++){
      const depth=(i%9)/9
      const x=((i*213.7+Math.sin(t*.62+i)*12+t*(6+depth*9))%(w+40))-20
      const y=(i*387.83+t*(20+depth*21))%h
      c.globalAlpha=.44+.45*depth
      c.beginPath();c.arc(x,y,.65+1.42*depth,0,Math.PI*2);c.fill()
    }
  }
  c.restore()
}
