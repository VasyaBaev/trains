import {engines,stations} from './campaign.mjs'
import {journey} from './dimensions.mjs'
import {transitCity} from './signs.mjs'
import {winterText} from './winter-text.mjs'

// Секунда въезда, модель, вагон, конечная ветвь (0 — проезд), особое событие.
// На третьей ветви стоит табличка «¾». Индекс ветви в маршрутах остаётся числом 3.
const runs=[
  [[0,5,6,2],[17,6,5,0],[29,3,5,3]],
  [[0,3,3,3],[11,6,4,0],[22,4,2,2],[34,6,5,0],[44,3,5,1]],
  [[0,4,2,2,'meet'],[2,4,2,0,'west'],[20,6,5,0],[29,3,4,3],
    [39,3,5,1],[49,6,4,0],[58,3,2,3,'gift']]
]

// Индекс 2 задаёт геометрию трёх стрелок. В историческую кампанию не входит.
const durango=stations[4]
export const winterStation={
  ...stations[2],winter:true,span:1.52,year:1900,state:durango.state,
  name:winterText.station,landmark:winterText.event,shiftCount:runs.length,
  directions:[[durango.name,transitCity(durango)]],
  platformLabel:winterText.platform,platforms:['1','2','¾']
}

export const winterLevels=runs.map((entries,id)=>{
  const station=winterStation
  const trains=entries.map(([start,model,wagon,target,event],i)=>{
    const west=event==='west'
    const travel=west?14:journey(station,model,target,engines)
    return {id:i+1,start,model,wagon,target,travel,end:start+travel,west,
      secondary:false,exit:null,meet:event==='meet',gift:event==='gift'}
  })
  const duration=Math.max(...trains.map(t=>t.end))+4
  return {id,title:winterText.titles[id],tip:winterText.tips[id],station,trains,duration}
})
