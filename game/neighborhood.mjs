import {crossX,project} from './railway.mjs'
import {snowBase,snowRoads} from './drifts.mjs'
import {village} from './villages.mjs'
import {cityBlocks} from './streets.mjs'
import {drawRiver,riverOffset,bankAt} from './river.mjs'

// Порядок станций совпадает с campaign. В сельской местности сквозь оттенок
// просвечивает трава. Последнее число задаёт положение улицы или русла.
const districts=[
  ['#38883b3a',true, 'horse',false,true, 122], // Элликотт-Миллс
  ['#a9aa313d',false,'horse',true, true, 128], // Хановер-Джанкшен
  ['#396c4273',true, null,   true, true,  20], // Пойнт-оф-Рокс
  ['#e2af65ee',false,'horse',true, true, 134], // Сакраменто
  ['#96704191',true, null,   false,true,  36], // Дуранго
  ['#5688525e',false,'horse',true, true, 132], // Холли
  ['#bf9e79',false,'horse',false,false,142], // Сент-Луис
  ['#94a59d',true, null,   false,false, 51], // Бостон
  ['#b78b51af',true, 'truck',true, false,92], // Ричмонд
  ['#a1aaa6',false,'truck',false,false,150]  // Нью-Йорк
]

export function surroundings(id){
  const [,river,traffic,poles,water]=districts[id]
  return {river,traffic,poles,water}
}

// Все номера участков привязаны к макету, в том числе за левым краем станции.
function noise(i,j){
  const n=Math.sin(i*321.38+j*47.91)*4792.3
  return n-Math.floor(n)
}

// Локальная разметка двора. Центр задаётся проекцией x и расстоянием b
// от оси путей. Обе стороны прямоугольников идут вдоль осей макета.
function plot(c,x,b,paint){
  c.save()
  c.transform(1,-.5,crossX,1-crossX/2,x,b-x/2)
  paint((u,v,w,h,color)=>{
    c.fillStyle=color
    c.fillRect(u-w/2,v-h/2,w,h)
  })
  c.restore()
}

function pasture(c,x,b,i){
  const crop=i%3===0
  plot(c,x,b,rect=>{
    rect(0,0,187,116,'#80542c61')
    rect(0,0,182,110,crop?'#b17836':'#729238')
    for(let u=-84;u<=84;u+=12){
      rect(u,0,6,106,crop?'#edb64d':'#98b833')
      rect(u+1,-1,2,101,crop?'#ffda73':'#bccd48')
    }
    rect(0,59,187,5,'#ffe8ae60')
  })
  // Две жерди по краю поля, разрыв у ворот.
  const a=x-crossX*b
  c.save()
  for(const u of [-89,-54,-19,16,51,86]){
    const [px,py]=project(a+u,b-55)
    if(u!==86 && u!==-19){
      for(const lift of [6,12]){
        c.beginPath()
        c.moveTo(px,py-lift)
        c.lineTo(px+35,py-lift-17.5)
        c.strokeStyle='#80522d';c.lineWidth=4;c.stroke()
        c.strokeStyle='#f8c279';c.lineWidth=2;c.stroke()
      }
    }
    c.fillStyle='#784421';c.fillRect(px-2,py-15,4,15)
    c.fillStyle='#ffe09a';c.fillRect(px-2,py-16,4,2)
  }
  c.restore()
}

function wharf(c,x,b,w,depth){
  plot(c,x,b,rect=>{
    rect(0,3,w,depth+6,'#56351c90')
    rect(0,0,w,depth,'#8e572c')
    // Целое число досок между торцевыми планками, в том числе на
    // коротких секциях у проездов. За пределы настила не выступает край.
    const count=Math.max(1,Math.round((w-6)/12)),pitch=(w-6)/count
    for(let i=0;i<count;i++){
      const u=3+(i+.5)*pitch-w/2
      rect(u,0,pitch-1,depth,i%2===0?'#d89650':'#e5ac67')
      rect(u-pitch/2+2,0,1.5,depth,'#ffcf87')
    }
    for(const v of [-1,1]){
      rect(0,v*(depth/2-3),w,4,'#a86633')
      rect(v*(w/2-2),0,2,depth-2,'#bb7941')
    }
  })
}

