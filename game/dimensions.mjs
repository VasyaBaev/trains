// Размеры состава на столе, от передней оси паровоза до последней оси вагона.
// В Дуранго отдельный верхний двор расположен за пассажирским зданием.
export const yardLength=s=>s.id===4?2090:820*s.span
export const vehicleScale=s=>s.id===0?1.12:.92
export const wheelBase=44
export const carOffset=t=>t.model>=2?120:76
export const extraCar=74
export const axleSpan=t=>wheelBase+carOffset(t)+(t.wagon===7?extraCar:0)

// Координата передней оси у упора в каждом тупике, от Т1 до Т4.
// На сквозных путях точка отсчёта по-прежнему совпадает с краем макета.
const stops=[
  [0,14],
  [0,0],
  [0,6,84],
  [0,56,40],
  [0,48,580],
  [0,80,290,640],
  [0,24,170,420],
  [100,0,390,190],
  [0,74,600,850],
  [0,42,430,968]
]
export function terminus(s,lane){
  return stops[s.id][lane-1]??0
}

export function journey(s,model,lane,pace){
  const factor=[1,1,1.07,1,1.18,1.11,1,1.18,1.26,1.4][s.id]
  // Доли перегона в расписании заданы отдельно от положения упоров на макете.
  const remaining=s.id<8?1:lane===4?.64:lane===3?.84:1
  return Math.round(pace[model][1]*factor*remaining)
}
