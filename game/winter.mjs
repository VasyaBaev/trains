import {winterText as w} from './winter-text.mjs'
import {winterLevels} from './winter-campaign.mjs'
import {uiText as tx} from './locales/ui.mjs'
import {button,round} from './controls.mjs'
import {stamp} from './campaign.mjs'
import {count} from './locale.mjs'
import {shiftTitle} from './schedule.mjs'

// A stand-alone pass. Winning the challenge first never grants the two earlier stamps.
export function winterProgress(storage){
  const stampStorageName='parovozy-lantern-v1'
  let stamps=0
  try{
    const saved=Number(storage?.getItem(stampStorageName))
    if(Number.isInteger(saved)&&saved>=0&&saved<=7)stamps=saved
  }catch{}
  return {
    done:i=>Boolean(stamps&(1<<i)),
    get next(){return winterLevels.findIndex(l=>!this.done(l.id))},
    get count(){return winterLevels.filter(l=>this.done(l.id)).length},
    complete(i){
      if(!winterLevels[i])return false
      stamps|=1<<i
      try{storage.setItem(stampStorageName,String(stamps));return true}catch{return false}
    }
  }
}

export function winterCard(){
  return `<button data-act="winter" class="expressCard">${w.event}</button>`
}

export function winterPin(progress){
  return `<svg class="passRoute" viewBox="0 0 150 100" aria-hidden="true"><path d="M45 53 Q43 46 50 44 T54 34"/></svg>
    <button class="passPin" data-act="winterMap" title="${w.station}" aria-label="${w.event} · ${progress.count}/3"><span aria-hidden="true">❄</span></button>`
}

export function winterBriefing(level,progress,back,schedule,audio){
  const id=level.id
  const stamps=winterLevels.map(l=>{
    const done=progress.done(l.id)
    return `<button data-act="winterShift:${l.id}" aria-pressed="${id===l.id}" aria-label="${l.title} · ${stamp(l.duration)}${done?' · '+tx.win:''}">
      <b>${l.id+1}</b><span>${l.title}</span>${done?'<i>✓</i>':''}</button>`
  }).join('')
  return `<article class="passTicket">
    <header>${round('exitWinter','back',back)}
      <div><div class="kicker">${w.event}</div><h2>${w.station}</h2></div>${audio}</header>
    <div class="passPanorama"><img src="./assets/winter-pass.webp" alt="">
      <div>${shiftTitle(level)} · ${stamp(level.duration)}</div></div>
    <section class="passPlan">
      <div class="stampRow" role="group" aria-label="${w.shifts}">${stamps}</div>
      <div class="passTip"><p>${level.tip}</p></div>
      <div class="passChoice">
        ${id===2?button('winterShift:0',winterLevels[0].title,'quiet'):button('winterShift:2',w.skip+' · '+w.hard,'quiet')}
      </div>
      <div class="row">${schedule}${button('start',tx.start)}</div>
    </section>
  </article>`
}

export function winterWin(level,progress,saved){
  const next=progress.next
  const complete=next<0
  return `<article class="passWin">
    <div class="kicker">${w.station} · ${count(progress.count,3,tx.of)}</div>
    <h2>${complete?w.greeting:level.id===2?w.gift:tx.win}</h2>
    <img src="./assets/${complete?'winter-gift':'winter-pass'}.webp" alt="${complete?w.gift:w.station}">
    ${saved?'':'<p>'+tx.memory+'</p>'}
    <div class="row">${button('winter',w.event,'secondary')}
    ${complete?button('unbox',w.open):button('winterShift:'+next,tx.next+' '+(next+1))}</div>
  </article>`
}
