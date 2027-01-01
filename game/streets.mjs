import {crossX,mix} from './railway.mjs'
import {footprint} from './depth.mjs'
import {promenade} from './walkers.mjs'
import {bankAt} from './river.mjs'

// Все размеры в координатах путевого макета. Отступ проспекта за вокзалом
// оставляет место для здания. У въезда проспект подходит ближе к путям.
const districts={
  6:{step:408,back:-378,near:-197,paving:'#a6876e',walk:'#e1bd90',mix:[6,7,6,6,7,5]},
  7:{step:348,back:-353,near:-202,paving:'#8e8480',walk:'#dfcfb4',mix:[7,6,7,7,6]},
  8:{step:426,back:-409,near:-278,paving:'#9f7964',walk:'#d4af87',mix:[5,6,5,5,6]},
  9:{step:384,back:-362,near:-190,paving:'#827976',walk:'#e3cbb0',mix:[8,6,7,8,7,6,6,8]}
}
const radius=44,alley=33,block=237,minor=30,rows=3
export const boulevardAxis=(id,a)=>{
  const {back,near}=districts[id]
  return mix(back,near,(a-600)/920)
}

// Параллельные полосы строятся по одной линии с общей сеткой вершин.
// Изгиб относится только к мостовой. Фасады и переулки сохраняют обе оси.
function ribbon(c,axis,start,end,left,right,color){
  c.beginPath()
  c.moveTo(start,axis(start)+left)
  for(let u=(Math.floor(start/24)+1)*24;u<end;u+=24)c.lineTo(u,axis(u)+left)
  c.lineTo(end,axis(end)+left)
  c.lineTo(end,axis(end)+right)
  for(let u=(Math.ceil(end/24)-1)*24;u>start;u-=24)c.lineTo(u,axis(u)+right)
  c.lineTo(start,axis(start)+right)
  c.fillStyle=color
  c.fill()
}

function cobbles(c,axis,start,end,r,paint,noise,x0,w){
  ribbon(c,axis,start,end,-r,r,paint)
  // Тёмный водосток и потёртая середина без современной разметки.
  for(const side of [-1,1]){
    ribbon(c,axis,start,end,side*(r-6),side*r,'#35282749')
    ribbon(c,axis,start,end,side*(r-10),side*(r-9),'#ead5b255')
  }
  for(let a=Math.floor(start/24)*24;a<end;a+=24){
    const b=axis(a)
    const x=a+crossX*b
    if(x<x0-130||x>x0+w+130)continue
    c.save()
    c.transform(1,(axis(a+24)-b)/24,0,1,a,b)
    for(let i=0;i<8;i++){
      const q=noise(a,i)
      c.fillStyle=q<.25?'#fff3d225':q>.75?'#3e25331c':'#fff9db0d'
      c.fillRect(i%2*12,-r+i*r/4,23,r/4-1)
    }
    c.restore()
  }
}

function sidewalk(c,axis,l,r,side,walk){
  const strip=(lo,hi,color)=>ribbon(c,axis,l,r,side*lo,side*hi,color)
  strip(radius-1,99,walk)
  strip(radius-2,radius+3,'#5d4c4299')
  strip(radius+1,radius+6,'#ffebc9')
  strip(radius+6,radius+7.5,'#7856397a')
  for(let v=28;v<=56;v+=28)strip(radius+v,radius+v+1.3,'#87664d44')
  for(let a=Math.ceil((l-17)/32)*32+17;a+2<=r;a+=32){
    const b=axis(a)
    c.fillStyle='#66463450'
    c.fillRect(a,b+side*(radius+1),1,side*55)
    c.fillStyle='#fff6d554'
    c.fillRect(a+1,b+side*(radius+1),1,side*55)
  }
}

