import {languages,lang,chooseLanguage,count,rtl} from './locale.mjs'
import {uiText as tx} from './locales/ui.mjs'
import {instructions} from './locales/help.mjs'
import {round,icon,button} from './controls.mjs'
import {tile} from './tile.mjs'
import {album,debutModels,plate} from './album.mjs'
import {pins,routes,signposts,travel} from './atlas.mjs'
import {chronicle} from './chronicle.mjs'
import {boardLine,scheduleRows,scheduleTitle,shiftTitle} from './schedule.mjs'
import {stations,levels,engines,wagons,stamp} from './campaign.mjs'
import {trackLabel,sidingLabel} from './signs.mjs'
import {winterProgress,winterCard,winterPin,winterBriefing,winterWin} from './winter.mjs'
import {winterText as winter} from './winter-text.mjs'
import {winterLevels} from './winter-campaign.mjs'
import {snowSeason} from './snow.mjs'
import {Shift} from './simulation.mjs'
import {Sound} from './audio.mjs'
import {loadField,Field,postcard} from './field.mjs'
import {profile} from './profile.mjs'

const $=id=>document.getElementById(id)
const ui=$('ui'),surface=$('surface'),sound=new Sound()
let storage
try{storage=localStorage}catch{}
// Прямая ссылка для просмотра отдельной смены не затрагивает настоящую партию.
const review=Number(new URLSearchParams(location.search).get('review'))
const reviewing=Number.isInteger(review)&&review>0&&review<=levels.length
if(reviewing)storage={getItem:()=>null,setItem:()=>{}}
const save=profile(storage,levels.length),player=save.value
const winterSave=winterProgress(storage)
let returnMap=false,training=false
document.documentElement.classList.toggle('winter',snowSeason)
document.documentElement.lang=lang==='zh'?'zh-Hans':lang==='pt'?'pt-BR':lang
document.documentElement.dir=rtl?'rtl':'ltr'
document.title=tx.title+' · '+tx.era
$('app').setAttribute('aria-label',tx.title)
$('field').setAttribute('aria-label',tx.canvas)
const languagePicker=()=>`<select class="language" aria-label="${tx.language}">${Object.entries(languages).map(([id,name])=>
  `<option lang="${id}" dir="auto" value="${id}" ${id===lang?'selected':''}>${name}</option>`).join('')}</select>`
ui.addEventListener('change',e=>{if(e.target.matches('.language'))chooseLanguage(e.target.value)})
if(reviewing)player.completed=levels.length
sound.setEnabled(player.audio)
let ready
let screen,level,shift,field,selected,frame,previous,noticeTimer,sheetBack
const nextId=()=>Math.min(player.completed,levels.length-1)
const years=stations[0].year+'–'+stations[stations.length-1].year
const era=rtl?'<bdi dir="ltr">'+years+'</bdi>':years
const audioButton=()=>round('audio',player.audio?'sound':'silent',player.audio?tx.mute:tx.unmute)
const fullButton=()=>document.fullscreenElement?round('full','restore',tx.restore):round('full','full',tx.fullscreen)
const scheduleButton=()=>button('sheet',icon('book')+scheduleTitle,'secondary')
const tools=()=>`<div class="tools">${audioButton()}${document.fullscreenEnabled?fullButton():''}</div>`
const kicker=text=>`<div class="kicker">${text}</div>`
// Оставляем номер пути и букву стрелки на той же строке, что и название.
const instruction=text=>text.replace(/(тупик[аеу]?|пут[ьи]|стрелк[аеуи]) ([1-4АБВГД])(?=[\s.,»]|$)/gi,'$1\u00a0$2')
function notice(text){
  clearTimeout(noticeTimer)
  $('notice').textContent=text
  noticeTimer=setTimeout(()=>$('notice').textContent='',2200)
}
function show(name,html,background=false){
  cancelAnimationFrame(frame)
  screen=name
  $('notice').textContent=''
  surface.hidden=!background
  surface.inert=name!=='playing'
  ui.className=name
  ui.innerHTML=html
  ui.scrollTop=0
}
function menu(){
  sound.pause()
  training=false
  returnMap=false
  shift=null;field=null;level=null
  $('levers').replaceChildren()
  show('menu',`${languagePicker()}${tools()}<div class="brand">
    <div class="ribbon">${tx.era}</div><h1>${tx.title}</h1>
    <div class="era">${tx.usa} · ${era}</div>
  </div><div class="landing">
    ${snowSeason?winterCard():''}<div class="menuButtons">
    ${button('play',player.completed===levels.length?tx.replay:player.completed?tx.resume:tx.play)}
    <div>${button('map',icon('map')+tx.map,'secondary')}${button('help',tx.help,'secondary')}</div>
  </div></div>`)
}
function pass(id=Math.max(0,winterSave.next)){
  if(!winterLevels[id])return
  sound.pause()
  level=winterLevels[id]
  shift=null;field=null;training=false
  $('levers').replaceChildren()
  show('preview',winterBriefing(level,winterSave,returnMap?tx.map:tx.menu,scheduleButton(),audioButton()))
  ui.classList.add('pass')
  ready=loadField(level).then(()=>true,()=>false)
}
function help(){
  show('popup',`<article class="ticket compact help"><h2>${tx.help}</h2>
    <div class="guide" tabindex="0">
    <ol>${instructions.map(([head,body])=>`<li><b>${head}</b> ${body}</li>`).join('')}</ol>
    <details class="small"><summary>${tx.credits}</summary>
      <p><a href="https://commons.wikimedia.org/wiki/File:WWS_SteamWhistle.ogg" target="_blank" rel="noopener">WWS SteamWhistle</a> · Work With Sounds / Konrad Gutkowski &amp; Julian Blaschke · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> · 5.70–6.35 s · mono / remix</p>
      <p><a href="https://commons.wikimedia.org/wiki/File:Стук_колёс_поезда.ogg" target="_blank" rel="noopener">Ural-66</a> · CC0 · <a href="./assets/UnifrakturCook-OFL.txt" target="_blank" rel="noopener">UnifrakturCook · OFL</a></p>
    </details>
    </div>
    ${button('menu',tx.menu)}</article>`)
}

