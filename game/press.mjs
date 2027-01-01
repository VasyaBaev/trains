// Один короткий монофонический буфер для рычага, захвата бумаги и печатной плиты.
// Синтезируем при первом вызове. Частота фиксирована и не зависит от звуковой карты.
export function pressBuffer(ctx){
  const rate=24000
  const clip=ctx.createBuffer(1,Math.round(rate*1.23),rate)
  const data=clip.getChannelData(0)
  const tau=2*Math.PI
  let seed=311
  function noise(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/2147483648-1
  }
  function knock(at,pitch,gain){
    const start=Math.round(at*rate)
    for(let i=0;i<rate*.18 && start+i<data.length;i++){
      const t=i/rate,phase=t*tau*pitch
      const body=Math.sin(phase+1.3*(1-Math.exp(-180*t)))*Math.exp(-55*t)
      const metal=Math.sin(phase*3.84)*Math.exp(-83*t)+.36*Math.sin(phase*9.7)*Math.exp(-40*t)
      const impact=noise()*Math.exp(-120*t)
      data[start+i]+=gain*Math.min(t*1200,1)*(.68*body+.3*metal+.98*impact)
    }
  }
  function feed(at,duration,gain){
    const start=Math.round(at*rate)
    let hi=0,lo=0
    for(let i=0;i<rate*duration;i++){
      const u=i/(rate*duration)
      // Лист трётся о валики. Шорох стихает, когда кулачок завершает оборот.
      const value=noise()
      hi+=(value-hi)*.74
      lo+=(value-lo)*.19
      const teeth=.72+.28*Math.cos(tau*(u*10-3*u*u))
      data[start+i]+=gain*(hi-lo)*Math.sin(Math.PI*u)*teeth
    }
  }

  // Раскручивающаяся передача, слышимая в паузах между ударами.
  let rotation=0,rumble=0
  for(let i=0;i<rate;i++){
    const t=i/rate
    rotation+=(81+39*Math.min(t/.25,1)+7*Math.sin(tau*t/.29))*tau/rate
    rumble+=(noise()-rumble)*.09
    data[i]=Math.min(t*12,1,(1-t)*17)*(.045*Math.sin(rotation)+.025*Math.sin(2.02*rotation)+rumble*.16)
  }
  // Защёлка, три оборота с отдачей и длинная протяжка последнего листа.
  knock(0,462,.42)
  knock(.041,325,.52)
  for(let i=0;i<3;i++){
    const at=.086+i*.29
    feed(at,.17,i===2 ? .43 : .32)
    knock(at+.04,718,.14)
    knock(at+.086,624,.15)
    knock(at+.146,163-i*5,.76)
    knock(at+.169,312,.42)
    knock(at+.238,384,.29)
  }
  feed(.858,.156,.48)
  knock(1.008,115,1)
  knock(1.021,218,.65)
  knock(1.065,388,.28)

  // Оставляем запас громкости для одновременного звука аварии.
  let peak=0
  for(const v of data)peak=Math.max(peak,Math.abs(v))
  for(let i=0;i<data.length;i++)data[i]/=peak
  return clip
}
