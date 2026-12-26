// Run before the deck so a missing asset, including app.js, still has a retry.
;(()=>{
  const panel=document.querySelector('#loadError')
  const message=panel.querySelector('[role=status]')
  const retry=panel.querySelector('a')
  const en=new URL(location.href).searchParams.get('lang')==='en'
  if(en){
    document.documentElement.lang='en'
    panel.querySelector('h1').textContent='Reply Deck'
  }
  message.textContent=en?'Loading prompts…':'正在载入题库…'
  retry.textContent=en?'Reload':'重新加载'
  retry.hidden=true
  retry.onclick=e=>{
    e.preventDefault()
    location.reload()
  }
  // A stalled request can delay DOMContentLoaded indefinitely.
  const timer=setTimeout(()=>{
    message.textContent=en?'Still loading. You can retry.':'加载时间较长，可以重新试试。'
    retry.hidden=false
  },8000)
  document.addEventListener('DOMContentLoaded',()=>{
    clearTimeout(timer)
    if(panel.hidden)return
    message.textContent=en?"Couldn't load the deck. Please try again.":'题库未能载入，请重新试试。'
    retry.hidden=false
  })
})()
