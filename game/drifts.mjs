import {crossX,crossSlope,project} from './railway.mjs'
import {platform} from './platforms.mjs'

// The two painted tiles have different snow fields. Feather the outer few pixels
// into the same white ground on all four edges. World coordinates keep the pattern
// fixed as the buffered layer scrolls.
const cache=new WeakMap()
export function snowBase(c,art,x0,w,y0,h){
  const img=art.snow,d=img.height
  if(!cache.has(img)){
    const tiles=[0,1].map(index=>{
      const tile=c.canvas.ownerDocument.createElement('canvas')
      tile.width=tile.height=d
      const g=tile.getContext('2d')
      g.drawImage(img,index*d,0,d,d,0,0,d,d)
      g.globalCompositeOperation='destination-in'
      for(const [x,y] of [[d,0],[0,d]]){
        const grad=g.createLinearGradient(0,0,x,y)
        for(const stop of [0,.066,.934,1])grad.addColorStop(stop,stop===0||stop===1?'#fff0':'#fff')
        g.fillStyle=grad;g.fillRect(0,0,d,d)
      }
      return tile
    })
    cache.set(img,tiles)
  }
  c.fillStyle='#fdfcff';c.fillRect(x0-3,y0,w+8,h*2)
  for(let i=Math.floor((x0-4)/d);i*d<x0+w+6;i++){
    for(let j=Math.floor(y0/d);j*d<y0+h*2;j++){
      const index=((i*13+j*37)^((i-j)*23>>3))&1
      c.drawImage(cache.get(img)[index],i*d,j*d)
    }
  }
}

// Endpoints of the long axis of the footprint on each source cell.
// The first three go along the rail, the next three across it.
// Round mounds, meltwater and the snowman do not need an axis correction.
export const rims=[
  [93,317,349,175],[81,326,328,159],[65,328,324,153],
  [91,160,315,280],[73,149,327,286],[53,149,343,293]
]
export function bankShear(i){
  if(!rims[i])return 0
  const [x,y,u,v]=rims[i]
  return (i<3?-.5:crossSlope)-(v-y)/(u-x)
}

export function drift(c,art,index,a,b,width,lift=0){
  const img=art['winter-drifts'],d=img.width/3
  const [x,y]=project(a,b)
  c.save();c.transform(1,bankShear(index),0,1,x,y-lift)
  c.drawImage(img,index%3*d,Math.floor(index/3)*d,d,d,-width*.5,-width*.61,width,width)
  c.restore()
}

// A clear walking strip separates the snow heaped at the edges from the doors.
export function snowDeck(c,art,rail,deck,apron){
  const {start,end,inner,outer}=deck
  for(const [index,a,b,width] of [
    [4,start+2,inner+39,70],[6,start+10,inner+12,30],[2,start+57,outer-2,56],
    [1,end-48,outer-3,42],[0,start+126,inner+2,44],[3,end-3,inner+24,43],
    [5,apron.start+3,apron.inner+34,65],[0,apron.start+22,apron.outer-2,38],
    [1,end+48,outer+5,68],[7,start-39,inner+33,32]
  ])drift(c,art,index,a,b,width)
  for(let n=2;n<=(rail.j.В?3:2);n++){
    const p=platform(rail,n)
    drift(c,art,n-1,p.end-20,p.inner,24,p.z)
    drift(c,art,3,p.end-2,p.outer-13,25,p.z)
  }
}

export function snowRoads(c,art,parts,road,noise){
  for(const [a,b,w,d] of parts){
    if(d<20||w<20)continue
    const n=noise(a,b)
    if(w>d&&w>57){
      const size=Math.min(w*.4,61)
      drift(c,art,n<.5?1:2,a+w*(.25+n*.49),b+1,size)
    }else if(d>=w&&d>45){
      drift(c,art,n<.5?3:4,a+1,b+d*.41,Math.min(47,d*.52*crossX))
    }
    if(w>80&&d>44)drift(c,art,6,a+w-12,b+d-5,19)
  }
  if(!road)return
  for(const [a,b,w,d] of parts){
    if(w>60||b+d<road-38)continue
    drift(c,art,0,a+w+23,road-31,38)
  }
}
