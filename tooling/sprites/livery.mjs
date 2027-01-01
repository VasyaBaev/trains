import {local} from '../../game/consist.mjs'
import {chimney} from '../../game/livery.mjs'
import {driver,cab} from './driver.mjs'
import {print,section,panel} from './parts.mjs'

const ink='#52291e',gold='#efa637',brass='#a95817',glint='#ffe691'
const boiler=['#0a885c','#198449','#3d3535','#1e55b4','#c9331b','#413a39','#076749','#234178']
const coach=['#bd6929','#e7a21e','#ba3621','#194282','#0b664c','#d78821','#fbe0ab','#99292b']
const round=Math.PI*2

function path(c,points,fill,outline=ink,width=1){
  c.beginPath()
  for(const point of points)c.lineTo(...point)
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(outline){c.strokeStyle=outline;c.lineWidth=width;c.stroke()}
}

function tint(col,to,f){
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
  const a=rgb(col),b=rgb(to)
  return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*f).toString(16).padStart(2,'0')).join('')
}

// Полутон краски переходит от её собственного затенённого цвета к светлому.
// Направление задают два центра граней, чтобы не появлялась диагональная полоса.
function paint(c,a,b,col){
  const g=c.createLinearGradient(...a,...b)
  g.addColorStop(0,tint(col,'#452018',.36))
  g.addColorStop(.43,col)
  g.addColorStop(1,tint(col,'#ffde99',.16))
  return g
}