function timber(c,x,b){
  // Брус лежит вдоль путей. Верх, ближний борт и спил видны в трёх
  // плоскостях. Высота поднимает каждую из них строго по вертикали.
  const side=(u,v,h,end,paint)=>{
    const [dx,dy]=project(u,v)
    c.save()
    c.transform(end?crossX:1,end?1-crossX/2:-.5,0,1,x+dx,b-x/2+dy-h)
    paint((a,y,w,d,color)=>{
      c.fillStyle=color
      c.fillRect(a,y,w,d)
    })
    c.restore()
  }
  plot(c,x,b,rect=>{
    rect(4,6,110,50,'#5f371f42')
    rect(1,2,106,45,'#4a251378')
    for(const u of [-36,36])rect(u,1,13,61,'#42271599')
  })
  for(const u of [-36,36]){
    plot(c,x,b-7,rect=>rect(u,0,10,56,'#d38742'))
    side(u-5,-28,7,true,rect=>{
      rect(0,0,56,7,'#65341c')
      rect(1,1,54,4,'#994c28')
    })
    side(u-5,28,7,false,rect=>{
      rect(0,0,10,7,'#61331e')
      rect(1,1,8,5,'#c8803e')
    })
  }
  // Смещение торцов оставляет видимой кромку нижней доски.
  for(let row=0;row<3;row++){
    const h=15+8*row
    for(let i=0;i<4;i++){
      const v=i*11-22,u=-53+(row*3+i*2)%5
      plot(c,x,b-h,rect=>{
        rect(u+51,v+5.5,102,11,'#94431e')
        rect(u+51,v+5.5,101,10,i%2?'#f8b654':'#ffca71')
        rect(u+51,v+1,101,1,'#ffe7a0')
        rect(u+1,v+5.5,1,10,'#ffdf88')
        if(row===2){
          rect(8-i*5,v+5,22+i*3,.85,'#c4733266')
          rect(-11+i*6,v+7,15,.9,'#fff1b88c')
        }
      })
      side(u,v,h,true,rect=>{
        rect(0,0,11,8,'#793714')
        rect(.55,.45,10,6.8,(row+i)%2?'#f6a548':'#f9b856')
        rect(.6,.45,9.9,1,'#ffe089')
        const turn=(i+row*3)*1.7
        c.beginPath()
        c.ellipse(5+(i%2),4.2,2.8,1.7,0,turn,turn+4.4)
        c.strokeStyle='#b4532199'
        c.lineWidth=.85
        c.stroke()
      })
      side(u,v+11,h,false,rect=>{
        // У внутренних брусьев виден только выступающий край спила.
        const length=i===3?102:6
        rect(0,0,length,8,'#773114')
        rect(1,.4,length-2,6.6,row%2?'#cd6327':'#dc772e')
        rect(1,.4,length-2,1,'#ffbc54')
        if(i===3)rect(34+row*7,4,27,1,'#a43f1b80')
      })
    }
  }
  for(const u of [-31,31]){
    plot(c,x,b-31,rect=>{
      rect(u,0,4.5,44,'#402e21')
      rect(u-.5,0,2.5,44,'#826555')
    })
    side(u-2.25,22,31,false,rect=>{
      rect(0,0,4.5,24,'#39231c')
      rect(.5,0,2.5,24,'#704736')
      rect(-1,8,6.5,6,'#5e3016')
      rect(-.5,8,5.5,4.8,'#f8ba56')
      rect(.6,9,3.3,2.8,'#754022')
    })
  }
}

function street(c,left,right,road,id,band,snow){
  const paved=id>=6
  const colors=snow?['#e1e6ef','#fbfbff','#d4ddeb']:paved?['#766653','#ede0c7','#ab9784']:
    ['#b99951','#ffe29e',id===3?'#ce8951':'#eaca85']
  const width=paved?44:35
  for(const [i,color] of colors.entries())band(road,width-[0,3,9][i],color)
  for(let i=Math.floor((left-96)/39);i<=(right+96)/39;i++){
    const x=i*39
    if(paved){
      plot(c,x,road,rect=>{
        for(let row=0;row<6;row++){
          const v=-27.5+row*11
          rect(row%2*19.5,v,37.5,9.5,noise(i,row)>.5?'#fff8e11d':'#422e2f1a')
        }
        for(const v of [-38,38])rect(0,v,2,5,'#5b382d54')
      })
    }else{
      const seed=noise(i,6)
      plot(c,x,road,rect=>{
        for(let k=0;k<5;k++){
          const v=(noise(i,k)-.5)*57,u=seed*27-k*5
          rect(u,v,2+seed*4,2,snow?'#6c82a139':'#74493040')
          rect(u,v-1,1+seed*3,1,'#fff6c98d')
        }
        if(seed>.68)for(const v of [-11,11])rect(7,v,13+seed*18,1.6,snow?'#62708b46':'#87664849')
      })
    }
  }
}

