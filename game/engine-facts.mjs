import {copy} from './locale.mjs'
// Индексы совпадают с engines в campaign.mjs. Год и формула относятся к постройке.
export const engineFacts = [
  {
    year:1832, builder:'Дэвис и Гартнер', wheels:'0-4-0',
    pace:'Идёт медленно. Есть время освоить стрелки.',
    detail:'За подвижные рычаги и тяги такие паровозы прозвали «кузнечиками».'
  },
  {
    year:1831, builder:'Stephenson & Co.', wheels:'0-4-0',
    pace:'Чуть быстрее Atlantic.',
    detail:'Позже для плавного хода на поворотах спереди добавили два направляющих колеса.'
  },
  {
    year:1855, builder:'Rogers · Патерсон', wheels:'4-4-0',
    pace:'Быстрее John Bull.',
    detail:'У паровоза четыре движущих колеса диаметром по 1,57 м.'
  },
  {
    year:1868, builder:'Schenectady Works', wheels:'4-4-0',
    pace:'Быстрее General. Готовьте стрелки заранее.',
    detail:'В 1869 году Jupiter топили дровами, а его труба расширялась кверху.'
  },
  {
    year:1868, builder:'Rogers · Патерсон', wheels:'4-4-0',
    pace:'Быстрее General, но чуть медленнее Jupiter.',
    detail:'На встречу с Jupiter в 1869 году № 119 пришёл с прямой трубой и углём в тендере.'
  },
  {
    year:1882, builder:'Baldwin · Филадельфия', wheels:'2-8-0',
    pace:'Самый медленный паровоз в депо.',
    detail:'Восемь движущих колёс помогали паровозу тянуть тяжёлые составы в гору.'
  },
  {
    year:1893, builder:'NYC · Уэст-Олбани', wheels:'4-4-0',
    pace:'Самый быстрый. Подготовьте маршрут заранее.',
    detail:'Каждое движущее колесо было выше взрослого человека — 2,18 м в диаметре.'
  },
  {
    year:1905, builder:'Juniata · Алтуна', wheels:'4-4-0',
    pace:'Быстрее только Empire 999.',
    detail:'Паровоз с движущими колёсами диаметром 1,73 м водил пассажирские поезда 45 лет.'
  }
].map((facts,i)=>{
  if(!copy)return facts
  const [builder,pace,detail]=copy.engines[i]
  return {...facts,builder,pace,detail}
})
