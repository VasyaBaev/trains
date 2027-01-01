import {drawCrew,crewStroke} from './rowing.mjs'
import {support} from './depth.mjs'
import {channelPose} from './river.mjs'
import {drawSteam} from './steam.mjs'

// Ватерлиния и устье трубы заданы в координатах листа. Единый масштаб
// на обе оси сохраняет форму борта. Сечение опоры — в единицах макета.
const hulls={
  liner: {cell:[0,0,249,261],      keel:[129,209],scale:.52,half:51,beam:16,slope:.435,curve:.26,stack:[138,33]},
  barge: {cell:[250,0,262,261],    keel:[382,176],scale:.43,half:45,beam:13,slope:.593},
  cutter:{cell:[0,262,245,250],    keel:[132,395],scale:.35,half:33,beam:10,slope:.68,curve:.42,stack:[139,292]},
  raft:  {cell:[0,192,256,192], keel:[128,299],scale:.34,half:34,beam:11,slope:.58,crew:true},
  launch:{cell:[0,0,224,224],      keel:[112,146],scale:.36,half:34,beam:10,slope:.55,stack:[114,41]},
  skiff: {cell:[0,0,256,192],   keel:[128,119],scale:.30,half:29,beam:9,slope:.53,curve:.58,crew:true}
}

// Суда на одной полосе следуют с постоянным интервалом. На второй полосе
// городских рек катер идёт носом вверх по течению и оставляет след позади.
const routes={
  0:[{start:686,step:313,speed:-17,lane:-11,kinds:['raft','skiff','barge']}],
  2:[{start:1110,step:395,speed:-22,lane:-16,kinds:['barge','launch']}],
  4:[{start:1960,step:421,speed:-19,lane:-10,kinds:['skiff','raft']}],
  7:[{start:2060,step:458,speed:-25,lane:-27,kinds:['liner','launch']},
     {start:1840,step:755,speed:38,lane:24,kinds:['cutter']}],
  8:[{start:2220,step:396,speed:-19,lane:-27,kinds:['barge','liner']},
     {start:2080,step:695,speed:34,lane:24,kinds:['cutter']}]
}

export function vessels(id,river,center,width,time,reduced=false){
  const boats=[]
  const left=center-width/2-175,right=center+width/2+175
  const t=reduced?0:time
  for(const {start,step,speed,lane,kinds} of routes[id]??[]){
    const origin=start+speed*t
    for(let i=Math.ceil((left-origin)/step);origin+i*step<right;i++){
      const u=origin+i*step
      const kind=kinds[(i%kinds.length+kinds.length)%kinds.length]
      const hull=hulls[kind]
      const curve=hull.curve??.38
      const pose=at=>channelPose(at,river,id,lane,curve)
      const bob=at=>.62*Math.sin(at*3.1+i)+.23*Math.sin(at*4.9+i)
      boats.push({kind,hull,u,speed,t,pose,bob,...pose(u)})
    }
  }
  return boats
}

// Затухающий след за прежними положениями кормы. При встречном движении
// меняется знак продольного смещения, без зеркального отражения спрайта.
function wake(c,{hull,u,speed,t,pose}){
  const behind=-Math.sign(speed)
  const last={}
  c.lineCap='round'
  for(let i=0;i<=10;i++){
    const p=pose(u-i*speed*.19)
    const cos=Math.cos(p.angle),sin=Math.sin(p.angle)
    const gap=hull.beam*.50+i*.53+.74*Math.sin(i*.77-t*3)
    for(const side of [-1,1]){
      const x=p.x+behind*hull.half*cos-side*gap*sin
      const y=p.y+behind*hull.half*sin+side*gap*cos
      if(i){
        c.beginPath()
        c.moveTo(...last[side])
        c.lineTo(x,y)
        c.lineWidth=1.85-.12*i
        c.strokeStyle='rgba(223,255,239,'+(.68-.061*i)+')'
        c.stroke()
      }
      last[side]=[x,y]
    }
  }
}

export function drawVessels(c,art,river,id,center,width,time,reduced,enqueue=(_,draw)=>draw()){
  for(const boat of vessels(id,river,center,width,time,reduced)){
    const {kind,hull,u,speed,t,pose,bob,x,y,angle,heading}=boat
    const {cell,keel,scale,half,beam,slope,stack}=hull
    const [sx,sy,w,h]=cell
    const img=hull.crew?art.hulls:art[kind]??art.flotilla
    const supportHeight=(keel[1]-sy)*scale
    enqueue(support([x,y],half,beam,supportHeight,heading),()=>{
      c.save()
      if(!reduced)wake(c,boat)
      c.fillStyle='#07565d72'
      c.beginPath()
      c.ellipse(x+1,y+1,half*1.09,beam*.95,angle,0,Math.PI*2)
      c.fill()
      const action=hull.crew&&crewStroke(c,boat,reduced)
      c.translate(x,y+bob(t))
      c.rotate(angle+Math.atan(slope))
      c.drawImage(img,...cell,(sx-keel[0])*scale,(sy-keel[1])*scale,w*scale,h*scale)
      if(action)drawCrew(c,art,boat,action,reduced)
      c.restore()
      if(stack&&!reduced)drawSteam(c,age=>{
        const p=pose(u-speed*age)
        const a=p.angle+Math.atan(slope)
        const dx=(stack[0]-keel[0])*scale,dy=(stack[1]-keel[1])*scale
        return [p.x+dx*Math.cos(a)-dy*Math.sin(a),p.y+bob(t-age)+dx*Math.sin(a)+dy*Math.cos(a)]
      },t,half*1.06,id+1,false)
    })
  }
}
