// По две оси под каждой тележкой. У ранней платформы и дилижанса
// по одной отдельной оси на конце. Координаты вдоль рамы даны до масштаба.
export const tenderHalf=17
export function radius({kind,id}){
  if(kind==='tender')return 4.55
  if(kind==='wagon')return id<2?6.6:5.25
  return id===5?5.65:10
}

export function axles(part){
  const {kind,id,half,west}=part
  if(kind!=='engine'){
    const inside=kind==='tender'?7:10.3
    const positions=kind==='wagon'&&id<2?[-half,half]:[-half,-inside,inside,half]
    return positions.map(u=>[u,radius(part)])
  }
  const sign=west?-1:1
  if(id===0)return [[-22,10],[22,10]]
  if(id===1)return [[-22,10], [20,10]]
  if(id===5)return [[-22,4.3],[-11,5.65],[1,5.65],[13,5.65],[25,5.65]]
  return [[-22*sign,5],[-12*sign,5],[4*sign,10],[24*sign,10]]
}

export function chimney(id,west){
  const top=[67,66,69,72,66,65,65,65]
  return [(west?1:-1)*(id===0?12:21),0,top[id]]
}
