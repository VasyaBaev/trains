import {crossX,crossSlope,project} from './railway.mjs'

// Опорные точки стен на исходных ячейках 376 × 376. Для открытого навеса
// Сакраменто берём подошвы колонн, в Дуранго — стены по сторонам эркера.
// Ближний угол, левый край торца, правый конец длинного фасада.
const survey=[
  [136,352,10,306,354,256],
  [144,350,5,313,367,237],
  [86,339,1,314,344,270],
  [153,323,10,300,368,211],
  [140,313,26,282,342,236],
  [112,321,42,299,325,246],
  [119,352,2,306,374,260],
  [55,313,1,298,365,205],
  [77,350,3,325,366,269],
  [95,318,1,281,375,226]
]

export function walls(id){
  const [u,v,x0,y0,x1,y1]=survey[id]
  const left=u-x0,right=x1-u
  return {u,v,x0,y0,x1,y1,left,right,
    side:crossSlope-(v-y0)/left,face:-.5-(y1-v)/right}
}

// Верхняя площадка составляет одно целое с настилом для пассажиров.
// За всеми четырьмя углами здания остаётся видимая полоса пола.
export function stationSite(rail,deck){
  const index=rail.s.id,size=index>5?263:235
  const {u,v,left,right}=walls(index)
  const scale=size/376
  const setback=index>=6&&index!==8?61:25
  const a=deck.end-setback-right*scale,b=deck.outer-88
  const [x,y]=project(a,b)
  return {
    hall:{name:'stations',index,size,x:x+(188-u)*scale,y,anchor:v/376},
    apron:{start:a-17,end:a+right*scale+16,inner:b-left*scale/crossX-18,outer:deck.inner}
  }
}

// Сдвиг по вертикали меняется вдоль каждой стены. Окна, башни и двери
// остаются вертикальными, ширина здания и высота каждой колонны сохраняются.
const facades=new WeakMap()
export function drawStation(c,img,index,x,y,size,anchor){
  if(!facades.has(img))facades.set(img,new Map())
  const cache=facades.get(img)
  const pad=74
  if(!cache.has(index)){
    const {u,side,face}=walls(index)
    const surface=document.createElement('canvas')
    surface.width=376;surface.height=376+pad*2
    const g=surface.getContext('2d')
    const sx=index%2*376,sy=Math.floor(index/2)*376
    for(const [start,width,slope] of [[0,u,side],[u,376-u,face]]){
      g.setTransform(1,slope,0,1,0,pad-u*slope)
      g.drawImage(img,sx+start,sy,width,376,start,0,width,376)
    }
    cache.set(index,surface)
  }
  const extra=pad*size/376
  c.drawImage(cache.get(index),x-size/2,y-size*anchor-extra,size,size+2*extra)
}

export function drawForecourt(c,deck,apron,id){
  const stone=id>=6
  const [rim,ground,light,grain]=stone?['#766453','#dbcfb8','#fff7df','#ab9e8a']:
    id===3?['#7f4829','#dc9963','#ffc187','#a05d36']:['#995c32','#e6be84','#ffda99','#b38551']
  const patch=({start,end,inner,outer},lift)=>{
    c.save()
    c.transform(1,-.5,crossX,1-crossX/2,0,lift)
    const w=end-start,d=outer-inner
    c.fillStyle=lift?rim:ground
    c.fillRect(start,inner,w,d)
    if(!lift){
      c.beginPath();c.rect(start,inner,w,d);c.clip()
      const step=stone?38:13
      const repeat=stone?32:d
      for(let r=0;r<d;r+=repeat){
        const offset=stone&&r%64?step/2:0
        for(let a=deck.start+offset-step;a<end;a+=step){
          if(a<start)continue
          c.fillStyle=grain;c.fillRect(a,inner+r,1.15,repeat)
          c.fillStyle=light;c.fillRect(a+1.15,inner+r,.88,repeat)
        }
        if(stone){
          c.fillStyle=grain;c.fillRect(start,inner+r,w,1.3)
          c.fillStyle=light;c.fillRect(start,inner+r+1.3,w,.9)
        }
      }
      c.fillStyle=light;c.fillRect(start,outer-2.4,w,2.4)
    }
    c.restore()
  }
  for(const lift of [5,0]){
    patch({...apron,outer:apron.outer+1},lift)
    patch(deck,lift)
  }
}