// Поперечные бордюры прерываются на каждом перекрёстке. Мощение заходит
// на ширину водостока, сохраняя центральный рисунок продольной улицы.
function sideStreet(c,axis,a,side,extent,paving){
  const bar=(x,y,w,h,fill)=>ribbon(c,axis,a+Math.min(x,x+w),a+Math.max(x,x+w),side*y,side*(y+h),fill)
  for(let k=0;k<=rows;k++){
    const start=k?block*k+minor:radius
    const end=k===rows?extent:block*(k+1)-minor
    bar(-alley,start-11,2*alley,end-start+(k===rows?11:22),paving)
    for(const d of [-1,1]){
      bar(d*alley,start,d*6,end-start,'#fff0ce')
      bar(d*alley,start,d*2,end-start,'#7a695a')
      bar(d*alley,start,-d*4,end-start,'#47352740')
    }
    for(let v=start+6;v<end;v+=15){
      bar(-alley,v,alley*2,1,'#34242c28')
      bar(-alley+((v-start-6)%30?14:25),v,1,Math.min(15,end-v),'#442d2030')
    }
  }
}

// Две полуокружности в плоскости макета. Поворачиваем весь газон
// по касательной к улице до изометрической проекции.
function bed(c,a,b,w,d,axis){
  c.save()
  c.translate(a,b)
  if(axis)c.rotate(Math.atan((axis(a+1)-axis(a-1))/2))
  const half=(w-d)/2
  for(const [inset,color] of [[-1.5,'#65483288'],[0,'#fff1c9'],[2,'#6e5640'],[3.5,'#72953b']]){
    const r=d/2-inset
    c.beginPath()
    c.arc(half,0,r,-Math.PI/2,Math.PI/2)
    c.arc(-half,0,r,Math.PI/2,3*Math.PI/2)
    c.closePath()
    c.fillStyle=color
    c.fill()
  }
  c.fillStyle='#ffffb438'
  c.fillRect(-half,-d/2+4,half*2,2)
  c.restore()
}

function drain(c,a,b){
  c.fillStyle='#655452';c.fillRect(a-10,b-3,20,6)
  c.fillStyle='#332b27'
  for(let u=-8;u<10;u+=4)c.fillRect(a+u,b-2,2,4)
}

// Спрайты с разными смещениями цоколя привязываем по середине фасада,
// а не по центру рисунка. Координата b — граница стены со стороны улицы.
function lot(put,index,a,b,size,name='regions',reverse=false,frontage=Infinity){
  const f=footprint({name,index,x:0,y:0,size:1})
  size=Math.min(size,frontage/(f.a1-f.a0))
  const u=a-size*(f.a0+f.a1)/2,v=b-size*(reverse?f.b0:f.b1)
  put(index,u+crossX*v,v,size,name)
}

