// Опора задана на воде, а шарниры — в локальных координатах судна.
// Положения восстанавливаются из часов смены, в том числе после паузы.
const cycle={skiff:{period:1.58,push:.85,plant:[-1,20]},raft:{period:2.24,push:1.17,plant:[-17,29]}}
const at=(a,b,f)=>[a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])]
function rotate([x,y],angle){
  const c=Math.cos(angle),s=Math.sin(angle)
  return [c*x-s*y,s*x+c*y]
}

export function stroke(boat){
  const {kind,t,u,speed,hull,angle,x,y,pose,bob}=boat
  const {period,push,plant}=cycle[kind]
  const raft=kind==='raft'
  const elapsed=t%period
  const recovery=Math.max(0,(elapsed-push)/(period-push))
  const lift=Math.sin(recovery*Math.PI)
  const blend=recovery**2*(3-2*recovery)
  const start=pose(u-speed*elapsed)
  const tilt=Math.atan(hull.slope)
  const [a,b]=rotate(plant,start.angle+tilt)
  const anchor=[start.x+a,start.y+b]
  // Пока шест нагружен, его нижний конец неподвижен относительно дна.
  // На переносе возвращаем его вперёд по дуге над ближним бортом.
  const locked=rotate([anchor[0]-x,anchor[1]-y],-angle-tilt)
  const point=at(locked,plant,blend)
  const [dx,dy]=rotate([0,bob(t)],-angle-tilt)
  const tip=[point[0]+2*lift-dx,point[1]-(raft?7:9)*lift-dy]
  const drive=elapsed<=push?elapsed/push:1-blend
  const lean=Math.sin((drive-.5)*Math.PI)
  const hip=raft?[-9,-3]:[1,-8]
  const neck=[hip[0]+lean*(raft?3.5:2),hip[1]-(raft?11:8)+1.3*lean**2]
  const upper=[neck[0]-(raft?6.8:5.6)-lean*.9,neck[1]+(raft?-1.9:1.7)-2.6*lift]
  const lower=at(upper,tip,raft?.28:.34)
  const end=at(upper,tip,raft?-.3:-.08)
  return {raft,hip,neck,upper,lower,end,tip,anchor,elapsed,push,period,drive,lift}
}

function oval(c,[x,y],rx,ry,ink,angle=0){
  c.fillStyle=ink
  c.beginPath()
  c.ellipse(x,y,rx,ry,angle,0,Math.PI*2)
  c.fill()
}

function stick(c,a,b,w,edge,fill){
  c.lineCap='round'
  c.beginPath()
  c.moveTo(...a)
  c.lineTo(...b)
  c.strokeStyle=edge
  c.lineWidth=w
  c.stroke()
  c.strokeStyle=fill
  c.lineWidth=w*.78
  c.stroke()
  const m=at(a,b,.5)
  const d=Math.hypot(a[0]-b[0],a[1]-b[1])||1
  const dx=(a[1]-b[1])*w*.5/d,dy=(b[0]-a[0])*w*.5/d
  const light=c.createLinearGradient(m[0]-dx,m[1]-dy,m[0]+dx,m[1]+dy)
  light.addColorStop(0,'#39130b66')
  light.addColorStop(.32,'#ffffff00')
  light.addColorStop(.66,'#ffe89c66')
  light.addColorStop(1,'#4c210042')
  c.strokeStyle=light
  c.stroke()
}

function arm(c,shoulder,palm,side,shirt){
  // В проекции локоть сгибается сильнее при приближении кисти к плечу.
  const d=Math.hypot(palm[0]-shoulder[0],palm[1]-shoulder[1])
  const bend=Math.sqrt(Math.max(0,32-d*d/4))
  const elbow=at(shoulder,palm,.48)
  elbow[0]+=side*bend*.72
  elbow[1]+=bend*.77
  stick(c,shoulder,elbow,4.2,...shirt)
  stick(c,elbow,palm,3.5,...shirt)
  stick(c,at(elbow,palm,.72),at(elbow,palm,.8),3.8,shirt[0],'#f9dfa0')
}