export function paintBody(c,art,part){
  const {kind,id,phase,scale,west}=part
  const p=local(phase,scale)
  const {dx,dy,face}=section(phase,p)
  const engine=kind==='engine',tender=kind==='tender'
  const sign=west?-1:1,body=boiler[id]
  c.lineJoin='round';c.lineCap='round'
  const stroke=(a,b,col=gold,w=1)=>path(c,[p(...a),p(...b)],null,col,w)
  const pipe=(a,b,w=2)=>{
    stroke(a,b,'#8a431b',w+1.25)
    stroke(a,b,gold,w)
    const shift=([x,y])=>[x-.23,y-.42]
    path(c,[shift(p(...a)),shift(p(...b))],null,glint,w*.34)
  }
  function dot([x,y],r,col,border=ink){
    c.beginPath();c.arc(x,y,r,0,round)
    c.fillStyle=col;c.fill()
    if(border){c.strokeStyle=border;c.lineWidth=.7;c.stroke()}
  }
  function box(a,b,w,z,h,col,lid,front=col){
    const A=p(a,-w,z),B=p(a,w,z),D=p(b,w,z)
    const E=p(a,-w,h),F=p(a,w,h),G=p(b,w,h),H=p(b,-w,h)
    const vertical=(lower,upper,tone)=>paint(c,[0,lower[1]],[0,upper[1]],tone)
    path(c,[E,F,B,A],vertical(A,E,tint(front,'#5e210e',.17)))
    path(c,[F,G,D,B],vertical(B,F,col))
    path(c,[E,H,G,F],lid)
    path(c,[E,F,G],null,'#ffe397b0',1.2)
    path(c,[B,F],null,'#ffcb6b90',.96)
  }
  function outline(a,b,v,z,h,color=gold){
    path(c,[p(a,v,z),p(b,v,z),p(b,v,h),p(a,v,h),p(a,v,z)],null,color,1.05)
  }
  // Рисуем эллипсы в базисе оси самого котла. Поперечный масштаб колеи
  // отвечает только за опору шасси и не определяет диаметр цилиндра.
  function barrel(a,b,z,r,col,bands,tank=false){
    const R=1.34*r*scale
    const rim=(u,t,k=1)=>{
      const [x,y]=p(u,0,z)
      const along=Math.sin(t)*face*R*k,up=Math.cos(t)*R*k
      return [x+dx*along+dy*up,y+dy*along-dx*up]
    }
    const arc=(u,n=20,k=1)=>Array.from({length:n+1},(_,i)=>rim(u,i*Math.PI/20,k))
    const edge=(u,width,col)=>path(c,arc(u),null,col,width)
    const fill=c.createLinearGradient(...rim(a,0),...rim(a,Math.PI))
    for(const [pos,amount] of [[0,.18],[.2,.31],[.47,.04],[.72,0],[1,-.47]]){
      fill.addColorStop(pos,tint(col,amount>=0?'#fff1c8':'#482115',Math.abs(amount)))
    }
    path(c,[...arc(a),...arc(b).reverse()],fill)
    if(tank){
      const stripe=(u,t)=>rim(u,t*Math.PI)
      path(c,[stripe(a,.46),stripe(b,.46),stripe(b,.59),stripe(a,.59)],'#c63625','#992419',.7)
    }
    for(const u of bands){
      edge(u,3.8,brass);edge(u+.12,2.65,gold);edge(u+.63,.78,glint)
    }
    if(west&&engine){
      // С этой стороны видна только обечайка за кабиной.
      path(c,arc(a,40),body,brass,1)
      return
    }
    path(c,arc(a,40),tank?'#e4b677':body,brass,2.5)
    path(c,arc(a,40,.98),null,glint,1.3)
    if(!tank){
      const [x,y]=p(a,0,z)
      c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));c.scale(face,1)
      print(c,art,8,0,0,R*1.92)
      c.restore()
    }else{
      const front=c.createRadialGradient(...rim(a,3.25,.47),1,...p(a,0,z),R)
      front.addColorStop(0,'#fff5d3');front.addColorStop(.78,'#f2cb8e');front.addColorStop(1,'#bb6933')
      path(c,arc(a,40,.91),front,'#ce8d52',.9)
    }
  }

  function roof(start,end,w,z,col){
    const a=start-1.5,b=end+1.5
    box(a,b,w+1,z,z+1.5,brass,col)
    const profile=u=>Array.from({length:17},(_,i)=>{
      const v=(i-8)/8
      return p(u,(w+1)*v,z+1.5+4*(1-v*v))
    })
    const left=profile(a),right=profile(b)
    path(c,left,col)
    const g=c.createLinearGradient(...left[0],...left[16])
    g.addColorStop(0,col);g.addColorStop(.38,tint(col,'#f6d49a',.22))
    g.addColorStop(.77,col);g.addColorStop(1,tint(col,'#452026',.33))
    path(c,[...left,...right.reverse()],g)
    for(let u=a+9;u<b-2;u+=10){
      path(c,profile(u),null,'#42223054',.9)
      path(c,profile(u+.9),null,'#fff2c026',.76)
    }
    path(c,left,null,ink,2.4)
    path(c,left,null,'#ffba50',1.14)
    path(c,[left[16],right[0]],null,brass,1.9)
    path(c,[left[15],right[1]],null,'#ffcb7c',.75)
  }

  function light(u,z){
    box(u,u+5,3.8,z-5,z+4,brass,gold)
    panel(c,p,[u,0,z],true,()=>print(c,art,9,0,0,7.2,.55))
  }
  function crate(u,v,l,w,h){
    c.save()
    c.translate(...p(u,v,15))
    box(-l,l,w,0,h,'#d47a31','#ffbc5e','#bc571f')
    for(const k of [-.4,.4]){
      stroke([k*l,-w,h],[k*l,w,h],'#bb5f28',.85)
      stroke([k*l,w,0],[k*l,w,h],'#813f19',.85)
      stroke([-l,k*w,0],[-l,k*w,h],'#813f19',.85)
    }
    for(const z of [1,h-1]){
      stroke([-l,w,z],[l,w,z],'#ffb353',1.65)
      stroke([-l,-w,z],[-l,w,z],'#f5953c',1.65)
    }
    for(const color of ['#884016','#ffb95a']){
      stroke([-l,w,1],[l,w,h-1],color,color==='#884016'?3.4:2)
      stroke([-l,-w,h-1],[-l,w,1],color,color==='#884016'?3.4:2)
    }
    c.restore()
  }
  function logs(){
    // Поленья лежат вдоль тендера. Видимый спил смотрит к тому же концу,
    // что и дверца котла, длина следует проекции продольной оси.
    for(const [v,z,u] of [[-7,35,-17],[0,35,-19],[7,35,-16],[-3.5,40,-14],[3.5,40,-15]]){
      const [x,y]=p(u,v,z),[ex,ey]=p(-u,v,z)
      const r=4*scale,d=Math.hypot(ex-x,ey-y)
      c.save()
      c.transform(dx,dy,-dy,dx,x,y)
      const fill=paint(c,[0,r],[0,-r],'#b65f22')
      c.beginPath();c.moveTo(0,-r)
      c.ellipse(d,0,r*face,r,0,-Math.PI/2,Math.PI/2)
      c.lineTo(0,r);c.fillStyle=fill;c.fill()
      c.strokeStyle='#793910';c.lineWidth=.98;c.stroke()
      c.beginPath();c.ellipse(0,0,r*face,r,0,0,round)
      c.fillStyle='#ffbc5d';c.fill();c.stroke()
      c.beginPath();c.ellipse(0,0,r*face*.6,r*.6,0,0,round)
      c.strokeStyle='#e68537';c.lineWidth=.8;c.stroke()
      c.restore()
    }
  }

  function pilot(){
    // У встречной машины клин направлен к удалённому концу пути.
    const tip=v=>[sign*(-40+Math.abs(v)*.53),v,4]
    for(let i=-10;i<=10;i+=2.5){
      stroke(tip(i),[-32*sign,i,14],'#771b11',3)
      stroke(tip(i),[-32*sign,i,14],id<5?'#f93713':gold,1.45)
    }
    for(const v of [-11,11])stroke(tip(0),tip(v),'#e72d15',2.4)
    const a=west?30:-33
    box(a,a+3,13,13,17,'#e4230c','#f53511')
    for(const v of [-10,10])dot(p(-33*sign,v,15),1.3,glint,brass)
  }
  const len=tender?22:engine?33:34
  const base=engine?18:15
  if(engine&&west)pilot()
  box(-len+1,len-1,10,7,base-4,'#62311e','#9f5027','#79452c')
  box(-len,len,13.4,base-4,base,engine?'#ca3018':'#7c3c21',engine?'#663226':'#b7753d','#b83d21')
  stroke([-len,13.4,base-.7],[len,13.4,base-.7],'#ffc16b',1.24)
  if(tender){
    const wood=id===3
    const color=wood?'#a35223':id===5?'#423833':body
    box(-21,21,12.5,15,34,color,'#673b2d')
    outline(-19,19,12.5,17,32,wood?'#ffbc5b':'#eaa545')
    if(wood){
      for(let h=21;h<34;h+=5)stroke([-21,12.5,h],[21,12.5,h],'#703016',1.3)
    }
    for(const u of [-19,19])for(const z of [17,32])dot(p(u,12.5,z),1,'#ffcd67',brass)
    if(wood)logs()
    else for(const [u,v] of [[12,-6],[-9,-6],[13,5],[-8,5],[1,0]]){
      print(c,art,10,...p(u,v,u===1?37:32),scale*26,.8)
    }
    for(const u of [-16,16]){
      stroke([u,12.6,16],[u,12.6,33],wood?'#7b3616':'#643722',1.65)
      for(const z of [19,30])dot(p(u,12.6,z),.86,gold,brass)
    }
    // Ближний борт закрывает нижние края груза.
    const lip=[p(-21,-12.5,34),p(-21,12.5,34),p(21,12.5,34)]
    path(c,lip,null,ink,4)
    path(c,lip,null,wood?'#ed9e48':'#bb7441',2.3)
    path(c,lip.map(([x,y])=>[x,y-.68]),null,'#ffd68c',.8)
    return
  }
  if(!engine){
    if(id===0){
      for(let u=-30;u<34;u+=6)stroke([u,-13,15],[u,13,15],'#6b33194d',.95)
      crate(14,-5,10,6,15)
      print(c,art,15,...p(-19,-5.7,15),21*scale,.9)
      print(c,art,13,...p(15,7,15),17*scale,.9)
      crate(-8,6.5,9,5,12)
      for(const u of [-31,0,31])pipe([u,13,15],[u,13,23],1.8)
    }else if(id===6){
      for(const v of [-11,11])stroke([-32,v,15],[32,v,15],'#763f23',1.75)
      for(const u of [-20,20])box(u-3,u+3,10,15,23,'#8d4826','#bc7042')
      barrel(-29,29,31,13.4,'#f6d69a',[-19,19],true)
      print(c,art,0,...p(0,0,44),9*scale,.87)
      for(const u of [-4,4])pipe([u,12,16],[u,9,42],1.25)
      for(let h=20;h<42;h+=5){
        const v=12-3*(h-16)/26
        stroke([-4,v,h],[4,v,h],glint,1.15)
      }
    }else{
      const w=14,h=id===1?43:47,l=id===1?27:31
      const col=coach[id]
      box(-l,l,w,15,h,col,col)
      for(let u=-l+4;u<l;u+=4)stroke([u,w,16],[u,w,h],'#58250f32',.78)
      for(const v of [-12,12])stroke([-l,v,15],[-l,v,h],gold,1.25)
      if(id===2){
        // У товарного вагона глухая дощатая стенка с тормозной колонкой.
        for(let v=-9;v<=9;v+=3)stroke([-l,v,16],[-l,v,h-1],'#68221790',.8)
        for(const z of [17,h-2])stroke([-l,-13,z],[-l,13,z],'#ffb65c',1.8)
        for(const v of [-11,11])stroke([-l,v,18],[-l,v,h-3],'#e97e38',1.6)
        for(const z of [21,25,29,33,37,41])stroke([-l-.5,-11,z],[-l-.5,-5,z],brass,1.4)
        for(const v of [-11,-5])stroke([-l-.5,v,18],[-l-.5,v,h-2],'#ffcc76',1.15)
        pipe([-l-1,4,15],[-l-1,4,37],1.6)
        panel(c,p,[-l-1,4,37],true,()=>{
          c.beginPath();c.arc(0,0,4.6,0,round)
          c.strokeStyle='#652516';c.lineWidth=2.6;c.stroke()
          c.strokeStyle='#ffbf54';c.lineWidth=1.25;c.stroke()
          for(let n=0;n<3;n++){
            const a=round*n/3
            path(c,[[0,0],[4.6*Math.cos(a),4.6*Math.sin(a)]],null,'#ffbf54',1)
          }
          dot([0,0],1.3,glint)
        })
      }else{
        // Торцевая дверь, переплёт и порог.
        path(c,[p(-l,-5,16),p(-l,5,16),p(-l,5,h-3),p(-l,-5,h-3)],'#8b4125',gold,1.2)
        for(const [a,b] of [[-12,-7],[-3,3],[7,12]]){
          path(c,[p(-l,a,h-5),p(-l,b,h-5),p(-l,b,h-16),p(-l,a,h-16)],'#583226','#ffbb57',1)
        }
        stroke([-l,-5,17],[-l,5,17],glint,1.1)
        dot(p(-l,3,24),1.2,glint)
      }
      outline(-l+1,l-1,w,17,h-2)
      if(id===2){
        for(const u of [-27,27])pipe([u,w,16],[u,w,h],1.6)
        // Сдвижная дверь лежит на ближнем борту. Толщина накладки
        // ограничена зазором до борта, чтобы не закрасить торец.
        const door=(u,z)=>p(u,w+.5,z)
        path(c,[p(-11,w,16),door(-11,16),door(-11,h-2),p(-11,w,h-2)],'#81301c')
        path(c,[door(-11,16),door(11,16),door(11,h-2),door(-11,h-2)],'#be4023')
        outline(-11,11,w+.5,16,h-2,'#ed9545')
        for(let x=-9;x<10;x+=4)stroke([x,w+.5,17],[x,w+.5,h-2],'#7c311e',.92)
        for(const z of [17,h-3])stroke([-11,w+.5,z],[11,w+.5,z],'#f48a46',1.8)
        stroke([-10,w+.5,18],[10,w+.5,h-4],'#ff9d50',2)
      }else{
        for(const u of id===3?[-21,21]:[-20,-7,7,20]){
          const at=(d,z)=>p(u+d,w,z)
          c.beginPath()
          c.moveTo(...at(-5,h-19));c.lineTo(...at(-5,h-6))
          c.quadraticCurveTo(...at(0,h-2),...at(5,h-6))
          c.lineTo(...at(5,h-19));c.closePath()
          c.fillStyle=paint(c,at(0,h-4),at(0,h-19),'#623322')
          c.fill();c.strokeStyle='#ffcb61';c.lineWidth=1.6;c.stroke()
          // Сохраняем арку один раз для всего содержимого окна. В Canvas
          // restore восстанавливает маску, но не текущий контур кисти.
          c.save();c.clip()
          if(id!==3&&u!==7){
            const i=u===-20?3:u===-7?4:5
            const [x,y]=at(0,h-19)
            const size=Math.min(15,Math.max(8,p(13,0,0)[0]))
            c.drawImage(art.crew,i%3*96,Math.floor(i/3)*96,96,96,x-size/2,y-15*scale,size,15*scale)
          }else stroke([u-4,w,h-7],[u+4,w,h-7],'#b9763f',1.5)
          if(id===4||id===7){
            path(c,[at(5,h-19),at(3.4,h-14),at(2,h-4),at(5,h-4)],'#c13927','#f89949',.75)
          }
          c.restore()
          stroke([u-5,w,h-19],[u+5,w,h-19],gold,1.6)
        }
        if(id===3){
          panel(c,p,[0,w,31],false,()=>print(c,art,14,0,0,21))
        }else{
          stroke([-l,w,h-21],[l,w,h-21],gold,1.15)
          if(id!==1)for(const x of [-20,-7,7,20])outline(x-5,x+5,w,18,h-23,'#ffcc72')
        }
      }
      roof(-l,l,w,h,({1:'#9a2718',3:'#e9bd7b',4:'#16543f',7:'#edb95e'})[id]||'#693927')
      if(id===3||id===7){
        for(const u of [-18,17])dot(p(u,0,h+6),2.16,glint,brass)
      }
    }
    return
  }
  if(id===0){
    // Atlantic — вертикальный котёл, латунная рама и открытая площадка.
    for(let u=-30;u<32;u+=5)stroke([u,-14,16],[u,14,16],'#e5b56766',1)
    const topRail=55
    function frame(v){
      for(const u of [-28,28]){
        pipe([u,v,16],[u,v,topRail],2.4)
        pipe([u,v,17],[u,v,19],4)
        pipe([u,v,topRail-3],[u,v,topRail-1],4)
      }
      pipe([-28,v,topRail],[28,v,topRail],3.6)
    }
    // Дальняя стенка рамы проходит за котлом и рабочим местом.
    frame(-12)
    pipe([28,-12,topRail],[28,12,topRail],3.5)
    pipe([22,-7,24],[22,-7,topRail],3)
    box(13,26,11,16,22,'#633521','#b56730')
    outline(14,25,11,18,22)
    box(12,26,11,22,24,'#5c2215','#943e21')
    pipe([8,5,16],[9,5,30],1.8)
    driver(c,art,part,p,18,8,24)
    const [x,y]=p(-12,0,18)
    const width=15.2*scale,top=p(-12,0,51)[1]
    for(const z of [18,23,36,46,50]){
      const y2=p(-12,0,z)[1]
      c.beginPath();c.ellipse(x,y2,width,width*.46,0,0,round)
      if(z===18){
        c.fillStyle=body;c.fill()
        const g=c.createLinearGradient(x-width,0,x+width,0)
        g.addColorStop(0,'#105034');g.addColorStop(.4,'#33ad74');g.addColorStop(1,'#08644e')
        c.fillStyle=g;c.fillRect(x-width,top,width*2,y-top)
      }
      c.fillStyle=z===50?gold:body
      if(z===50)c.fill()
      c.beginPath();c.ellipse(x,y2,width,width*.46,0,0,Math.PI)
      c.strokeStyle=brass;c.lineWidth=3.5;c.stroke()
      c.strokeStyle=gold;c.lineWidth=2;c.stroke()
    }
    for(const u of [-28,5])pipe([u,-12,topRail],[u,12,topRail],3.5)
    pipe([5,0,topRail],[28,0,topRail],4)
    frame(12)
    pipe([-24,9,18],[-24,9,37],2)
    pipe([-24,9,37],[-19,9,37],2)
    pipe([-27,12,18],[25,12,18],2)
    pipe([0,13,18],[0,13,24],1.4)
    pipe([0,13,24],[27,13,24],1.6)
    print(c,art,0,...p(3,0,18),9,.9)
    light(-32,23)
  }else{
    if(!west&&id>=2)pilot()
    if(!west&&id!==1)cabin()
    if(id===1){
      // John Bull — открытая лавка позади горизонтального котла.
      // При виде спереди котёл заслоняет ноги и передний край лавки.
      for(const v of [-13,13])pipe([30,v,17],[30,v,33],1.5)
      pipe([30,-13,33],[30,13,33],2)
      box(18,30,9,18,26,'#964825','#ce8239')
      driver(c,art,part,p,23,5,26)
    }
    if(west)box(26,31,3.8,39,48,'#ad5524',gold)
    box(west?-10:-24,west?24:10,6,17,24,body,body)
    barrel(west?-11:-27,west?27:11,32,12.65,body,[-21,-9,5,18].filter(u=>west?u>=-11:u<=11))
    for(const u of west?[-9,4]:[4,-9]){
      print(c,art,0,...p(sign*u,0,43),(u===4?11.4:8.7)*scale,.87)
    }
    if(id===1){
      pipe([12,13,17],[12,13,29],1.5)
      pipe([12,13,29],[30,13,29],1.7)
    }
    pipe([-25*sign,11,31],[10*sign,11,31],1.67)
    for(const u of [-22,-5,8])pipe([u*sign,11,31],[u*sign,11,27],1.24)
    if(!west&&id>1)light(-31,44)
  }

  const pts=p(...chimney(id,west))
  const funnel=id===2||id===3
  const index=funnel?(id===3?3:2):1
  const width=funnel?24.6:id===0?12.8:id===5?15:15.4
  if(id!==0){
    // Литая горловина выходит из верхней точки котла. Форма сохраняется
    // и у широкой искрогасительной трубы, и у узкой угольной.
    const [x,y]=p(chimney(id,west)[0],0,46.4)
    const w=(funnel?4.8:5.6)*scale
    c.fillStyle=index===3?'#214f96':'#493531'
    c.fillRect(x-w,pts[1]+width*scale*.55,2*w,y-pts[1]-width*scale*.55+2)
    c.beginPath();c.ellipse(x,y+.2,w+1.1,1.8,0,0,round)
    c.fillStyle=brass;c.fill();c.strokeStyle=gold;c.lineWidth=1.3;c.stroke()
  }
  print(c,art,index,...pts,width*scale,funnel?.149:.10)
  if(west)cabin()

  function cabin(){
    const a=west?-31:10,b=west?-10:31
    const col=id===2||id===3?'#c52d19':body
    box(a,b,14,18,50,col,col,west?col:'#854126')
    outline(a+1,b-1,14,19,30)
    for(const u of [a,b])stroke([u,14,18],[u,14,50],gold,1.6)
    for(const v of [-8,8]){
      path(c,[p(a,v-3,47),p(a,v+3,47),p(a,v+3,36),p(a,v-3,36)],'#593326',gold,.95)
    }
    if(west){
      // Задние окна и дверца кабины обращены к тендеру.
      path(c,[p(a,-4,18),p(a,4,18),p(a,4,45),p(a,-4,45)],'#8d3020','#f1a547',.9)
      for(const z of [21,30])stroke([a,-13,z],[a,13,z],gold,.95)
      for(const v of [-8,8]){
        stroke([a,v-3,35],[a,v+3,35],gold,1.55)
        stroke([a,v-2,45],[a,v+1,42],'#cd8958',.9)
      }
      dot(p(a,2.3,33),1,glint)
    }
    for(const u of [a+3,b-3])dot(p(u,14,24),1.15,gold,brass)
    const number=[null,null,null,null,'119','278','999','1223'][id]
    if(number){
      // Номер на панели под подоконником следует за наклоном борта.
      panel(c,p,[(a+b)*.5,14,id===5?24.5:26.3],false,()=>{
        c.textAlign='center';c.textBaseline='middle'
        c.font='bold '+(id===5?6.6:5.2)+'px Arial, sans-serif'
        c.fillStyle='#ffda84'
        c.fillText(number,0,0,14)
      })
    }
    cab(c,art,part,(u,v,z)=>p(u,v,z+5),.5*(a+b))
    roof(a,b,14,50,id===3?'#133b83':id===6?'#006443':'#4c3433')
  }
}