// У причалов Бостона грузчики идут по общему настилу. В Ричмонде
// тротуар занимает узкую полосу между проезжей частью и складами.
function waterfront({c,s,lower,x0,w,road,waterline,put,wharf,noise},pedestrians){
  const boston=s.id===7
  const edge=boston?lower+63:road+54
  const side=waterline+462
  const from=Math.floor((x0-crossX*side-420)/218)*218
  const to=Math.ceil((x0+w-crossX*edge+420)/218)*218
  const boards=(a,b,len,d)=>wharf(c,a+crossX*b,b,len,d)
  const first=Math.floor(from/24)*24,last=Math.ceil(to/24)*24+6
  c.save()
  c.transform(1,-.5,crossX,1-crossX/2,0,0)
  c.fillStyle=boston?'#ceb796':'#b88759';c.fillRect(from,side,to-from,181)
  c.fillStyle='#8f7058';c.fillRect(from,side,to-from,6)
  c.fillStyle='#f5ce91';c.fillRect(from,side+5,to-from,2)
  c.fillStyle='#60483540'
  for(let a=Math.ceil(from/32)*32;a<to;a+=32)c.fillRect(a,side,1.3,178)
  c.restore()
  for(let a=from;a<to;a+=218){
    const i=a/218
    const shore=Math.min(...[-55,0,55].map(u=>bankAt(a+u,waterline,s.id,-1)))
    const dock=shore-28
    if(boston){
      const d=dock-edge-27
      if(d>0)boards(a,edge+d/2,35,d)
      boards(a,dock,118,54)
      lot(put,6,a+32,dock+11,54,'town')
      if(i%3!==0)lot(put,6,a-30,dock+8,49,'town')
      if(i%2===0)pedestrians.push({id:10,offset:noise(i,4)*12,size:37,
        move:promenade([[a-58,edge,1],[a,edge],[a,dock+5,1.4],[a,edge]],19)})
    }else if(dock-edge>67){
      boards(a,(edge+dock)/2,92,dock-edge)
      lot(put,5,a,dock,122)
    }else if(i%3===0&&dock-edge>32){
      boards(a,(edge+dock)/2,61,dock-edge)
      lot(put,6,a,dock-1,45,'town')
    }
    if(!boston&&i%2===0)pedestrians.push({id:10,offset:noise(i,2)*16,size:36,
      move:promenade([[a-82,edge,1],[a+156,edge,.8]],18)})
    lot(put,boston&&i%3?6:5,a,side+95,144)
    lot(put,6,a+68,side+75,60,'town')
    if(i%3===0)pedestrians.push({id:boston?12:10,offset:noise(i,3)*20,size:35,
      move:promenade([[a-84,side+22],[a+120,side+22,1],[a+120,side+53,1],[a+120,side+22]],18)})
  }
  // Продольный настил закрывает концы всех сходов одной кромкой.
  boards((first+last)/2,edge,last-first,boston?40:20)
}

