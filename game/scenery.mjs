import {drawStation} from './station.mjs'
import {project,crossSlope,crossX} from './railway.mjs'

// У листов исходные пропорции. Центр и точка опоры не зависят от угла шпал.
export function building(c,img,name,i,x,y,size,n,anchor=.83){
  if(name==='stations')return drawStation(c,img,i,x,y,size,anchor)
  const d=img.width/n
  c.drawImage(img,i%n*d,Math.floor(i/n)*d,d,d,x-size/2,y-size*anchor,size,size)
}

// Малый склад между тупиками. Настил привязан к цоколю, поэтому при
// разных размерах здания доски заканчиваются у одной и той же стены.
export const loadingBounds=f=>({a0:f.a0-17,a1:f.a1+18,b0:f.b0-6,b1:f.b1+12})
export function loadingPad(c,f){
  c.save()
  c.transform(1,-.5,crossX,1-crossX/2,0,0)
  const {a0:start,a1:end,b0:inner,b1}=loadingBounds(f)
  const outer=b1-3
  c.fillStyle='#755438'
  c.fillRect(start,inner,end-start,outer-inner+3)
  c.fillStyle='#f5cf91'
  c.fillRect(start,inner,end-start,outer-inner)
  c.fillStyle='#c99158'
  for(let a=start+2;a<end-2;a+=9)c.fillRect(a,inner+1,Math.min(8,end-1-a),outer-inner-3)
  c.restore()
}

// Изоляторы на траверсе стоят поперёк дороги, соседние столбы соединены проводами.
export function poles(c,left,right,b,first=602){
  const line=(x,y,end,h,w,color)=>{
    c.beginPath();c.moveTo(x,y);c.lineTo(end,h);c.lineWidth=w;c.strokeStyle=color;c.stroke()
  }
  c.save()
  c.lineCap='round'
  for(let x=first+Math.max(0,Math.floor((left-first)/285))*285;x<right+40;x+=285){
    const y=b-x/2
    const wood=(dx,dy,u,v,w)=>{
      line(x+dx,y+dy,x+u,y+v,w,'#6c3920')
      line(x+dx-.8,y+dy-1,x+u-.8,y+v-1,w*.46,'#da9944')
    }
    wood(0,0,0,-74,6)
    wood(-21,-72.6,21,-57.4,5)
    for(const u of [-16,16]){
      const v=u*crossSlope,h=y-73+v
      wood(u,-65+v,u,-74+v,3)
      line(x+u,h+2,x+u,h-1,5,'#306760')
      line(x+u-1,h-1,x+u,h-1,2,'#d3fffc')
      c.strokeStyle='#3e3729a8';c.lineWidth=1
      c.beginPath();c.moveTo(x+u,h)
      c.quadraticCurveTo(x+u+142.5,h-41,x+u+285,h-142.5)
      c.stroke()
    }
  }
  c.restore()
}

// Доска параллельна линии, поэтому её дальний конец не заходит на полотно.
export function wayboard(c,x,b,lines,tone='#17515a'){
  c.save()
  c.translate(x,b-x/2)
  c.transform(1,-.5,0,1,0,0)
  c.textAlign='center';c.textBaseline='middle'
  c.font='bold 15px Arial'
  const w=Math.max(...lines.map(t=>c.measureText(t).width))+21
  const h=lines.length*17+10
  for(const side of [-1,1]){
    c.fillStyle='#683718';c.fillRect(side*w*.33-2,-21,5,24)
    c.fillStyle='#cb8031';c.fillRect(side*w*.33-2,-21,2,23)
  }
  for(const [d,color] of [[3,'#623515'],[1,'#ffdc88'],[0,tone]]){
    c.fillStyle=color;c.beginPath();c.roundRect(-w/2-d,-h-10-d,w+2*d,h+2*d,5);c.fill()
  }
  lines.forEach((text,i)=>{
    c.font=i===lines.length-1?'bold 15px Arial':'bold 12px Arial'
    c.fillStyle=i===lines.length-1?'#fff9de':'#ffdc88'
    c.fillText(text,0,-h-10+14+i*17)
  })
  c.restore()
}

// Одна геометрия для входа у здания и выхода на островной перрон.
// Отдельные плоскости перил используют одну и ту же ось с обеих сторон лестницы.
export function entrance(c,a,b,z,half=17,radius=7){
  const p=(u,v,h=0)=>project(a+u,b+v).map((x,i)=>i?x-z-h:x)
  function face(color,...points){
    c.fillStyle=color;c.beginPath()
    for(const q of points)c.lineTo(...q)
    c.closePath();c.fill()
  }
  function bar(q,r,color,w){
    c.strokeStyle=color;c.lineWidth=w
    c.beginPath();c.moveTo(...q);c.lineTo(...r);c.stroke()
  }
  c.save()
  const u=half,v=radius
  face('#f6ce86',p(-u,-v),p(u,-v),p(u,v),p(-u,v))
  face('#3c2c24',p(1-u,2-v),p(u-2,2-v),p(u-2,v-2),p(1-u,v-2))
  for(let i=0;i<6;i++){
    const x=1-u+i*(2*u-3)/6
    bar(p(x,2-v),p(x,v-2),['#edca94','#d4ad77','#ad8f68','#937259','#745641','#5e4330'][i],2.4)
  }
  const rail=(x,y,r,t)=>{
    const start=p(x,y,12),end=p(r,t,12)
    for(let i=0;i<=4;i++){
      const dx=x+(r-x)*i/4,dy=y+(t-y)*i/4
      bar(p(dx,dy),p(dx,dy,12),'#193e30',i%4?1.45:2.8)
    }
    bar(start,end,'#12382c',3.1)
    bar(p(x,y,13),p(r,t,13),'#d5a148',1.4)
    for(const [x,y] of [start,end]){
      c.fillStyle='#d59435';c.beginPath();c.arc(x,y-2,2.3,0,2*Math.PI);c.fill()
      c.fillStyle='#fff5b6';c.fillRect(x-1,y-3.8,1.5,1.5)
    }
  }
  rail(-u,-v,u,-v)
  rail(u,-v,u,v)
  rail(-u,v,u,v)
  c.restore()
}
