import {crossSlope} from './railway.mjs'

// В каждом ракурсе свои кузов и шофёр. Опора — центр пятна контакта
// четырёх шин. Колёса ближнего борта измерены на готовом листе.
const cell=192,span=184
const cars={
  SW:{col:0,row:0,foot:[95,133],slope:-.5,spin:-1,rx:10.3,ry:13.3,hubs:[[94,143],[167,107]]},
  NE:{col:1,row:0,foot:[101,147],slope:-.5,spin:1,rx:11,ry:15.1,hubs:[[96,153],[171,116]]},
  SE:{col:0,row:1,foot:[96,131],slope:crossSlope,spin:1,rx:9.6,ry:13.2,hubs:[[25,115],[97,141]]},
  NW:{col:1,row:1,foot:[91,121],slope:crossSlope,spin:-1,rx:8.5,ry:11.3,hubs:[[20,112],[83,135]]}
}

export function drawMotorcar(c,sheet,dir,x,y,size,distance=0){
  if(!sheet||!(size>0))return
  const {col,row,foot,slope,spin,rx,ry,hubs}=cars[dir]
  const scale=size/span,u=col*cell,v=row*cell
  c.save()
  c.translate(x,y)
  c.scale(scale,scale)
  c.save()
  c.transform(1,slope,1,slope<0?crossSlope:-.5,0,1)
  c.fillStyle='#321e1552'
  c.beginPath()
  c.roundRect(-48,-38,96,76,14)
  c.fill()
  c.restore()
  c.translate(-foot[0],-foot[1])
  c.drawImage(sheet,u,v,cell,cell,0,0,cell,cell)
  // Поворачиваем только диск со спицами внутри шины. Переход к единичному
  // кругу сохраняет наклон оси, неподвижный обод и свет на крыле.
  if(distance){
    const angle=spin*distance/(scale*16)
    for(const [a,b] of hubs){
      c.save()
      c.translate(a,b)
      c.transform(rx,rx*slope,0,ry,0,0)
      c.beginPath()
      c.arc(0,0,1,0,Math.PI*2)
      c.clip()
      c.rotate(angle)
      c.transform(1/rx,-slope/ry,0,1/ry,0,0)
      c.drawImage(sheet,u+a-14,v+b-18,28,36,-14,-18,28,36)
      c.restore()
    }
  }
  c.restore()
}
