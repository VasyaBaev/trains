import {stamp,engines,trainName,trainKind} from './campaign.mjs'
import {actual} from './simulation.mjs'
import {switchName,lang} from './locale.mjs'
import {paper} from './locales/news.mjs'
import {sidingLabel,transitLabel} from './signs.mjs'

// Местные названия вымышлены. Время выпуска соответствует игровым часам.
const names=['Ellicott Mills','Hanover','Point of Rocks','Sacramento','Durango','Holly','St. Louis','Boston','Richmond','New York']

export function bulletin(shift){
  const {kind,id,reason}=shift.finished
  const train=shift.trains.find(t=>t.id===id)
  const {s}=shift
  const name=engines[train.model][0]
  const type=trainKind(train)
  const who=paper.subject(trainName(train),id,name,type)
  const track=train.secondary?2:1
  const bay=actual(s,train)
  const article=([title,text],plate,tip,...details)=>({title,plate,lead:text(who,...details),tip})
  if(s.winter&&!train.meet){
    const crash=kind==='crash'
    const section=crash?paper.derail:bay?paper.wrongBay:paper.missed
    const place=bay?sidingLabel(bay,s):transitLabel(s)
    return {title:section[0],plate:crash?3:bay?0:1,lead:who+' · '+place,tip:reason}
  }
  if(kind==='crash'){
    if(train.meet)return article(paper.collision,2,reason)
    return article(paper.derail,3,reason,track,bay)
  }
  if(train.departed!=null)return article(paper.wrongExit,1,reason)
  if(train.phase==='waiting')return article(paper.late,0,reason)
  if(!bay)return article(paper.missed,1,paper.platform(switchName(train.secondary?'Г':'Б'),train.target),track)
  const key=train.target===4?'Г':train.target===3||bay===3?'В':'А'
  return article(paper.wrongBay,0,paper.guide(switchName(key)),bay,paper.crowd[type],train.target)
}

export function chronicle(shift){
  const {s,level,time}=shift
  const {plate,title,lead,tip}=bulletin(shift)
  const img=plate===3?'paper':'incident'
  const date=s.winter?new Intl.DateTimeFormat(lang,{day:'numeric',month:'long',year:'numeric'}).format(new Date(s.year,11,31)):paper.date(s.year)
  return `<div class="news">
    <div class="edition"><b>${paper.edition}</b><span>✦</span><b>${paper.issue(level.id+1)}</b></div>
    <h2 lang="en">${s.winter?'Lantern Pass':names[s.id]} Chronicle</h2>
    <div class="date">${s.name} · ${date} · ${s.winter?'23:'+stamp(2700+300*(level.id+time/level.duration)):'09:'+stamp(time)}</div>
    <h3>${title}</h3>
    <figure class="plate p${plate}"><img src="./assets/${img}.webp" alt="${paper.alt[plate]}"></figure>
    <p class="lead">${lead}</p>
    <div class="dispatch"><b>${paper.telegram}</b>${tip}</div>
    </div>`
}
