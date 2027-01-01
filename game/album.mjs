import {engines,levels} from './campaign.mjs'
import {engineFacts} from './engine-facts.mjs'
import {icon,round,button} from './controls.mjs'
import {lang,pack,count as formatCount} from './locale.mjs'

const copy=pack.album??{
  ru:{
    title:'Паровозы',of:'из',next:'Следующий паровоз',prev:'Предыдущий паровоз',back:'К смене',
    fleet:'Паровозы смены',newModel:'Новинка',first:'Новый паровоз',current:'Паровоз смены',
    side:name=>'Паровоз '+name+', вид сбоку',zoom:name=>'Рассмотреть паровоз '+name,
    year:'Год постройки',builder:'Изготовитель',wheels:'Колёсная формула',
    whyte:'Три числа в колёсной формуле показывают, сколько у паровоза передних, движущих и задних колёс с обеих сторон.',
    speed:'Скорость',inGame:'в игре',slow:'Медленно',fast:'Быстро'
  },
  en:{
    title:'Locomotives',of:'of',next:'Next locomotive',prev:'Previous locomotive',back:'Back to shift',
    fleet:'Locomotives on this shift',newModel:'New',first:'New locomotive',current:'This shift',
    side:name=>name+' locomotive, side view',zoom:name=>'Enlarge view of '+name,
    year:'Year built',builder:'Builder',wheels:'Wheel arrangement',
    whyte:'The three numbers count the leading, driving and trailing wheels on both sides of the locomotive.',
    speed:'Speed',inGame:'in the game',slow:'Slow',fast:'Fast'
  },
  de:{
    title:'Lokomotiven',of:'von',next:'Nächste Lokomotive',prev:'Vorherige Lokomotive',back:'Zur Schicht',
    fleet:'Lokomotiven dieser Schicht',newModel:'Neu',first:'Neue Lokomotive',current:'Diese Schicht',
    side:name=>'Seitenansicht der Lokomotive '+name,zoom:name=>name+' vergrößern',
    year:'Baujahr',builder:'Hersteller',wheels:'Radanordnung',
    whyte:'Die Zahlen geben an, wie viele Vorlauf-, Treib- und Nachlaufräder die Lok auf beiden Seiten zusammen hat.',
    speed:'Tempo',inGame:'im Spiel',slow:'Langsam',fast:'Schnell'
  },
  es:{
    title:'Locomotoras',of:'de',next:'Locomotora siguiente',prev:'Locomotora anterior',back:'Volver al turno',
    fleet:'Locomotoras del turno',newModel:'Novedad',first:'Nueva locomotora',current:'Este turno',
    side:name=>'Vista lateral de la locomotora '+name,zoom:name=>'Ampliar la imagen de '+name,
    year:'Año de fabricación',builder:'Fabricante',wheels:'Disposición de ruedas',
    whyte:'Las tres cifras indican el número de ruedas delanteras, motrices y traseras, contando ambos lados.',
    speed:'Velocidad',inGame:'en el juego',slow:'Lenta',fast:'Rápida'
  },
  fr:{
    title:'Locomotives',of:'sur',next:'Locomotive suivante',prev:'Locomotive précédente',back:'Retour au service',
    fleet:'Locomotives du service',newModel:'Nouveauté',first:'Nouvelle locomotive',current:'Ce service',
    side:name=>'Locomotive '+name+' de profil',zoom:name=>'Agrandir la vue de '+name,
    year:'Année de construction',builder:'Constructeur',wheels:'Disposition des roues',
    whyte:'Les trois nombres indiquent le total des roues avant, motrices et arrière, en comptant les deux côtés.',
    speed:'Vitesse',inGame:'en jeu',slow:'Lente',fast:'Rapide'
  }
}[lang]
const count=(n,total)=>formatCount(n,total,copy.of)

const debut=engines.map((_,i)=>levels.find(l=>l.trains.some(t=>t.model===i)).id)

export function debutModels(level){
  return [...new Set(level.trains.map(t=>t.model))].filter(id=>debut[id]===level.id)
}
export function collection(levelId){
  return engines.map((_,i)=>i).filter(i=>debut[i]<=levelId)
}

// Сравниваем модели на одном и том же участке. Расписание конкретного
// рейса, длина его пути и время стоянки в эту шкалу не входят.
export function speedRank(id){
  return 1+engines.filter(([,base])=>base>engines[id][1]).length
}

function speedGauge(id){
  const rank=speedRank(id),total=engines.length
  const label=count(rank,total)
  const marks=engines.map((_,i)=>'<i class="'+(i<rank?'filled':'empty')+'"></i>').join('')
  return `<div class="journey">
    <strong>${copy.speed}<span> ${copy.inGame}</span> · ${label}</strong>
    <div class="speedGauge" role="meter" aria-label="${copy.speed} ${copy.inGame}" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="${rank}" aria-valuetext="${label}">
      <span>${copy.slow}</span><span class="speedTrack">${marks}</span><span>${copy.fast}</span>
    </div>
    <div class="speedHint">${engineFacts[id].pace}</div>
  </div>`
}

export function engraving(id,large=false){
  const {year,builder,wheels,detail}=engineFacts[id]
  const [name]=engines[id]
  const fig=`<span class="etched" role="img" aria-label="${copy.side(name)}"
    style="background-image:url('./assets/plates${Math.floor(id/4)}.webp');background-position:${id%2*100}% ${Math.floor(id/2)%2*100}%"></span>`
  return `<div class="engraving">
    <div class="register">${copy.year} · ${year}</div>
    <strong class="engineTitle">${name}</strong>
    ${large?fig:`<button data-act="album:${id}" class="enlarge" aria-label="${copy.zoom(name)}">${fig}<span aria-hidden="true">${icon('expand')}</span></button>`}
    <dl class="properties">
      <div><dt>${copy.builder}</dt><dd>${builder}</dd></div>
      <div><dt>${copy.wheels}</dt><dd dir="ltr">${wheels}</dd></div>
    </dl>
    <div class="engineNote">${detail}</div>
    ${large?`<div class="whyte">${copy.whyte}</div>`:''}
    ${speedGauge(id)}
  </div>`
}

export function plate(level,id,wagon){
  const list=debutModels(level)
  const alt=list.find(m=>m!==id)
  const heading=list.length>1?copy.newModel+' · '+count(list.indexOf(id)+1,list.length):list.length?copy.first:copy.current
  return `<section class="folio" aria-label="${copy.fleet}">
    <div class="folioTop"><b>${heading}</b>
    ${alt==null?`<button data-act="album:${id}">${copy.title} ${icon('expand')}</button>`:`<button data-act="model:${alt}">${engines[alt][0]} ${icon('next')}</button>`}</div>
    ${engraving(id)}
    <div class="carName">${wagon}</div>
  </section>`
}

export function album(id,last){
  const ids=collection(last)
  const pos=ids.indexOf(id)
  const nav=step=>round('album:'+ids[(pos+step+ids.length)%ids.length],step===1?'next':'back',step===1?copy.next:copy.prev)
  return `<article class="ticket album">
    <div class="eyebrow">${ids.length>1?nav(-1):''}<div class="kicker">${copy.title} · ${count(pos+1,ids.length)}</div>${ids.length>1?nav(1):''}</div>
    ${engraving(id,true)}
    ${button('leaveAlbum',copy.back,'secondary')}
  </article>`
}
