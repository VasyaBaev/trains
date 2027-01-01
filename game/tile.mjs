// У вокзалов лист 2×5, у паровозов — 3×3.
export function tile(name,id){
  const cols=name==='stations'?2:3,rows=cols===2?5:3
  return `<span aria-hidden="true" class="tile ${name}" style="background-position:${100*(id%cols)/(cols-1)}% ${100*Math.floor(id/cols)/(rows-1)}%"></span>`
}