function mapPage(id=levels[nextId()].station.id,from=id>0?id-1:null){
  selected=id
  const s=stations[id]
  const group=levels.filter(l=>l.station===s)
  const unlocked=levels[nextId()].station.id
  show('mapPage',`<header>${round('menu','back',tx.menu)}<h2>${tx.america}</h2><b aria-label="${tx.complete}">${count(player.completed,levels.length,tx.of)}</b></header>
    <div class="mapSpread">
    <div class="atlas"><div class="mapArt">
    ${routes(unlocked,id)}
    ${winterPin(winterSave)}
    ${pins.map(([x,y],i)=>{
      const done=levels.filter(l=>l.station.id===i).every(l=>l.id<player.completed)
      const locked=i>unlocked
      return `<button class="pin ${selected===i?'current':''} ${done?'passed':''}" style="left:${x/1.5}%;top:${y}%" data-act="pin:${i}" aria-label="${stations[i].name}" ${locked?'disabled':''}><span>${i+1}</span></button>`
    }).join('')}
    </div></div>
    <aside class="directory" aria-label="${tx.order}">${kicker(tx.route+' · '+era)}
      ${stations.map((station,i)=>`<button data-act="index:${i}" ${i>unlocked?'disabled':''} ${i===id?'aria-current="step"':''}>
        <b>${i+1}</b><span>${station.name}</span>
      </button>`).join('')}
    </aside></div>
    <div class="mapFoot">${tile('stations',s.id)}
    <div class="gazette">${kicker(s.state+' · '+s.year)}<h3>${s.name}</h3><p>${s.landmark}</p></div>
    <div class="duties">${kicker(tx.shifts)}<div class="missions">${group.map(l=>`<button data-act="level:${l.id}" class="mission ${l.id<player.completed?'passed':''}" ${l.id>player.completed?'disabled':''} aria-label="${tx.shift} ${l.id+1}">${l.id+1}</button>`).join('')}</div></div>
    </div>`)
  const map=ui.querySelector('.mapArt')
  signposts(map)
  if(from!=null)travel(map,from,id,group[0].trains[0].model)
}

