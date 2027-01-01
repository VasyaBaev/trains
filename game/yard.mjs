import {mix,project} from './railway.mjs'

function spar(c,a,b,w,tint){
  c.beginPath();c.moveTo(...a);c.lineTo(...b)
  c.strokeStyle=tint;c.lineWidth=w;c.stroke()
}

function semaphore(c,x,y,open){
  c.save()
  c.translate(x,y)
  c.lineCap='butt'
  c.fillStyle='#3d2e1e51';c.beginPath()
  c.ellipse(5,0,14,5,-.42,0,2*Math.PI);c.fill()
  for(const [w,color] of [[6,'#412a22'],[4,'#ebce83'],[1.5,'#fff2bf']])spar(c,[0,-1],[0,-51],w,color)
  for(let i=2;i<=11;i+=3)spar(c,[-5,-i],[6,-i],2.8,'#392e29')
  for(const v of [4,8])spar(c,[v,-8],[v,-39],1.25,'#453b31')
  for(let h=10;h<39;h+=5)spar(c,[3,-h],[9,-h-2],1,'#493025')
  c.save()
  c.translate(0,-40)
  c.rotate(open*.85)
  spar(c,[-23,0],[5,0],9,'#3b221b')
  spar(c,[-22,0],[4,0],6.8,'#c72512')
  spar(c,[-18,0],[-13,0],6.8,'#fff1be')
  spar(c,[-22,-2],[2,-2],1,'#ffb755')
  c.restore()
  for(const [radius,col] of [[7,'#35211a'],[5.5,'#cb8a33'],[4.5,'#35211a'],[3.6,open>.5?'#5aff94':'#ff4227']]){
    c.fillStyle=col;c.beginPath();c.arc(1,-40,radius,0,Math.PI*2);c.fill()
  }
  c.fillStyle='#fff5c9';c.fillRect(-.5,-42,2,2)
  c.restore()
}

export function signalFoot(rail,t){
  return rail.line(t.target).frame(rail.stop(t.target)+(t.target===3?324:282)).point(-29)
}

export function drawSignal(c,rail,t,time,reduced){
  const [x,y]=signalFoot(rail,t)
  const open=t.departed==null?0:reduced?1:mix(0,1,(time-t.departed)/.35)
  semaphore(c,x,y,open)
}

export function approachFoot(rail,key){
  // Ближе к острякам Г, чтобы крыло оставалось видно под кнопкой Д.
  const lead=key==='Г'&&rail.j.Д?22:74
  const frame=rail.line(key==='Г'?4:0).frame((1-rail.j[key])*rail.length+lead)
  return project(frame.a,frame.b-32)
}

export function drawApproach(c,shift,rail,key,reduced){
  const [x,y]=approachFoot(rail,key)
  const until=shift.locks[key]??-Infinity
  const open=reduced?Number(shift.time>=until):mix(0,1,(shift.time-until)/.28)
  semaphore(c,x,y,open)
}