export function neighborhood(c,art,s,upper,lower,x0,w,y0,h,winter=false){
  const {id}=s
  const [tint,river,traffic,,,setback]=districts[id]
  const road=lower+setback
  // В городе вдоль насыпи оставляем проход для грузовиков. Русло со
  // своими причалами, судами и волнами приближаем независимо от улицы.
  const waterline=road-({0:43,2:29,7:80,8:80}[id]??0)
  const objects=[]
  const put=(index,x,v,size,name='town')=>objects.push({index,x,y:v-x/2,size,name})
  const region=(i,x,b,size)=>put(i,x,b,size,'regions')
  const each=(step,visit)=>{
    for(let i=Math.floor((x0-340)/step);i*step<x0+w+340;i++)visit(i*step,i)
  }
  const band=(b,r,color)=>plot(c,x0+w/2,b,rect=>rect(0,0,w+2*crossX*r+8,2*r,color))
  c.save()
  if(id<6||id===8){
    c.fillStyle=c.createPattern(art.grass,'repeat')
    c.fillRect(x0-2,y0,w+5,h*2)
  }
  c.fillStyle=tint
  c.fillRect(x0-2,y0,w+5,h*2)
  if(winter)snowBase(c,art,x0,w,y0,h)
  // Близкие оттенки плит и песчаных пятен оставляют силуэт рельсов читаемым.
  if(id===3||id>=6)each(100,(x,i)=>{
    const paved=id>=6
    for(let row=paved?-6:-12;row<(paved?10:15);row++){
      const b=row*61
      const seed=noise(i,row+id)
      plot(c,x+row%2*50,b,rect=>{
        if(paved){
          rect(0,0,98,59,seed>.5?'#fff9e910':'#5838280b')
          rect(0,-29,98,1.5,'#fff1cc32')
          if(seed>.58)for(let n=0;n<4;n++){
            const dx=(noise(i+n,row)-.5)*48,dy=(noise(i,row+n)-.5)*34
            rect(dx,dy,2+n,2,'#50443429')
            rect(dx,dy-1,1+n,1,'#fff1b980')
          }
        }else{
          for(let n=0;n<4;n++){
            const v=noise(i+n,row)*51
            rect(v-22,v,5+seed*12,2+n,'#87532c19')
            rect(v-23,v-1,4+seed*10,1+n,'#ffedb039')
          }
        }
      })
    }
  })
  if(river)drawRiver(c,x0,x0+w,waterline,id,winter?art['winter-ice']:null)
  if(traffic&&id!==6&&id!==9)street(c,x0,x0+w,road,id,band,winter)
  const snow=winter?parts=>snowRoads(c,art,parts,traffic?road:null,noise):null
  const site={c,s,snow,upper,lower,x0,w,road,waterline,each,put,region,noise,plot,pasture,wharf,timber}
  const town=id<6?{pedestrians:village(site),furniture:[],lanes:[]}:cityBlocks(site)

  // У берега размещаем объекты по реальной линии воды. Участки у стрелок
  // остаются открытыми даже на станциях без параллельной улицы.
  if(river&&id<6){
    each(95,(x,i)=>{
      const bank=waterline+200+riverOffset(x,id,-1)
      const far=waterline+380+riverOffset(x,id,1)
      const seed=noise(i,id)
      if(id===0&&i%8===5){
        region(0,x,bank-19,128)
      }else if(id===4||id===2){
        if(seed<.31)return
        const at=x+(noise(i,15)-.5)*34
        const edge=waterline+200+Math.min(riverOffset(at,id,-1),riverOffset(at+31,id,-1))-32-noise(i,16)*38
        if(seed>.73&&noise(i-1,id)<.73)region(4,at,edge,(id===4?94:82)+noise(i,13)*23)
        else put(id===4?1:0,at,edge,53+noise(i,12)*40)
      }else if(seed>.34)put(i%2===0?2:1,x,bank-39,81+seed*36)
      if(i%2===0){
        if(id===4){
          if(noise(i,20)>.47)region(4,x,far+132+noise(i,17)*60,112+seed*53)
          else put(1,x,far+120+noise(i,18)*30,108+seed*36)
        }
        else put(i%4===0?1:0,x,far+126,134)
      }
    })
  }

  if(id===0||id===1||id===2||id===5)each(274,x=>put(3,x+17,lower+86,42))
  // Россыпи у отдельных выходов породы. Координаты привязаны к участку
  // макета, а не к краю камеры или равноудалённым поперечным сечениям.
  if(!winter&&(id===4||id===3))each(253,(x,i)=>{
    if(noise(i,id+45)<.39)return
    const start=x+noise(i,47)*144
    const depth=lower+61+noise(i,49)*(id===4?62:19)
    const count=3+Math.floor(noise(i,51)*5)
    for(let k=0;k<count;k++){
      const u=start+(noise(i,k+52)-.5)*85,v=depth+(noise(i,k+65)-.5)*29
      const d=2+noise(i,73+k)**2*4
      c.beginPath()
      c.ellipse(u,v-u/2,d*1.26,d*.69,-.18,0,Math.PI*2)
      c.fillStyle='#77492183';c.fill()
      c.beginPath()
      c.ellipse(u-.4,v-u/2-d*.28,d,d*.61,-.12,0,Math.PI*2)
      c.fillStyle=noise(k,i)>.45?'#c59551':'#d9b675';c.fill()
    }
  })
  if(winter&&river){
    // Reserve both banks for the full footprint, including the bend upstream
    // and downstream of the root. The mill is deliberately on the bank.
    for(let i=objects.length-1;i>=0;i--){
      const {name,index,x,y,size}=objects[i]
      if(!(name==='town'&&index<=3||name==='regions'&&index===4))continue
      const b=y+x*.5,a=x-crossX*b,r=size*.23
      if([a-r,a,a+r].some(u=>b+r>bankAt(u,waterline,id,-1)&&b-r<bankAt(u,waterline,id,1)))objects.splice(i,1)
    }
  }
  c.restore()
  return {road,waterline,objects,put,...town}
}
