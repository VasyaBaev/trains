// Пакеты пара живут в координатах макета. Номер выброса выводим из игровых часов,
// чтобы пауза, прокрутка камеры и пропущенные кадры не меняли форму шлейфа.
const interval=.09, count=12
const lifetime=count*interval
const cell=96
let atlas

export async function loadSteam(){
  if(atlas)return
  const image=new Image()
  image.src=new URL('../assets/steam.webp',import.meta.url)
  await image.decode()
  atlas=image
}

function smooth(u){
  u=Math.max(0,Math.min(1,u))
  return u*u*(3-2*u)
}

function puff(c,index,x,y,size,opacity){
  if(opacity<=.005)return
  c.globalAlpha=opacity
  c.drawImage(atlas,index%3*cell,Math.floor(index/3)*cell,cell,cell,
    x-size*.5,y-size*.5,size,size)
}

// sample(age) возвращает координаты устья трубы age секунд назад или null до въезда.
export function drawSteam(c,sample,time,size,seed,reduced){
  const source=sample(0)
  if(!source||!atlas||reduced)return
  const [x,y]=source
  const alpha=c.globalAlpha
  const t=time/interval+seed*.63
  const last=Math.floor(t)
  c.save()
  let prevX,prevY
  for(let i=count-1;i>=0;i--){
    const n=last-i
    const age=(t-n)*interval
    const origin=sample(age)
    if(!origin)continue
    const u=age/lifetime
    const phase=n*2.39996+seed
    const curl=Math.sin(phase+u*4)
    const dx=origin[0]-x,dy=origin[1]-y
    // Свежая струя сохраняет часть скорости трубы, затем поднимается независимо.
    const drift=1-Math.exp(-age*5)
    const distance=Math.hypot(dx,dy)/size
    const strength=.65+.35*Math.min(1,distance/(age+.01))
    const px=x+dx*drift+size*u*(.18*u+.091*curl)
    const py=y+dy*drift-size*(.016+u*(1.05-.29*u+.037*Math.cos(phase)))
    const d=size*(.132+.50*u)*(.97+.14*Math.sin(phase))*(.74+.26*strength)
    const a=alpha*strength*smooth(u/.10)*(1-smooth((u-.33)/.67))*(1-smooth((distance-.62)/.91))
    const variant=(n%3+3)%3
    // На скорых рейсах между соседними порциями растягивается полупрозрачный след.
    // Промежуточные точки получаем из уже выбранных координат трубы.
    if(prevX!==undefined){
      const gap=Math.hypot(px-prevX,py-prevY)/d
      const bridge=a*smooth((gap-.28)/.5)*.72
      puff(c,6+(variant+1)%3,(px+prevX)/2,(py+prevY)/2,d*1.08,bridge)
      if(gap>.90){
        const w=bridge*smooth((gap-.90)/.55)*.85
        puff(c,6+variant,px*.76+prevX*.24,py*.76+prevY*.24,d,w)
        puff(c,6+(variant+2)%3,px*.24+prevX*.76,py*.24+prevY*.76,d,w)
      }
    }
    prevX=px;prevY=py
    const dissolve=smooth((u-.36)/.32)
    puff(c,variant+3,px,py,d,a*(1-dissolve))
    puff(c,variant+6,px,py,d,a*dissolve)
    if(n%3===0){
      const side=phase%2<1?-1:1
      puff(c,6+(variant+1)%3,px+side*d*(.34+.29*u),py-d*.13,
        d*(.35+.18*u),a*.6*smooth(u/.28))
    }
  }
  c.restore()
}
