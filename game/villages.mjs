import {crossX} from './railway.mjs'
import {footprint} from './depth.mjs'
import {promenade} from './walkers.mjs'
import {riverOffset} from './river.mjs'

// Боковое смещение улицы, оттенок грунта, ширина, шаг дворов и поворот.
const lanes=[
  [-108,'#e7c071',27,285,616],
  [-114,'#e5bb69',30,305,696],
  [-121,'#c3aa69',23,372,658],
  [-98,'#cb8248',37,208,666],
  [-117,'#c38f50',23,354,1150],
  [-128,'#cfaa60',30,287,742]
]

// У всех прямоугольников один обход. Заливка nonzero объединяет их в одно
// покрытие даже на поворотах, у калиток и там, где дорожка входит во двор.
function dirt(c,parts,soil,noise,mouth,street,snow){
  c.save()
  c.transform(1,-.5,crossX,1-crossX/2,0,0)
  const layer=(pad,color)=>{
    c.beginPath()
    for(const [a,b,w,d] of parts)c.rect(a-pad,b-pad,w+2*pad,d+2*pad)
    c.fillStyle=color
    c.fill()
  }
  layer(2,snow?'#afc1d671':'#70462265')
  layer(0,soil)
  // Внутренняя кромка светлая только с солнечной стороны.
  c.fillStyle='#fff3b94d'
  c.fill()
  c.translate(.9,1.3)
  layer(0,soil)
  c.translate(-.9,-1.3)
  // На съездах плавно переходим от цвета проезжей части к тропинке.
  const shade=c.createLinearGradient(0,mouth,0,mouth+19)
  if(shade){
    shade.addColorStop(0,street)
    shade.addColorStop(.32,street)
    shade.addColorStop(1,soil)
    for(const [a,b,w] of parts)if(b===mouth){
      c.fillStyle=shade
      c.fillRect(a-2,b-2,w+4,11)
      c.fillRect(a,b,w,19)
    }
  }
  // Одно зерно на ячейку, сколько бы ветвей в ней ни сходилось.
  const seen=new Set()
  for(const [a,b,w,d] of parts){
    for(let i=Math.floor(a/16);i*16<a+w;i++)for(let j=Math.floor(b/16);j*16<b+d;j++){
      const u=i*16+noise(i,j)*12,v=j*16+noise(j,i)*12
      if(u<a+3||u>a+w-3||v<b+2||v>b+d-2)continue
      const key=i+','+j
      if(seen.has(key))continue
      seen.add(key)
      const size=2+noise(i,j+3)*3
      c.fillStyle=snow?'#798ca355':'#633e203d';c.fillRect(u-2,v,size,1.6)
      c.fillStyle='#fff8c97d';c.fillRect(u-2,v-1,size*.8,1)
    }
  }
  c.restore()
}

