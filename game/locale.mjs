export const languages={ru:'Русский',en:'English',de:'Deutsch',es:'Español',fr:'Français'}
const codes=Object.keys(languages)
const key='parovozy-language'
function detect(){
  if(typeof window==='undefined')return 'ru'
  let saved
  try{saved=localStorage.getItem(key)}catch{}
  const url=new URLSearchParams(location.search).get('lang')
  const browser=navigator.languages.map(code=>code.split('-')[0])
  return [url,saved,...browser].find(code=>codes.includes(code))??'en'
}
export const lang=detect()
export const copy=lang==='ru'?null:(await import('./locales/campaign-'+lang+'.mjs')).default
export function chooseLanguage(value){
  if(!codes.includes(value))return
  try{localStorage.setItem(key,value)}catch{}
  const url=new URL(location.href)
  url.searchParams.set('lang',value)
  location.replace(url)
}
export function switchName(key){
  const i='АБВГД'.indexOf(key)
  return lang!=='ru'&&i>=0?'ABCDE'[i]:key
}
export const localize=rows=>Object.fromEntries(Object.entries(rows).map(([key,row])=>{
  if(row.length!==codes.length)throw Error('Translation missing for '+key)
  return [key,row[codes.indexOf(lang)]]
}))