// Головы с головными уборами взяты с прежних миниатюр ImageGen.
// При смене позы нос, глаза и поля шляпы перемещаются вместе.
function head(c,art,raft,[x,y]){
  c.save()
  c.translate(x,y)
  if(raft){
    c.scale(.35,.35)
    c.translate(-367,-332)
    c.beginPath()
    c.moveTo(341,294);c.lineTo(389,294);c.lineTo(389,319)
    c.lineTo(378,322);c.lineTo(375,329);c.lineTo(369,333)
    c.lineTo(361,332);c.lineTo(356,329);c.lineTo(352,321);c.lineTo(341,318)
    c.closePath();c.clip()
    c.drawImage(art.flotilla,0,0)
  }else{
    c.scale(.39,.39)
    c.translate(-102,-41)
    c.beginPath()
    c.moveTo(82,5);c.lineTo(126,5);c.lineTo(126,34)
    c.lineTo(113,36);c.lineTo(108,41);c.lineTo(99,43);c.lineTo(92,38)
    c.lineTo(91,30);c.lineTo(82,28)
    c.closePath();c.clip()
    c.drawImage(art.skiff,0,0)
  }
  c.restore()
}

function ripples(c,boat,p){
  const {elapsed,push,anchor,raft}=p
  const swell=Math.min(1,elapsed/.14)*Math.max(0,1-(elapsed-push)/.44)
  if(!swell)return
  const size=1+elapsed*3.8
  c.save()
  c.translate(...anchor)
  c.globalAlpha*=swell*.87
  c.strokeStyle='#d6fff1'
  c.lineWidth=.95
  c.beginPath()
  c.ellipse(0,0,size*1.5,size*.65,boat.angle,.3,5.86)
  c.stroke()
  const f=(elapsed>push?elapsed-push:elapsed)/.32
  if(f<1)for(const side of [-1,1]){
    const dy=Math.sin(f*Math.PI)*(raft?2.4:3.7)
    oval(c,[side*5*f,-dy+(side===1?.6:0)],.82,1,'#f5fff1')
  }
  c.restore()
}

export function drawCrew(c,art,boat,p,reduced){
  const {raft,hip,neck,upper,lower,end,tip,drive,elapsed,push}=p
  const [x,y]=hip
  const [sx,sy]=neck
  const shirt=raft?['#6d2514','#ce3e24']:['#123253','#3475af']
  const trousers=raft?['#12283e','#2e5683']:['#623312','#ad6321']
  oval(c,[x,y+2],8,3,'#50210b66',-.38)
  for(const side of [-1,1]){
    const h=[x+side*2,y+side]
    const foot=raft?[x+side*5-1,side===1?3:8]:[x-9+side*2,y+6+side*1.25]
    const knee=raft?at(h,foot,.46):[foot[0]+1,h[1]+1.3]
    if(raft)knee[0]-=1.4*(1-drive)
    stick(c,h,knee,5,...trousers)
    stick(c,knee,foot,4.6,...trousers)
    oval(c,[foot[0]-1,foot[1]],3.5,1.94,'#492411',-.3)
    oval(c,[foot[0]-2,foot[1]-.55],1.44,.65,'#aa6630',-.3)
  }
  arm(c,[sx-3,sy+2],upper,-1,shirt)
  stick(c,[x,y-1],[sx,sy+3],9.5,...shirt)
  if(raft){
    stick(c,[x-1,y-.6],[sx-1,sy+5],6,...trousers)
    for(const side of [-1,1])stick(c,[sx-1+side*2,sy+6],[sx+side*3,sy+2],1.2,...trousers)
  }else{
    stick(c,[sx-3.4,sy+.4],[sx-1,sy+3.9],2.7,'#8b2a13','#fd5231')
    stick(c,[sx-1,sy+3.9],[sx+3.5,sy+.7],2.7,'#8b2a13','#fd5231')
  }
  head(c,art,raft,neck)
  arm(c,[sx+3.1,sy+2.8],lower,1,shirt)
  stick(c,end,tip,raft?2.15:1.7,'#613015','#d68a38')
  if(!raft){
    const blade=at(upper,tip,.74)
    stick(c,blade,tip,4.3,'#87380e','#f3a639')
    stick(c,blade,at(upper,tip,.94),.7,'#bf671c','#ffe8a2')
    if(elapsed<=push&&!reduced){
      const wet=at(upper,tip,1-.115*Math.sin(Math.PI*drive))
      stick(c,tip,wet,4.5,'#109eafaf','#39c7cc9d')
      oval(c,wet,2.85,.58,'#cbfff5',-.23)
    }
  }
  for(const [px,py] of [upper,lower]){
    oval(c,[px,py],2.15,2.1,'#723315')
    oval(c,[px,py-.23],1.75,1.63,'#ffa957')
    oval(c,[px-.46,py-.82],.96,.7,'#ffe39a')
  }
}

export function crewStroke(c,boat,reduced){
  const p=stroke(boat)
  if(!reduced)ripples(c,boat,p)
  return p
}
