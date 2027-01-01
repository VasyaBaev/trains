// Границы в секундах исходника. decodeAudioData меняет частоту под устройство.
function mono(ctx,raw,start,end){
  const first=Math.round(start*raw.sampleRate)
  const length=Math.round(end*raw.sampleRate)-first
  if(first+length>raw.length)throw Error('Неполная запись')
  const clip=ctx.createBuffer(1,length,raw.sampleRate)
  const data=clip.getChannelData(0)
  for(let ch=0;ch<raw.numberOfChannels;ch++){
    const input=raw.getChannelData(ch)
    for(let i=0;i<length;i++)data[i]+=input[first+i]/raw.numberOfChannels
  }
  return clip
}

async function read(ctx,name){
  const response=await fetch(new URL(`../assets/${name}`,import.meta.url))
  if(!response.ok)throw Error(name)
  return ctx.decodeAudioData(await response.arrayBuffer())
}

export async function loadWhistle(ctx){
  // Снимаем перекос влево до позиционирования на карте. Источники в CREDITS.md.
  const raw=await read(ctx,'whistle.ogg')
  return mono(ctx,raw,5.70,6.35)
}

export async function loadRail(ctx){
  return splitRail(ctx,await read(ctx,'rail.wav'))
}

export function splitRail(ctx,raw){
  const series=(from,step,count)=>Array.from({length:count},
    (_,i)=>mono(ctx,raw,from+i*step,from+(i+1)*step))
  return {
    joints:series(0,.18,6),
    chuffs:series(1.08,.43,4),
    twin:mono(ctx,raw,2.80,3.60),
    chime:mono(ctx,raw,3.60,4.40),
    guard:mono(ctx,raw,4.40,4.72)
  }
}