let featured
function preview(id,model){
  if(id>player.completed || !levels[id])return
  level=levels[id]
  const s=level.station
  const first=model??debutModels(level)[0]
  const t=level.trains.find(t=>t.model===first)||
    level.trains.find(t=>!levels.slice(0,id).some(l=>l.trains.some(p=>t.wagon===p.wagon)))||level.trains[0]
  featured=t.model
  const name=engines[t.model][0]
  show('preview',`<article class="ticket briefing">
    <div class="eyebrow">${round('map','back',tx.backMap)}${kicker((reviewing?tx.review+' · ':'')+shiftTitle(level)+' · '+stamp(level.duration))}${audioButton()}</div>
    <div class="dossier" tabindex="0" aria-label="${tx.dossier}"><section class="stationCard"><h2>${s.name}</h2><div class="sub">${s.state} · ${s.year}</div>
    <div class="scene" aria-busy="true" data-loading="${tx.loading}"><canvas width="1000" height="400" aria-label="${name} · ${s.name}"></canvas></div>
    <div class="caption">${s.landmark}</div>
    <div class="fleet"><b>${name}</b> · ${wagons[t.wagon]}</div>
    <h3>${level.title}</h3><p>${instruction(level.tip)}</p></section>${plate(level,t.model,wagons[t.wagon])}</div>
    <div class="row">${scheduleButton()}${button('start',tx.start)}</div>
  </article>`)
  const canvas=ui.querySelector('.scene canvas')
  ready=loadField(level).then(()=>true,()=>false)
  ready.then(ok=>{
    if(!canvas.isConnected)return
    canvas.parentElement.removeAttribute('aria-busy')
    if(ok)postcard(canvas,s,t)
    else canvas.parentElement.textContent=tx.failed
  })
}
function schedule(){
  sheetBack=screen
  if(screen==='playing')sound.pause()
  const trains=sheetBack==='preview'?level.trains:shift.trains
  const rows=scheduleRows(level.station,trains)
  const back=sheetBack==='playing'?tx.resume:sheetBack==='paused'?tx.backPause:tx.backShift
  show('sheet',`<header><h2>${icon('book')}${scheduleTitle}</h2>
    <div>${level.station.name} · ${shiftTitle(level)} · <b>${stamp(level.duration)}</b></div></header>
    <div class="roll" tabindex="0" aria-label="${tx.all}">
    <div class="scheduleHead"><b>${tx.begin}</b><b>${tx.trainRoute}</b><b>${tx.event}</b></div>
    ${rows.map(({time,title,route,when,label,past,active})=>`<div class="entry${past?' past':active?' active':''}"${active?' aria-current="true"':''}><strong>${stamp(time)}</strong><span><b>${title}</b><br>${route}</span><span><small>${label}</small><strong>${stamp(when)}</strong></span></div>`).join('')}
    </div><div class="sheetFoot">${button('back',back)}</div>`)
  const active=ui.querySelector('.entry:not(.past)')
  if(active)active.parentElement.scrollTop=Math.max(0,active.offsetTop-active.parentElement.clientHeight*.4)
}
function onEvent(type,t){
  const pan=!t?0:type==='enter'?(t.west?-.9:.9):t.west||t.departed!=null?.76:-.76
  sound.play(type,t?.model||0,pan)
  if(type==='enter' && t.west)notice(tx.westAlert)
  if(type==='alarm')notice(t.meet?tx.meet:tx.alarm)
  if(type==='arrive')notice(t.departed!=null?tx.gone:t.exit!=null?tx.wait:t.target?
    (level.station.winter?sidingLabel(t.target,level.station):tx.arrived+' '+t.target):trackLabel(t.secondary)+' '+tx.free)
}
async function start(){
  const pending=ready,origin=ui.firstElementChild
  const [ok]=await Promise.all([pending,sound.beforeShift()])
  if(ready!==pending||!origin.isConnected)return
  if(!ok){notice(tx.failed);return}
  sound.pause()
  shift=new Shift(level,onEvent)
  surface.hidden=false
  field=new Field($('field'),$('levers'),shift,()=>refresh(true))
  play()
}
function play(){
  show('playing',`<div class="clockBox ${level.station.id>5?'modern':''}">
    <button class="clock" data-act="pause" aria-label="${tx.pauseClock}"><i></i><em></em></button>
    <b id="time"></b>${round('pause','pause',tx.pause)}
  </div>
  <div class="board"><button class="boardTitle" data-act="sheet">${icon('book')}${scheduleTitle}<span> · ${shiftTitle(level)}</span></button>
    <div id="rows"></div>
  </div><div class="tools">${audioButton()}</div>
  <div class="where">${level.station.name} <span>· ${level.station.winter?'❄':level.station.year}</span></div>
  <div id="nav"></div>`,true)
  field.hud={board:ui.querySelector('.board'),where:ui.querySelector('.where'),nav:$('nav')}
  if(field.w!==surface.clientWidth||field.h!==surface.clientHeight)field.resize()
  previous=performance.now()
  refresh(true)
  frame=requestAnimationFrame(tick)
}
let lastUpdate=-1
function navigation(){
  const nav=$('nav')
  if(field.max<=field.min){
    if(nav.firstChild)nav.replaceChildren()
    return
  }
  if(!nav.firstChild){
    nav.innerHTML=`<button data-act="left" aria-label="${tx.near}">${icon('near')}</button>
      <input type="range" aria-label="${tx.position}" min="0" max="100">
      <button data-act="right" aria-label="${tx.far}">${icon('far')}</button>`
    const range=nav.querySelector('input')
    range.oninput=()=>field.scrub(range.valueAsNumber/100)
  }
  const range=nav.querySelector('input')
  const position=Math.round(100*(field.center-field.min)/(field.max-field.min))
  if(range.valueAsNumber!==position)range.valueAsNumber=position
}
function refresh(force=false){
  if(screen!=='playing')return
  field.render()
  sound.roll(field)
  navigation()
  const now=shift.time
  if(!force && now-lastUpdate<.12)return
  lastUpdate=now
  $('time').textContent=stamp(now)
  const winterHour=level.station.winter?(now/level.duration+level.id-3)*5:null
  ui.style.setProperty('--hand',(winterHour==null?now*6:winterHour*6)+'deg')
  ui.style.setProperty('--hour',(winterHour==null?now*.5-45:winterHour*.5)+'deg')
  const rank=t=>shift.next(t)?.at??t.end+10000
  const active=shift.trains.filter(t=>t.phase!=='future'&&t.phase!=='done').sort((a,b)=>rank(a)-rank(b))
  const soon=shift.trains.filter(t=>t.phase==='future')
  const rows=$('rows')
  const visible=[...active,...soon].slice(0,2)
  if(!visible.length && !rows.querySelector('.clear')) rows.innerHTML='<div class="clear">'+tx.clear+'</div>'
  // Обновляем текст, сохраняя саму кнопку под пальцем между кадрами.
  for(const el of rows.querySelectorAll('.railrow')){
    if(!visible.some(t=>el.dataset.act==='focus:'+t.id))el.remove()
  }
  visible.forEach((t,i)=>{
    const f=t.phase==='future'
    const cmd='focus:'+t.id
    let el=rows.querySelector('[data-act="'+cmd+'"]')
    if(!el){
      el=document.createElement('button')
      el.dataset.act=cmd
      el.innerHTML='<span><b></b><small></small></span><span><strong></strong><time></time></span><span><b></b><small></small></span>'
    }
    if(el!==rows.children[i])rows.insertBefore(el,rows.children[i]??null)
    el.className='railrow'+(f?' soon':'')+(t.alarm?' alert':'')
    const values=boardLine(shift,t)
    el.querySelectorAll('b,strong,time,small').forEach((part,index)=>{
      if(part.textContent!==values[index])part.textContent=values[index]
    })
  })
  if($('notice').textContent){
    const bottom=rows.parentElement.getBoundingClientRect().bottom
    $('notice').style.setProperty('--below-board',bottom+8+'px')
  }
}
function tick(now){
  if(screen!=='playing')return
  if(now-previous<1000/62){frame=requestAnimationFrame(tick);return}
  if(now-previous>1200){pause();return}
  shift.advance((now-previous)/1000)
  previous=now
  refresh()
  if(shift.finished)result()
  else frame=requestAnimationFrame(tick)
}
function pause(){
  if(screen!=='playing')return
  sound.pause()
  show('paused',`<article class="ticket compact">${kicker(level.station.name+' · '+stamp(shift.time))}<h2>${tx.pause}</h2>
  ${button('continue',tx.resume)}
  ${scheduleButton()}
  ${button('start',tx.restart,'secondary')}
  ${level.station.winter||training?button('winter',winter.event,'secondary'):''}
  ${button('menu',tx.menu,'quiet')}
  ${tools()}</article>`,true)
}
function result(){
  const win=shift.finished.kind==='win',final=win&&level.id===levels.length-1
  const special=level.station.winter
  const saved=!win||(special?winterSave:save).complete(level.id)
  if(special&&win){
    show('result',winterWin(level,winterSave,saved),true)
    if(winterSave.next<0)sound.play('midnight')
    return
  }
  if(final){
    show('finale',`<div class="skyline" role="img" aria-label="${tx.diesel}"></div>
      <header><div class="era">${tx.journey}</div><h1>${tx.bravo}</h1></header>
      <footer><div><div class="encore">${tx.soon}</div><h2>${tx.modern}</h2></div>
      <div class="row">${button('map',tx.map,'secondary')}${button('menu',tx.menu)}</div>
      ${saved?'':'<p>'+tx.memory+'</p>'}</footer>`)
    return
  }
  const stationDone=win&&levels[level.id+1].station!==level.station
  if(!win)sound.play('press')
  const story=win?`${kicker(level.station.name+' · '+stamp(shift.time))}
    <h2>${tx.win}</h2>
    ${tile('engines',level.trains[0].model)}
    <p>${tx.count} · ${count(level.trains.length,level.trains.length,tx.of)}</p>`:chronicle(shift)
  show('result'+(win?'':' accident'),`<article class="ticket compact">${win?story:`<div class="issue">${story}</div>`}
    ${saved?'':'<p>'+tx.memory+'</p>'}
    <div class="row">
      ${special?button('trainFirst',winter.learn+' · 00:35','secondary'):training?button('winter',winter.event,'secondary'):stationDone?'':button('map',tx.map,'secondary')}
      ${win?button('next',stationDone?tx.map:tx.next+' '+(level.id+2)):button('start',tx.retry)}
    </div>
    </article>`,true)
}
ui.addEventListener('click',async e=>{
  const el=e.target.closest('[data-act]')
  if(!el || el.disabled)return
  const [cmd,arg]=el.dataset.act.split(':')
  sound.unlock()
  switch(cmd){
    case 'winterMap':returnMap=true;pass();break
    case 'winter':pass();break
    case 'winterShift':pass(+arg);break
    case 'exitWinter':returnMap?mapPage(selected):menu();break
    case 'unbox':player.completed===levels.length?mapPage():preview(nextId());break
    case 'trainFirst':training=true;preview(0);break
    case 'menu':menu();break
    case 'help':help();break
    case 'model':preview(level.id,+arg);break
    case 'album':show('popup',album(+arg,Math.max(level.id,player.completed-1)));break
    case 'leaveAlbum':preview(level.id,featured);break
    case 'play':preview(player.completed===levels.length?0:nextId());break
    case 'map':training=false;mapPage(level?.station.winter?4:level?.station.id??levels[nextId()].station.id);break
    case 'level':preview(+arg);break
    case 'index':
    case 'pin':mapPage(+arg,selected);break
    case 'audio':
      player.audio=!player.audio
      sound.setEnabled(player.audio);save.save()
      el.outerHTML=audioButton()
      if(player.audio){sound.unlock();sound.play('click')}
      break
    case 'full':
      try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
      catch{notice(tx.denied)}
      break
    case 'start':await start();break
    case 'pause':pause();break
    case 'continue':play();break
    case 'sheet':schedule();break
    case 'back':
      if(sheetBack==='preview')level.station.winter?pass(level.id):preview(level.id,featured)
      else if(sheetBack==='paused'){play();pause()}
      else play()
      break
    case 'next':{
      training=false
      const l=levels[level.id+1]
      if(l.station!==level.station)mapPage(l.station.id,level.station.id)
      else preview(l.id)
      break
    }
    case 'left':field.focus('start');break
    case 'right':field.focus('end');break
    case 'focus':{
      const t=shift.trains[+arg-1]
      field.focus(shift.next(t)?.key??(t.departed!=null||t.west?'end':t.target?'stop'+t.target:'start'))
    }
  }
})
document.addEventListener('fullscreenchange',()=>{
  const control=ui.querySelector('[data-act=full]')
  if(control)control.outerHTML=fullButton()
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('resize',()=>{
  if(field && !surface.hidden){field.resize();field.render()}
})
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(screen==='finale')menu()
    else if(screen==='popup')ui.querySelector('[data-act=leaveAlbum],[data-act=menu]')?.click()
    else if(screen==='preview')ui.querySelector('[data-act=exitWinter],[data-act=map]').click()
    else if(screen==='mapPage')menu()
    else if(screen==='sheet')ui.querySelector('[data-act=back]').click()
    else if(screen==='paused')play()
    else if(screen==='playing')pause()
  }
  if(screen==='playing' && !e.target.matches?.('#nav input') && ['ArrowLeft','ArrowRight'].includes(e.key))field.focus(e.key==='ArrowLeft'?'start':'end')
})
const query=new URLSearchParams(location.search)
const requested=Number(query.get('shift'))-1
if(reviewing)preview(review-1)
else if(query.get('event')==='winter')pass(winterLevels[requested]?requested:undefined)
else menu()
