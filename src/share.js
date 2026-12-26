// Render entirely on-device. Only a language choice and a public note ID enter the URL.
;(()=>{
  const $=s=>document.querySelector(s)
  const dialog=$('#shareSheet')
  let serial=0, previewUrl
  const ink='#202023',yellow='#ffdf58',paper='#fbf9f2'
  const font='system-ui, "PingFang SC", "Microsoft YaHei", sans-serif'
  const lineBreak=(ctx,text,max)=>{
    const lines=[]
    let line=''
    for(const token of text.match(/[a-zA-Z0-9’'-]+|./gu)||[]){
      const next=line+token
      if(line&&ctx.measureText(next).width>max && !/^[，。？！、”.,!?:]$/u.test(token)){
        lines.push(line.trimEnd())
        line=token.trimStart()
      }else line=next
    }
    return [...lines,line.trimEnd()]
  }
  const drawQR=(ctx,url,x,y,size)=>{
    const [width,bits]=window.replyQR[url]
    const bytes=atob(bits),cell=Math.floor(size/(width+8))
    const pad=Math.floor((size-width*cell)/2)
    ctx.fillStyle='#fff'
    ctx.fillRect(x,y,size,size)
    ctx.fillStyle=ink
    for(let i=0;i<width*width;i++)if((bytes.charCodeAt(i>>3)>>(i%8))&1)
      ctx.fillRect(x+pad+i%width*cell,y+pad+Math.floor(i/width)*cell,cell,cell)
  }
  function render(card,replies,url,en){
    const canvas=document.createElement('canvas')
    canvas.width=1080
    const c=canvas.getContext('2d')
    const face=(n,b=600)=>{c.font=b+' '+n+'px '+font}
    const wrap=(text,n,w)=>{face(n,750);return lineBreak(c,text,w)}
    const title=wrap('“'+card.question+'”',66,848)
    const scene=wrap(card.scene,39,850)
    const blocks=replies.map(r=>{
      const lines=wrap(r.text,48,850)
      return {r,lines,h:151+lines.length*68}
    })
    const head=124+scene.length*55+title.length*88
    const foot=174+head+blocks.reduce((s,b)=>s+b.h+38,0)
    canvas.height=foot+383
    const rect=(x,y,w,h,color)=>{
      c.fillStyle=color
      c.beginPath()
      c.roundRect(x,y,w,h,48)
      c.fill()
    }
    const panel=(y,h,color)=>{
      rect(75,y+11,942,h,ink)
      rect(65,y,942,h,color)
      c.strokeStyle=ink;c.lineWidth=6;c.stroke()
    }
    const label=(text,x,y,n,b=650,color=ink)=>{
      face(n,b);c.fillStyle=color;c.fillText(text,x,y)
    }
    c.fillStyle=paper;c.fillRect(0,0,1080,canvas.height)
    const logo=$('h1 img')
    if(logo.naturalWidth&&(location.protocol!=="file:"||logo.src.startsWith("data:")))c.drawImage(logo,65,43,98,88)
    label(en?'Reply Deck':'接话小抄',187,112,61,900)
    c.textAlign='right'
    label(card.category+'  /  '+card.source.date,1005,109,34)
    c.textAlign='left'
    panel(163,head,yellow)
    scene.forEach((s,i)=>label(s,110,241+i*55,39))
    title.forEach((s,i)=>label(s,110,271+scene.length*55+i*88,66,850))
    let y=163+head+38
    for(const {r,lines,h} of blocks){
      panel(y,h,'#fff')
      const calm=r.kind==='calm'
      const name=calm?(en?'Tactful':'高情商回复'):(en?'Playful':'搞笑神回复')
      face(41,800)
      rect(109,y+60,c.measureText(name).width+22,26,calm?'#b7e0ff':'#ffcab2')
      label(name+(r.nested?(en?' · In thread':' · 楼中楼'):''),119,y+78,41,800)
      c.textAlign='right'
      const score=en?r.likes?.replace(/([\d.]+)万/,(_,n)=>Math.round(Number(n)*10)+'k'):r.likes
      if(score)label('♥ '+score+(en?' likes':' 赞'),951,y+78,36,750,'#a33827')
      c.textAlign='left'
      lines.forEach((s,i)=>label(s,115,y+155+i*68,48,650))
      y+=h+38
    }
    drawQR(c,url,64,foot+20,256)
    label(en?'Scan for the full conversation':'扫码看这道题的全部回法',354,foot+102,40,800)
    label(en?'Translated from Xiaohongshu':'选自小红书评论区 · 赞数为采集时记录',354,foot+173,33)
    label(en?'Likes on the original comments':'接话小抄 · 精选版',354,foot+231,32,550,'#565048')
    label(url,68,foot+322,29,620)
    return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG')),'image/png'))
  }
  $('#closeShare').onclick=()=>dialog.close()
  dialog.onclick=e=>{
    if(e.target!==dialog)return
    const box=dialog.getBoundingClientRect()
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close()
  }
  function clearPreview(){
    serial++
    $('#poster').removeAttribute('src')
    if(previewUrl)URL.revokeObjectURL(previewUrl)
  }
  // A queued close event must not discard a newly opened prompt's image.
  dialog.onclose=()=>{if(!dialog.open)clearPreview()}
  window.openShare=async(card,replies,en,track)=>{
    clearPreview()
    const t=(a,b)=>en?b:a
    const url='https://reply.xiaosang.cc/'+(en?'?lang=en':'')+'#'+card.id
    const active=++serial
    const status=text=>{$('#shareStatus').textContent=text}
    const field=$('#shareUrl'),save=$('#savePNG'),native=$('#native')
    field.value=url
    field.onclick=()=>field.select()
    field.setAttribute('aria-label',t('本题链接','Prompt link'))
    $('#poster').alt=t('本题分享图','Share card')
    $('#shareTitle').textContent=t('分享本题','Share prompt')
    $('#closeShare').setAttribute('aria-label',t('关闭','Close'))
    save.textContent=t('保存图片','Save PNG')
    native.textContent=t('分享','Share')
    $('#copyLink').textContent=t('复制链接','Copy link')
    native.hidden=true;save.disabled=true
    status(t('正在生成分享图…','Preparing the image…'))
    dialog.showModal()
    track('share_card_open')
    $('#copyLink').onclick=async()=>{
      try{
        await navigator.clipboard.writeText(url)
        status(t('已复制本题链接','Link copied'))
        track('share_link_copy')
      }catch{
        field.focus();field.select()
        status(t('已选中链接，请手动复制','Link selected. Copy it manually.'))
      }
    }
    try{
      await document.fonts.ready
      const blob=await render(card,replies,url,en)
      if(active!==serial)return
      previewUrl=URL.createObjectURL(blob)
      $('#poster').src=previewUrl
      save.disabled=false
      status(t('长按图片保存，也可以复制链接。','Save the image or copy the link.'))
      const name='reply-'+card.id+'.png'
      save.onclick=()=>{
        const a=document.createElement('a')
        a.href=URL.createObjectURL(blob);a.download=name
        document.body.append(a);a.click();a.remove()
        setTimeout(()=>URL.revokeObjectURL(a.href),30000)
        track('share_card_download')
        status(t('已请求下载。如未保存，请长按图片。','Download requested. You can also long-press the image.'))
      }
      if(window.File&&navigator.share&&navigator.canShare){
        const files=[new File([blob],name,{type:blob.type})]
        if(!navigator.canShare({files}))return
        native.hidden=false
        native.onclick=async()=>{
          try{
            await navigator.share({files,title:document.title,url})
            track('share_card_native')
            status(t('已分享','Shared'))
          }catch(e){
            status(e.name==='AbortError'?t('已取消分享','Sharing canceled'):t('请保存图片或复制链接','Save the image or copy the link.'))
          }
        }
      }
    }catch{
      if(active===serial&&save.disabled)status(t('图片生成失败，仍可复制链接。','Image unavailable. Copy the link instead.'))
    }
  }
})()
