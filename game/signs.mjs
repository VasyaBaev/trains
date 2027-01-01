import {lang,pack,routeArrow} from './locale.mjs'
import {uiText as tx} from './locales/ui.mjs'

// По порядку станций. В каждой паре направление транзитного и встречного
// поездов. Маршруты упрощены для макета.
const ny=lang==='es'?'Nueva York':'New York'
const directions=pack.directions??(lang!=='ru'?[
  [],
  [['York','Baltimore']],
  [['Harpers Ferry','Baltimore']],
  [['Oakland','Reno']],
  [['Silverton','Alamosa']],
  [['Grand Haven',lang==='fr'?'Détroit':'Detroit'],['Flint','Monroe']],
  [['Kansas City','Chicago'],['Springfield','Alton']],
  [['Albany','Boston'],['Newport','Boston']],
  [['Charlottesville','Newport News'],['Raleigh','Washington']],
  [['Chicago',ny],['Washington',ny]]
]:[
  [],
  [['Йорк','Балтимор']],
  [['Харперс-Ферри','Балтимор']],
  [['Окленд','Рино']],
  [['Силвертон','Аламоса']],
  [['Гранд-Хейвен','Детройт'],['Флинт','Монро']],
  [['Канзас-Сити','Чикаго'],['Спрингфилд','Олтон']],
  [['Олбани','Бостон'],['Ньюпорт','Бостон']],
  [['Шарлотсвилл','Ньюпорт-Ньюс'],['Роли','Вашингтон']],
  [['Чикаго','Нью-Йорк'],['Вашингтон','Нью-Йорк']]
])

export function transitCity(s,secondary=false,west=false){
  return (s.directions??directions[s.id])[secondary?1:0]?.[west?1:0]??''
}

export const sidingNumber=(n,s)=>s?.platforms?.[n-1]??String(n)
export const sidingLabel=(n,s)=>(s?.platformLabel??tx.bay)+' '+sidingNumber(n,s)
export const trackLabel=(secondary=false)=>tx.track+' '+(secondary?2:1)

export function transitLabel(s,secondary=false,west=false){
  const name=trackLabel(secondary)
  const city=transitCity(s,secondary,west)
  return city?name+routeArrow+city:name
}

// На диске виден номер, на кнопке — полное название того же назначения.
// На стрелке Д расходятся направления, поэтому на диске показываем ответвление.
export function switchTarget(s,key,points){
  const state=points[key]??0
  if(key==='Д')return {label:s.cities[state],disk:state?'↗':'→',color:'#23516d'}
  if((key==='Г'||key==='Б')&&!state){
    const secondary=key==='Г'
    return {label:trackLabel(secondary),disk:secondary?'2':'1',color:'#8c381c'}
  }
  const n=key==='Г'?4:key!=='А'&&s.id>=2&&points.В?3:points.А?2:1
  return {label:sidingLabel(n,s),disk:sidingNumber(n,s),color:'#104b47'}
}

export const switchLabel=(s,key,points)=>switchTarget(s,key,points).label