export function cityBlocks(site){
  const {c,s,upper,x0,w,road,put,noise}=site
  const {id}=s
  const {step,paving,walk,back,mix:houses}=districts[id]
  const pedestrians=[],furniture=[],lanes=[],sideStreets=[]
  const place=(index,a,b,size)=>lot(put,index,a,b,size,'town')
  // Кусты заканчиваются выше нижнего края ячейки. У группы деревьев
  // корни расположены в два ряда, ей оставляем только широкие газоны.
  const flowers=(a,b,size)=>place(3,a,b+size*16/180,size)
  c.save()
  c.transform(1,-.5,crossX,1-crossX/2,0,0)

  function street(axis,side,offset){
    // side указывает на дома. Другой тротуар идёт у рельсов.
    const first=Math.floor((x0-crossX*axis(x0)-offset-1100)/step)
    const last=Math.ceil((x0+w-crossX*axis(x0+w)-offset+1100)/step)
    const start=first*step+offset,end=last*step+offset
    const curb=(a,d)=>axis(a)+side*d
    ribbon(c,axis,start,end,side*38,side*980,walk)
    cobbles(c,axis,start,end,radius,paving,noise,x0,w)
    for(let k=1;k<=rows;k++)cobbles(c,a=>curb(a,block*k),start,end,minor,paving,noise,x0,w)
    sidewalk(c,axis,start,end,-side,walk)
    for(let i=first;i<last;i++){
      const a=i*step+offset,l=a+alley,r=a+step-alley
      const at=axis(a)
      if(a+step+crossX*at<x0-(side>0?1200:270)||a+crossX*at>x0+w+(side>0?270:1200))continue
      sidewalk(c,axis,l,r,side,walk)
      sideStreet(c,axis,a,side,910,paving)
      for(let k=1;k<=rows;k++){
        const other=u=>curb(u,block*k)
        for(const d of [-1,1]){
          ribbon(c,other,l,r,d*minor,d*(minor+4),'#7a5844')
          ribbon(c,other,l,r,d*(minor+3),d*(minor+7),'#ffebc5')
        }
      }
      drain(c,l+18,curb(l+18,39))
      // После высадки машина уезжает в квартал. Следующая прибывает
      // с дальнего конца переулка, не пересекая встречный поток проспекта.
      if(id===9&&i%2===0)sideStreets.push({
        a:a+side*12,b:curb(a+side*12,146),side,
        depart:1+noise(i,side+31)*12,arrive:52+noise(i,side+47)*24
      })
      const slots=id===7?2:3,spacing=(step-132)/slots
      for(let k=0;k<=rows;k++){
        for(let j=0;j<slots;j++){
          const u=a+66+spacing*(j+.5)
          const n=i*slots+j+k*5+(side>0?3:0)
          const index=houses[(n%houses.length+houses.length)%houses.length]
          const q=noise(Math.abs(n)+id,i+k)
          const size=(index===8?189:index===5?151:137)+q*(index===8?39:18)
          const v=curb(u+side*45,104+block*k)
          // Тенистый двор между домами. У набережной его место занимает склад.
          if((id===6&&j===1||q<.14&&id!==8)&&k<3){
            const mid=v+side*40
            bed(c,u,mid,76,49)
            place(0,u,mid+5,93)
            if(k===0)flowers(u+15,mid+12,43)
          }else{
            lot(put,index,u,v,size,'regions',side>0,spacing-6)
          }
        }
      }
      const mid=(l+r)/2
      if(id===6||id===9){
        bed(c,mid,curb(mid,64),id===6?82:40,18,axis)
        if(id===6)for(const d of [-25,0,25])flowers(mid+d,curb(mid+d,64),38)
        else place(2,mid,curb(mid,64)-1,61)
      }
      furniture.push({kind:'lamp',a:l+17,b:curb(l+17,54)})
      if(id!==8)furniture.push({kind:'bench',a:r-59,b:curb(r-59,56)})
      // От двери к витринам и за угол. При обходе дерева не выходим на мостовую.
      const foot=(u,d,wait=0)=>[u,curb(u,d),wait]
      const route=[foot(l+18,117,1),foot(l+18,100),foot(l+33,89),foot(mid,90),foot(r-44,90),
        foot(r-33,96,1.7),foot(mid,96),foot(l+35,96),foot(l+18,109)]
      pedestrians.push({move:promenade(route,16+noise(i,id)*6),offset:noise(i,21)*32,
        id:10+Math.abs(i+id)%5,size:35+noise(i,15)*4})
      if(side<0||id===9){
        const path=[foot(l+47,65,.75),foot(mid-56,62),foot(mid-47,79),foot(mid+46,79),
          foot(mid+55,64),foot(r-89,62,1),foot(mid+48,79),foot(mid-47,79),foot(mid-55,67)]
        pedestrians.push({move:promenade(path,17),offset:noise(i,6)*9,id:i%2===0?14:11,size:35})
      }
    }
  }
  const main=a=>boulevardAxis(id,a)
  street(main,-1,96)
  if(id===9||id===6)street(()=>road,1,12)
  // Площадь идёт от тротуара до перрона. Восточный павильон
  // и грузовой двор Ричмонда также стоят на мощении.
  const shift=id===7?100:0
  const left=54+shift,turn=id===8?547:455+shift,right=id===8?774:614+shift
  const top=back+99,join=id===8?-230:upper-134,bottom=id===8?-226:upper-45
  // Единая кладка на всей Г-образной площади. Шаг плит продолжает
  // тротуар, тёмный край проходит только по внешней границе.
  c.save()
  c.beginPath()
  c.rect(left,top,turn-left,join-top)
  c.rect(turn,top,right-turn,bottom-top)
  c.clip()
  c.fillStyle=walk;c.fillRect(left,top,right-left,bottom-top)
  c.fillStyle='#9a6f5275'
  for(let b=top;b<bottom;b+=24){
    c.fillRect(left,b,right-left,1.3)
    for(let a=17+((b-top)%48?16:0);a<right;a+=32)c.fillRect(a,b,1.2,24)
  }
  c.fillStyle='#7c6550'
  c.fillRect(left,join-2,turn-left,2)
  c.fillRect(turn,bottom-2,right-turn,2)
  c.restore()
  // Keep the approach on the open side of the relocated station.
  const plaza=shift+198
  pedestrians.push({id:14,size:40,offset:5,move:promenade([
    [96+plaza,back+70,.9],[146+plaza,back+70],[161+plaza,back+85],
    [161+plaza,back+105],[173+plaza,back+117,1.6],[149+plaza,back+118],
    [110+plaza,back+116],[96+plaza,back+102]
  ],20)})
  // Невысокая ограда и полоса посадок отделяют двор от тротуара.
  // Оставляем проём перед верхним грузовым двором.
  const begin=id===8?920:744
  const extent=Math.max(begin+24,Math.ceil((x0+w+650-begin)/24)*24+begin)
  for(const [lo,hi,color] of [[97,144,'#735d49'],[98,142,'#ecdaaf'],[102,139,'#809341'],[103,134,'#9ab952'],[104,109,'#c1ce68']]){
    ribbon(c,main,begin,extent,lo,hi,color)
  }
  for(let a=begin;a<extent;a+=72){
    const b=main(a)+141
    furniture.push({kind:'rail',a,b,end:main(a+72)+141})
    const mid=a+36
    if(noise(a,id)<.51)place(3,mid,main(mid)+122,36+noise(a,id+1)*14)
  }
  // На дорожках у путей есть скамьи и посадки. Низкая ограда отделяет
  // их от технической полосы, но не перекрывает вход к зданию.
  const avenueEnd=x0+w+600
  // У края кадра учитываем и смещение передней улицы в проекции,
  // и полный маршрут человека между двумя цветниками.
  const avenueStart=x0-crossX*road-440
  for(let i=Math.floor(avenueStart/216);i*216<avenueEnd;i++){
    const a=i*216+38
    const b=main(a)+68
    if(a>640||a< -70){
      bed(c,a,b,62,24,main)
      if(i%3===0)flowers(a,b,56)
      else place(2,a,b-1,70)
      furniture.push({kind:'lamp',a:a+58,b:main(a+58)+53})
      if(id===8)place(6,a+99,main(a+99)+61,50)
    }
    if(id===9||id===6){
      bed(c,a,road-76,99,32)
      if(id===6)for(const d of [-32,0,32])flowers(a+d,road-76,44)
      else place(0,a,road-70,79)
      furniture.push({kind:'lamp',a:a+70,b:road-66})
    }
    if(a>begin&&i%2===0){
      const path=[a,a+100,a+200,a+300,a+389].map(u=>[u,main(u)+92])
      path[0].push(.6)
      path.at(-1).push(1.2)
      pedestrians.push({id:11+Math.abs(i/2)%4,size:38,offset:noise(i,47)*41,
        move:promenade([...path,...path.slice(1,-1).reverse()],19)})
    }
    if((id===9||id===6)&&i%2!==0){
      pedestrians.push({id:11+Math.abs((i+1)/2)%4,size:37,offset:noise(i,12)*27,
        move:promenade([[a-30,road-53,.7],[a+338,road-53,1.7]],20)})
    }
  }
  // Движение улицы за вокзалом и встречный поток на переднем плане.
  if(id===9){
    lanes.push({axis:main,dir:'SW',lane:-22,speed:53,period:490,offset:165},
      {axis:main,dir:'NE',lane:22,speed:46,period:605,offset:54},
      {axis:()=>road,dir:'NE',lane:22,speed:49,period:660,offset:110},
      {axis:()=>road,dir:'SW',lane:-22,speed:42,period:735,offset:393,vehicle:9})
  }else lanes.push({axis:main,dir:'SW',lane:0,speed:id===8?38:24,period:625,offset:227,vehicle:id===8?9:8})
  c.restore()
  if(id===7||id===8)waterfront(site,pedestrians)
  return {pedestrians,furniture,lanes,sideStreets}
}
