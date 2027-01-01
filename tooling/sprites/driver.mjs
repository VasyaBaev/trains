// Положение таза в ячейке. Масштаб у всех ракурсов одинаковый.
// Оператор сидит на лавке. Положение головы следует за поворотом корпуса.
const hips=[[.55,.7],[.55,.702],[.51,.695],[.432,.694]]
export function view(phase,west){
  if(west)return 3
  return phase>13?0:phase< -13?2:1
}
export function driver(c,art,part,p,u,v,seat){
  const id=view(part.phase,part.west)
  const [x,y]=p(u,v,seat)
  const [hx,hy]=hips[id]
  const d=(part.id<2?39:36)*part.scale
  const tile=art.seated.width/2
  c.drawImage(art.seated,id%2*tile,Math.floor(id/2)*tile,tile,tile,
    x-d*hx,y-d*hy,d,d)
}

// Видимая часть рабочего места ограничена границами окна. Дальняя стенка,
// сиденье, машинист, тень от крыши и ближняя рама рисуются по глубине.
export function cab(c,art,part,p,u){
  const window=(dx,z)=>p(u+dx,14,z)
  c.save()
  c.beginPath()
  c.moveTo(...window(-8.5,27.5))
  c.lineTo(...window(-8.5,40))
  c.quadraticCurveTo(...window(-8.5,43.4),...window(-5,43.4))
  c.lineTo(...window(5,43.4))
  c.quadraticCurveTo(...window(8.5,43.4),...window(8.5,40))
  c.lineTo(...window(8.5,27.5))
  c.closePath()
  c.fillStyle='#29191a';c.fill()
  c.lineWidth=2;c.strokeStyle='#fcbe51';c.stroke()
  c.clip()
  const glass=c.createLinearGradient(...window(0,43),...window(0,27))
  glass.addColorStop(0,'#140f15')
  glass.addColorStop(1,'#70432c')
  c.fillStyle=glass;c.fill()
  driver(c,art,part,p,u,12.4,22)
  c.strokeStyle='#2a111bb0';c.lineWidth=2.2;c.stroke()
  c.restore()
  const sill=(v,h)=>p(u+v,15,h)
  c.beginPath()
  c.moveTo(...sill(-9,27.3));c.lineTo(...sill(9,27.3))
  c.strokeStyle='#743816';c.lineWidth=2.7;c.stroke()
  c.strokeStyle='#ffcd6a';c.lineWidth=1.4;c.stroke()
}
