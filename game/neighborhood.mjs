import {crossX,project} from './railway.mjs'
import {village} from './villages.mjs'
import {cityBlocks} from './streets.mjs'
import {drawRiver,riverOffset} from './river.mjs'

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
    rect(0,3,w+4,depth+6,'#56351c90')
    rect(0,0,w,depth,'#8e572c')
    for(let u=6;u<w;u+=12){
      rect(u-w/2,0,11,depth,u%24===6?'#d89650':'#e5ac67')
      rect(u-w/2-4,0,1.5,depth,'#ffcf87')
    }
    for(const v of [-1,1])rect(0,v*(depth/2-3),w,4,'#a86633')
  })
}

function timber(c,x,b){
  // Три ряда пиломатериалов на двух подкладках.
  plot(c,x,b,rect=>{
    rect(3,5,115,54,'#46271364')
    for(const u of [-37,37])rect(u,0,9,56,'#6a4026')
    for(const v of [13,5,-3]){
      rect(0,v,110,34,'#9b4f21')
      rect(-4,v-4,110,34,'#f4ad50')
      rect(-4,v-5,110,30,'#cc7932')
    }
    for(const v of [-23,-15,-7,1])rect(-4,v,110,7,'#f6c47b')
    for(const u of [-36,29])rect(u,-10,4,34,'#705038')
  })
}

function street(c,left,right,road,id,band){
  const paved=id>=6
  const colors=paved?['#766653','#ede0c7','#ab9784']:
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
          rect(u,v,2+seed*4,2,'#74493040')
          rect(u,v-1,1+seed*3,1,'#fff6c98d')
        }
        if(seed>.68)for(const v of [-11,11])rect(7,v,13+seed*18,1.6,'#87664849')
      })
    }
  }
}

export function neighborhood(c,art,s,upper,lower,x0,w,y0,h){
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
  if(river)drawRiver(c,x0,x0+w,waterline,id)
  if(traffic&&id!==6&&id!==9)street(c,x0,x0+w,road,id,band)
  const site={c,s,upper,lower,x0,w,road,waterline,each,put,region,noise,plot,pasture,wharf,timber}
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
  if(id===4||id===3)each(253,(x,i)=>{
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
  c.restore()
  return {road,waterline,objects,put,...town}
}
