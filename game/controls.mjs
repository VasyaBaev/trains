const icons={
  sound:'<path d="M4 9h4l5-4v14l-5-4H4z M16 8q4 4 0 8 M19 5q7 7 0 14"/>',
  silent:'<path d="M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6"/>',
  full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
  back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
  pause:'<path stroke-width="4.5" d="M8 6v12m8-12v12"/>',
  book:'<path d="M5 4h14v16H5zM9 8h6m-6 4h6m-6 4h4"/>',
  map:'<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
  next:'<path d="M4 12h16m-7 7 7-7-7-7"/>',
  expand:'<path d="M5 13v6h6M19 11V5h-6M5 19 19 5"/>',
  restore:'<path d="M9 4v5H4m11-5v5h5M4 15h5v5m11-5h-5v5"/>',
  near:'<path d="M6 9v9h9M6 18 18 6"/>',
  far:'<path d="M9 6h9v9M6 18 18 6"/>',
  close:'<path d="M6 6l12 12M18 6 6 18"/>'
}
export const icon=name=>`<svg aria-hidden="true" data-icon="${name}" viewBox="0 0 24 24">${icons[name]}</svg>`
export const round=(cmd,id,title)=>`<button class="round" data-act="${cmd}" title="${title}" aria-label="${title}">${icon(id)}</button>`
export const button=(cmd,title,type='primary')=>{
  const prefix=title.startsWith('<svg')?title.slice(0,title.indexOf('</svg>')+6):''
  return `<button class="btn ${type}" data-act="${cmd}">${prefix}<span class="label">${title.slice(prefix.length)}</span></button>`
}