export function village({c,s,snow,upper,x0,w,road,waterline,each,put,region,noise,pasture,wharf,timber}){
  const {id}=s
  const [avenue,soil,width,step,bend]=lanes[id]
  const forest=id===2||id===4
  const shop=id===3
  const drive=33
  const mouth=road+22
  const cast=[],parts=[],details=[]
  const walk=(points,index,offset)=>{
    const size=index===10?40:37
    cast.push({move:promenade(points,16+index%5),id:index,size,offset})
  }
  // Все участки и маршруты заданы в тех же координатах a,b, что и рельсы.
  const px=(a,b)=>a+crossX*b
  const plant=(index,a,b,size)=>put(index,px(a,b),b,size)
  const yard=(a,b,w,d)=>parts.push([a-w/2,b-d/2,w,d])
  // Смещаем опорный угол спрайта так, чтобы середина фасада совпала
  // с подходом от улицы. Ни высота крыши, ни ширина свеса сюда не входят.
  function house(a,b,index,size,entry,storage=0){
    const town=index===5
    const f=footprint({name:town?'town':'regions',index,x:0,y:0,size})
    const edge=b-f.b1
    const x=px(a-(f.a0+f.a1)/2,edge)
    const depth=f.b1-f.b0
    const half=(f.a1-f.a0)/2+19
    const left=Math.min(a-half,entry-9)
    parts.push([left,b-depth-15,a+Math.max(half,storage)-left,depth+30])
    if(town)put(index,x,edge,size)
    else region(index,x,edge,size)
  }
  const spur=(a,b,end,breadth=18)=>parts.push([a-breadth/2,Math.min(b,end),breadth,Math.abs(end-b)])
  const walkBoard=(a,b,length,depth)=>details.push(()=>wharf(c,px(a,b),b,length,depth))

  // В Дуранго тропа до поворота проходит за верхним грузовым двором.
  const rear=upper-(id===4?173:246)
  const first=Math.floor((x0-crossX*rear-140)/300)*300
  const last=Math.ceil((x0+w-crossX*avenue+140)/300)*300
  function along(start,end,b){
    if(end<=start)return
    yard((start+end)/2,b,end-start,width)
  }
  along(first,bend+width/2,rear)
  along(bend-width/2,last,avenue)
  spur(bend,rear,avenue,width)
  spur(164,rear,upper-(id===4?50:138),29)
  if(id===4){
    spur(748,rear,upper-86,29)
    yard(724,upper-103,124,67)
  }
  walk([[164,upper-(id===4?73:159),1],[164,rear],[bend-110,rear,1.5],[164,rear]],12,5)
  walk([[bend-58,rear,.9],[bend,rear],[bend,avenue],[bend+49,avenue,2],
    [bend,avenue],[bend,rear]],id===4?10:14,13)

  // Ближняя улица разбита на разные дворы. В лесу остаются просветы
  // между соснами, в Сакраменто вдоль витрин идёт дощатый настил.
  const lot=(a,b,i)=>{
    const q=noise(i,id)
    const built=shop||!forest||i%3===0
    const entry=shop?a:a-42
    if(built){
      const index=shop?(Math.abs(i)%4===2?1:3):(id===1||id===5)&&i%2===0?1:5
      const porch=b-(shop?71:76+q*16)
      house(a,porch,index,(index===5?106:130)+q*22,entry,shop?84:0)
      spur(entry,b-(shop?46:0),porch-9)
      if(shop)plant(6,a+62,b-71,55)
      else {
        plant(id===4?1:2,a+77,porch,91)
        plant(3,a+30,porch+23,42)
      }
    }else if(id===4)region(4,px(a,b-86),b-86,158)
    else plant(1,a,b-85,121)
    if(!shop){
      plant(forest||id===5?1:0,a+step*.41,b-94,109+q*36)
      plant(id===1?2:1,a-step*.31,b-133,83+q*32)
    }
    if(i>=0&&(shop||i%2===0||forest)){
      const lane=b-(shop?35:0)
      if(built)walk([[entry,b-57,1.5],[entry,lane],[a+step*.4,lane,1.1],[entry,lane]],
        10+(i+id)%5,5+i*16)
      else walk([[a-step*.4,lane,1.6],[a+step*.4,lane,.7]],11+i%4,15+i*17)
    }
  }
  for(let i=0;;i++){
    const a=bend-step*(i+.55)
    if(px(a,rear)<x0-260)break
    lot(a,rear,-i-1)
  }
  for(let i=0;;i++){
    const a=bend+step*(i+.55)
    if(px(a,avenue)>x0+w+540)break
    if(px(a,avenue)<x0-220)continue
    lot(a,avenue,i)
    if(i%2===0)plant(forest?1:2,a+88,avenue+42,forest?86:71)
  }
  // Дальние холмы и глубина застройки. Ряд прерывается у поперечного проезда.
  if(shop){
    // Тротуар идёт кварталами. На пересечении песчаная улица доходит до
    // проезжей части, а настил заканчивается по обе стороны от её кромки.
    const block=step*2
    for(let n=Math.floor((first-bend)/block);bend+n*block<last;n++){
      const left=bend+n*block+(n?drive:width)/2
      const right=bend+(n+1)*block-(n===-1?width:drive)/2
      walkBoard((left+right)/2,(n<0?rear:avenue)-36,right-left,24)
    }
    // Поперечные переулки соединяют ряды складов и несколько лавок.
    // Дальние кварталы уходят за обе кромки экрана.
    for(let k=0;k<=4;k++){
      const b=rear-k*171
      const left=Math.max(k===0?0:-Infinity,Math.floor((x0-crossX*b-bend-250)/step))
      const right=Math.ceil((x0+w-crossX*b-bend+250)/step)
      if(right<=left)continue
      yard(bend+(left+right)*step/2,b,(right-left)*step,26)
      for(let i=left;i<right;i++){
        const alley=bend+i*step,a=alley+step/2,q=noise(i,k+3)
        if(i%2===0&&(i||k))spur(alley,b,k===0?avenue:b+171,i===0?width:drive)
        if(!k&&i%2===0)plant(0,a,b+42,83)
        if(q<.18)plant(0,a,b-85,127)
        else if(q<.4)details.push(()=>timber(c,px(a,b-75),b-75))
        else{
          const shopfront=q>.76
          const entry=a-(shopfront?0:47)
          house(a,b-63,shopfront?3:1,138,entry)
          spur(entry,b,b-64)
        }
      }
    }
  }else each(118,(x,i)=>{
    for(let k=0;k<6;k++){
      const q=noise(i+id,k),b=avenue-236-k*114-q*31
      if(x-crossX*b<bend+110&&b>rear-190)continue
      if(id===4&&(i+k)%3===0)region(4,x,b,174)
      else if(q>.18)put(forest||id===5||q>.7?1:0,x+q*39,b,102+q*52)
    }
  })

  if(id===0){
    // Изгиб берега задаёт положение мельницы и длину подъезда к двери.
    each(95,(x,i)=>{
      if(i%8!==5)return
      const bank=waterline+200+riverOffset(x,id,-1)
      const a=x-28-crossX*(bank-26)
      spur(a,mouth,bank-26,23)
      if(bank-road>125)walk([[a,road+45,.8],[a,bank-53,1.4]],10,2)
    })
  }
  if(id===1||id===3||id===5){
    // Между полями, складами и садами оставляем проходы до каждого двора.
    const spacing=shop?228:244
    const court=road+232,sidewalk=road+65
    const from=Math.floor((x0-crossX*sidewalk-100)/spacing)*spacing
    const to=Math.ceil((x0+w-crossX*sidewalk+100)/spacing)*spacing
    if(!shop)yard((from+to)/2,sidewalk,to-from,22)
    for(let i=Math.floor((x0-520)/spacing);i*spacing<x0+w+340;i++){
      const x=i*spacing
      const a=x-crossX*(road+173),side=a+spacing/2
      const door=a-21
      const breadth=shop?drive:23
      spur(side,mouth,court+10,breadth)
      parts.push([door-55,court-10,side+breadth/2-door+55,20])
      spur(door-46,court,road+306)
      if(id===1)details.push(()=>pasture(c,px(a,road+149),road+149,i))
      if(shop){
        walkBoard(a,sidewalk,spacing-drive,29)
        walkBoard(a,road+145,161,103)
        if(i%3===1)details.push(()=>timber(c,px(a,road+145),road+145))
        else{
          plant(6,a-40,road+139,72)
          plant(6,a+22,road+152,68)
          if(i%2===0)plant(6,a+51,road+123,48)
        }
      }
      if(id===5){
        if(i%3===0)details.push(()=>timber(c,px(a,road+144),road+144))
        else for(const u of [-62,0,62])plant(2,a+u,road+144,84)
      }
      const index=shop?(i%3===0?1:3):i%3===0?1:5
      house(door,road+310,index,index===5?118:146,door-46,shop?104:0)
      plant(shop?6:2,a+61,road+302,shop?63:90)
      if(id===5)for(const u of [-75,0,75])plant(1,a+u,road+464,152)
      else if(shop)region(4,px(a,road+470),road+470,171)
      else plant(0,a,road+470,148)
      if(i%2===0)walk([[side,court,.6],[side,sidewalk],[a-70,sidewalk,2],[side,sidewalk]],shop?10:11+Math.abs(i/2)%4,
        9+noise(i,17)*20)
    }
  }
  dirt(c,parts,snow?'#dce1ee':soil,noise,mouth,snow?'#d4ddeb':shop?'#ce8951':'#eaca85',snow)
  if(snow)snow(parts)
  for(const paint of details)paint()
  return cast
}
