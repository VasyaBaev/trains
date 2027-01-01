const key='parovozy-v1'
export function profile(storage,limit=33){
  let saved
  try{saved=JSON.parse(storage?.getItem(key))}catch{}
  const value={
    completed:Number.isInteger(saved?.completed)?Math.max(0,Math.min(limit,saved.completed)):0,
    audio:saved?.audio!==false
  }
  return {
    value,
    save(){
      try{storage.setItem(key,JSON.stringify(value));return true}
      catch{return false}
    },
    complete(id){
      if(id===value.completed && id<limit)value.completed++
      return this.save()
    }
  }
}
