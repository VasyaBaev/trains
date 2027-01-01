export const languages={
  ru:'Русский',en:'English',de:'Deutsch',es:'Español',fr:'Français',pt:'Português',
  vi:'Tiếng Việt',th:'ไทย',hi:'हिन्दी',tr:'Türkçe',ar:'العربية',
  zh:'简体中文',ko:'한국어',ja:'日本語',ms:'Bahasa Melayu',id:'Bahasa Indonesia'
}
const columns=['ru','en','de','es','fr']
const codes=Object.keys(languages)
const key='parovozy-language'
function detect(){
  if(typeof window==='undefined')return 'ru'
  let saved
  try{saved=localStorage.getItem(key)}catch{}
  const url=new URLSearchParams(location.search).get('lang')
  const browser=navigator.languages.map(code=>code.split('-')[0])
  return [url,saved,...browser].map(code=>code?.toLowerCase().split('-')[0]).find(code=>codes.includes(code))??'en'
}
export const lang=detect()
export async function loadPack(code){
  if(!codes.includes(code))throw Error('Unknown language')
  if(!columns.includes(code))return import('./locales/'+code+'.mjs')
  return {campaign:code==='ru'?null:(await import('./locales/campaign-'+code+'.mjs')).default}
}
export const pack=await loadPack(lang)
export const copy=pack.campaign
export const rtl=lang==='ar'
export const routeArrow=rtl?' ← ':' → '
export const count=(n,total,of)=>pack.formatCount?.(n,total)??n+' '+of+' '+total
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
  const text=pack.ui?pack.ui[key]:row[columns.indexOf(lang)]
  if(row.length!==columns.length||!text)throw Error('Translation missing for '+key)
  return [key,text]
}))
