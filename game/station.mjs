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

// Размер ячейки и три замера линии цоколя на каждом листе. Отдельно
// измеряем деревянное крыльцо лавки и торцы городских кварталов.
const buildings={
  'winter-objects':[418,{
    0:[135,397,28,356,386,306],
    1:[144,375,25,341,408,296],
    2:[125,371,23,348,407,265]
  }],
  'winter-forest':[640,{3:[205,611,32,498,601,401]}],
  stations:[376,survey],
  town:[180,{5:[100,177,10,149,169,146]}],
  regions:[220,{
    0:[94,198,15,170,197,155],
    1:[129,203,7,176,209,162],
    3:[83,193,3,165,217,152],
    5:[96,195,2,172,216,148],
    6:[75,217,9,198,206,168],
    7:[98,218,6,201,212,176],
    8:[136,218,40,206,181,188]
  }],
  depot:[320,[
    [199,299,65,258,318,209],
    [170,292,40,244,301,151],
    [102,311,10,270,305,198]
  ]]
}

function measure(d,[u,v,x0,y0,x1,y1]){
  const left=u-x0,right=x1-u
  const side=crossSlope-(v-y0)/left,face=-.5-(y1-v)/right
  const pad=Math.ceil(Math.max(Math.abs(u*side),Math.abs((d-u)*face)))+2
  return {d,u,v,x0,y0,x1,y1,left,right,side,face,pad}
}
const surveyed=Object.fromEntries(Object.entries(buildings).map(([sheet,[d,rows]])=>
  [sheet,Object.fromEntries(Object.entries(rows).map(([i,row])=>[i,measure(d,row)]))]))
export const facade=(sheet,index)=>surveyed[sheet]?.[index]
export const walls=id=>facade('stations',id)

// Position along the track-facing wall. Sacramento has an open bay,
// New York a portico. The two snowy depots use different doorways.
const entryFraction=[.59,.50,.54,.39,.50,.54,.50,.48,.56,.54]
const snowyEntry=[.485,.52,.75]

// Верхняя площадка составляет одно целое с настилом для пассажиров.
// За всеми четырьмя углами здания остаётся видимая полоса пола.
export function stationSite(rail,deck,snow=false){
  const id=rail.s.id,size=snow&&rail.s.winter?254:id>5?263:235
  const name=snow?'winter-objects':'stations'
  const index=snow?(rail.s.winter?0:id===0?1:2):id
  const {d,u,v,left,right}=facade(name,index)
  const scale=size/d
  const a=rail.stop(1)+(rail.s.winter?69:id>=6?66:62),b=deck.outer-88
  const door=(snow?snowyEntry:entryFraction)[index]
  const second=!snow&&id===7?.08*right*scale:0
  const [x,y]=project(a,b)
  return {
    entrance:{a:a+right*scale*door,b:b+6,second},
    hall:{name,index,size,x:x+(d/2-u)*scale,y,anchor:v/d},
    apron:{start:a-17,end:a+right*scale+16,inner:b-left*scale/crossX-18,outer:deck.inner}
  }
}

// Сдвиг по вертикали меняется вдоль каждой стены. Окна, башни и двери
// остаются вертикальными, ширина здания и высота каждой колонны сохраняются.
const facades=new WeakMap()
export function drawFacade(c,img,index,x,y,size,anchor,n,{d,pad,u,side,face}){
  if(!facades.has(img))facades.set(img,new Map())
  const cache=facades.get(img)
  if(!cache.has(index)){
    const surface=c.canvas.ownerDocument.createElement('canvas')
    surface.width=d;surface.height=d+pad*2
    const g=surface.getContext('2d')
    const sx=index%n*d,sy=Math.floor(index/n)*d
    for(const [start,width,slope] of [[0,u,side],[u,d-u,face]]){
      g.setTransform(1,slope,0,1,0,pad-u*slope)
      g.drawImage(img,sx+start,sy,width,d,start,0,width,d)
    }
    cache.set(index,surface)
  }
  const extra=pad*size/d
  c.drawImage(cache.get(index),x-size/2,y-size*anchor-extra,size,size+2*extra)
}

export function drawForecourt(c,deck,apron,id,snow=false){
  const stone=id>=6
  const [rim,ground,light,grain]=snow?['#71616a','#ceb39e','#f6e4d3','#a78776']:stone?['#766453','#dbcfb8','#fff7df','#ab9e8a']:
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
