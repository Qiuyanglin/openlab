// Aggregate only on the approved Pages deployment. No client ID, query or hash leaves the browser.
;(()=>{
 const footer=document.getElementById('viewCount')
 if(!window.LIBRARY||!footer||location.origin!=='https://qiuyanglin.github.io'||
    !['/openlab/','/openlab/index.html'].includes(location.pathname)||window.LIBRARY.local)return
 const url='https://countapi.mileshilliard.com/api/v1/hit/fics_openlab_qiuyanglin_525548d_pv'
 let previous,highest=null,serial=0
 const display=(value,hint)=>{
   footer.hidden=false
   footer.textContent='累计浏览量 '+value
   footer.title=hint||'打开、刷新或切换页面均计入浏览量'
 }
 async function hit(){
   const request=++serial
   if(highest===null)display('…')
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),6500)
   try{
     const response=await fetch(url,{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal})
     if(!response.ok)throw Error()
     const {value}=await response.json()
     if(!['number','string'].includes(typeof value)||!/^\d+$/.test(String(value))||!Number.isSafeInteger(Number(value)))throw Error()
     highest=Math.max(highest??0,Number(value))
     display(highest.toLocaleString('zh-CN'))
   }catch{
     // A failed response may still have incremented the remote value. Never retry a hit.
     if(request===serial)display(highest===null?'暂不可用':highest.toLocaleString('zh-CN'),'统计服务连接失败，暂时无法刷新')
   }finally{clearTimeout(timeout)}
 }
 window.openLabView=key=>{
   if(key===previous)return
   previous=key
   hit()
 }
})()

;
;(()=>{
 const mark='<svg class="cf-mark" viewBox="0 0 124 78" aria-hidden="true"><g transform="translate(6 3)"><circle cx="36" cy="36" r="34" fill="#1250b8" stroke="#9be0ff" stroke-width="2"/><path d="M7 18H65M3 30H69M3 42H69M7 54H65M18 7V65M30 3V69M42 3V69M54 7V65" stroke="#84d4ff" fill="none"/><path d="M30 30h12v12H30Z" fill="#94f0d7"/><path d="M55 46L86 29 116 46 86 63Z" fill="#81c6fa"/><path d="M55 54L86 71 116 54M55 48L86 65 116 48" stroke="#8feddf" stroke-width="3" fill="none"/><path d="M60 33L86 19 112 33 86 47Z" fill="#effaff"/><path d="M70 33L86 24 102 33 86 42Z" fill="#268fbd"/></g></svg>'
 function banner(){
   return '<a class="cf-banner" href="#chip">'+mark+'<span><b>从一片硅到一颗芯片</b><small>12 步交互动画 · 设计、制造、封装与测试</small></span><strong>开始探索 →</strong></a>'
 }
 window.chipBanner=banner
 window.practiceBanner=()=>`<a class="pr-banner" href="#practice">
 <svg viewBox="0 0 64 54" width="57" height="48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M4 35h9v-16h10v16h8M32 10v34l22-17z"/><circle cx="57" cy="27" r="3" fill="white"/><path d="M60 27h4" /><path d="M20 6h28M20 49h28" stroke="#1b9c91" stroke-linecap="round"/></svg>
 <span><b>芯片设计综合实践</b><small>设计一颗 CMOS 反相器，验证它能否按时翻转。</small></span><strong>进入实践 →</strong></a>`
 // The static reading catalogue stays available even if the simulator bundle is unavailable.
 let load
 const deferred=[]
 const blocks=(page,ref)=>['lab','path','chip','practice'].includes(page)||(page==='read'&&ref==='lab')
 const offline='<div class="ol-unavailable" role="status">实验组件未能载入。可以先读课程，或<a href="" data-lab-retry>重新加载</a>。</div>'
 window.labOffline=()=>offline
 // Resolve supplemental links in place. Rendering again would discard a
 // student's search input, reading position or active media player.
 window.labFragment=(method,...args)=>{
   if(window.labBench)return window.labBench[method](...args)
   const slot=deferred.push({method,args})-1
   return `<template data-lab-slot="${slot}"></template>`
 }
 function populate(){
   for(const node of document.querySelectorAll('template[data-lab-slot]')){
    const {method,args}=deferred[node.dataset.labSlot]
    const content=window.labBench[method](...args)
    if(method==='resultsFor'){
     const summary=document.querySelector('.ol-query-summary'),empty=document.querySelector('.ol-if-no-lab')
     if(summary)summary.textContent=content?'已找到相关站内实验':'共 0 项资源'
     if(empty)empty.hidden=!!content
    }
    node.outerHTML=content
   }
   deferred.length=0
 }
 window.ensureLabs=(k,id,render,ref)=>{
   deferred.length=0
   const required=blocks(k,ref)
   if(window.labBench||!(required||['paths','topic','read'].includes(k)||(k==='library'&&id)))return true
   if(!load){
    load=document.createElement('script')
    load.src='./labs.js?v=18'
    let timedOut=false
    const finish=()=>{
     clearTimeout(timer)
     if(!window.labBench){
       window.labBench={unavailable:true,close(){},jump:()=>'',related:()=>'',name:()=> '互动实验',
         resultsFor:()=>'',topic:()=>'<a href="#lab">互动实验 →</a>',open(el){if(el)el.innerHTML=offline}}
     }
     const [page,,from]=location.hash.slice(1).split('/')
     if(blocks(page,from))render()
     else populate()
    }
    const timer=setTimeout(()=>{if(!window.labBench){timedOut=true;finish()}},8000)
    load.onload=()=>{if(!timedOut||!window.labBench?.unavailable)finish()}
    load.onerror=()=>{if(!timedOut)finish()}
    document.head.append(load)
   }
   return !required
 }
 document.addEventListener('click',e=>{if(e.target.closest('[data-lab-retry]')){e.preventDefault();location.reload()}})
})()

;
;(()=>{
 // Navigation stays inside the article. A change of section is not a new page.
 let disconnect
 function mount(item){
  const article=document.querySelector('.paper>.article')
  if(!article)return
  const figures=[...article.querySelectorAll('figure img')]
  const chapters=[...article.querySelectorAll('h2')]
  const bar=document.createElement('div')
  bar.className='reading-tools'
  bar.innerHTML=`<label><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13"/></svg>
    <select aria-label="跳转到章节"><option>文章目录</option></select></label>
    <span aria-label="阅读进度"></span><button type="button" aria-label="回到文章开头" title="回到文章开头"><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3h14m-7 14V7m-5 5 5-5 5 5"/></svg></button>`
  const select=bar.querySelector('select'),progress=bar.querySelector('span')
  chapters.forEach(h=>select.add(new Option(h.textContent.trim())))
  article.before(bar)
  const top=()=>window.scrollTo(0,0)
  bar.querySelector('button').onclick=top
  select.onchange=()=>{
   const h=chapters[select.selectedIndex-1]
   if(h)h.scrollIntoView({block:'start'})
   else top()
  }
  let frame=0
  function measure(){
   frame=0
   const rect=article.getBoundingClientRect(),edge=bar.offsetHeight+12
   const pct=Math.max(0,Math.min(100,Math.round((edge-rect.top)/Math.max(1,rect.height-innerHeight+edge)*100)))
   bar.style.setProperty('--reading-percent',pct+'%')
   progress.textContent=pct+'%'
   let active=0
   for(const h of chapters){
    if(h.getBoundingClientRect().top>edge+8)break
    active++
   }
   if(rect.bottom<=innerHeight+1)active=chapters.length
   if(select.selectedIndex!==active)select.selectedIndex=active
  }
  const update=()=>{if(!frame)frame=requestAnimationFrame(measure)}
  window.addEventListener('scroll',update,{passive:true})
  const observer=new ResizeObserver(update)
  observer.observe(article)
  observer.observe(document.documentElement)
  let viewer
  figures.forEach((img,i)=>{
   const size=window.LIBRARY.figures?.[img.getAttribute('src')]
   if(size){img.width=size[0];img.height=size[1]}
   const btn=document.createElement('button')
   btn.type='button'
   btn.className='figure-open'
   btn.setAttribute('aria-label','放大图 '+(i+1)+' · '+img.alt)
   btn.title='点击查看大图'
   img.replaceWith(btn)
   btn.append(img)
   btn.onclick=()=>{
    if(!viewer)viewer=gallery(article,figures,item.stamp)
    viewer.show(i)
   }
  })
  update()
  disconnect=()=>{
   window.removeEventListener('scroll',update)
   observer.disconnect()
   cancelAnimationFrame(frame)
   viewer?.destroy()
   disconnect=null
  }
 }
 function gallery(article,figures,stamp){
  const dialog=document.createElement('dialog')
  dialog.className='figure-dialog'
  dialog.setAttribute('aria-label','查看大图')
  dialog.innerHTML=`<div class="figure-tools">
   <button type="button" aria-label="上一张" title="上一张">‹</button><span aria-live="polite"></span>
   <button type="button" aria-label="下一张" title="下一张">›</button>
   <button type="button" aria-label="缩小">−</button><button type="button" aria-label="放大">+</button>
   <button type="button" aria-label="关闭大图" autofocus>×</button></div>
   <div class="figure-viewport" tabindex="0" aria-label="图片，可滚动查看细节"><div><img alt=""></div></div>
   <div class="figure-caption"></div>`
  document.body.append(dialog)
  const [prev,next,minus,plus,close]=dialog.querySelectorAll('button')
  const viewport=dialog.querySelector('.figure-viewport'),image=viewport.querySelector('img')
  const caption=dialog.querySelector('.figure-caption'),status=dialog.querySelector('.figure-tools span')
  if(stamp){
   const wrap=viewport.firstElementChild
   wrap.classList.add('marked')
   wrap.style.setProperty('--stamp',article.style.getPropertyValue('--stamp'))
   const credit=document.createElement('strong')
   credit.textContent=stamp
   caption.before(credit)
  }
  let index=0,zoom=1
  function scale(level){
   const x=(viewport.scrollLeft+viewport.clientWidth/2)/zoom
   const y=(viewport.scrollTop+viewport.clientHeight/2)/zoom
   zoom=level
   viewport.classList.toggle('is-zoomed',zoom>1)
   viewport.style.setProperty('--magnification',zoom)
   minus.disabled=zoom===1
   plus.disabled=zoom===4
   viewport.scrollTo(x*zoom-viewport.clientWidth/2,y*zoom-viewport.clientHeight/2)
  }
  function display(i){
   if(!figures[i])return
   index=i
   const original=figures[i]
   image.alt=original.alt
   image.src=original.currentSrc||original.src
   const text=original.closest('figure').querySelector('figcaption')
   caption.replaceChildren(...(text?[text.cloneNode(true)]:[original.alt]))
   caption.scrollTop=0
   status.textContent=(i+1)+' / '+figures.length
   prev.disabled=i===0
   next.disabled=i===figures.length-1
   prev.hidden=next.hidden=figures.length===1
   scale(1)
  }
  prev.onclick=()=>display(index-1)
  next.onclick=()=>display(index+1)
  minus.onclick=()=>scale(zoom/2)
  plus.onclick=()=>scale(zoom*2)
  image.onclick=()=>scale(zoom===1?2:1)
  close.onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  dialog.onkeydown=e=>{
   if(zoom!==1||e.altKey||e.ctrlKey||e.metaKey)return
   if(e.key==='ArrowRight')display(index+1)
   if(e.key==='ArrowLeft')display(index-1)
  }
  return {show(i){display(i);dialog.showModal()},destroy(){dialog.close();dialog.remove()}}
 }
 window.openLabReader={mount,close:()=>disconnect?.()}
})()

;
(()=>{
'use strict'
if(!window.LIBRARY || !window.setupLearning || !window.setupStudy){
 const note=document.querySelector('.ol-start [role="status"]')
 if(note)note.textContent='课程目录未能载入。请重新加载，或先查看下方的公开资料。'
 return
}
const $=s=>document.querySelector(s),root=$('#root'),{items,local,text}=window.LIBRARY, index=new Map(items.map(i=>[i.id,i]))
const E=s=>String(s??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const U=s=>encodeURIComponent(s||''),decode=s=>{try{return decodeURIComponent(s||'')}catch{return ''}}
const svg=(d,n=20,v=24)=>`<svg width="${n}" height="${n}" viewBox="0 0 ${v} ${v}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const icon=(k,n)=>svg(({search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',book:'<path d="M12 6Q6 2 2 5v15q5-3 10 0 5-3 10 0V5q-5-3-10 1v14"/>',save:'<path d="M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-4-7 4z"/>',play:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M10 9v6l5-3z" fill="currentColor"/>',doc:'<path d="M5 2h10l4 4v16H5zM14 2v5h5M9 12h6M9 16h6"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',lab:'<path d="M8 3h8M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8"/>',check:'<path d="m4 12 5 5L20 6"/>',list:'<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>',new:'<path d="M14 4h6v6M20 4l-9 9M9 5H4v15h15v-5"/>',plus:'<path d="M12 5v14M5 12h14"/>'})[k],n)
const routes=window.LIBRARY.routes
const questions=[
 ['相位裕度看起来正常，为什么阶跃响应还有振铃？','先确认环路分析与瞬态仿真的输入共模、负载、反馈配置是否相同。减小阶跃幅度，再比较波形，区分小信号响应和压摆率限制。全差分电路还要对照主环路与共模反馈环路。',['e02','l01','a18','a19','a20']],
 ['光刻后，怎样判断问题出在胶层还是后续工艺？','把显影后和图形转移后的同一位置分开记录。先看胶开口有没有残留、侧壁轮廓是否合适，再对照沉积方向或刻蚀后的截面。只看最后一张俯视图，很难定位缺陷出现的步骤。',['e03','e04','p07','p01','p05','p02']],
 ['S11 和 S21 分别看什么？','以端口 1 为激励、其余端口按参考阻抗匹配时，S11 表示端口 1 的反射，S21 表示传到端口 2 的响应。先核对频率、参考阻抗和校准参考面，再比较两次测量。',['r02','r03']],
 ['组合逻辑的仿真结果不对，先检查哪里？','先用最小输入组合复现问题，再把预期输出写成真值表。对照端口位宽、选择信号、位序，以及每个组合分支是否都对输出赋值。',['d01','d02','d03']],
 ['退火后方阻降低，能直接判断原因吗？','仅凭方阻还难以区分导电层厚度、载流子浓度和迁移率等因素。先核对导电层、测点及几何条件，再决定是否需要独立的厚度和输运测量。',['e04','p09','p11','m07']],
 ['如何整理第一篇论文笔记？','先写清研究问题，再挑一张图解释方法，最后用一组带测试条件的数据说明结论。保留出处和页码，写下自己仍有疑问的一点。',['l04','l05','a01','a69']]
]
const institute=$('#institute')||$('footer a[href*="fics.fudan.edu.cn"]'),footOrigin=$('#footOrigin')||$('.foot>span')
const nav=[['home','首页'],['areas','专业分区'],['paths','学习路线'],['courses','课程与视频'],['library','知识库'],['lab','互动实验']]
$('#nav').innerHTML=nav.map(([key,label])=>`<a href="#${key}">${label}</a>`).join('')

$('.hamburger').innerHTML=icon('menu')
let timer
// Quota errors can leave an older value readable even after the write failed.
const memory=new Map()
function list(key){
 if(memory.has(key))return memory.get(key)
 try{
  const value=JSON.parse(localStorage.getItem('fics.'+key)||'[]')
  return Array.isArray(value)?value:[]
 }catch{return []}
}
function toggle(key,id){
 const a=new Set(list(key));a.has(id)?a.delete(id):a.add(id)
 try{localStorage.setItem('fics.'+key,JSON.stringify([...a]));memory.delete(key)}
 catch{memory.set(key,[...a])}
 return a.has(id)
}
function notifyChange(key,msg){notify(msg+(memory.has(key)?'。浏览器存储受限，本次更改仅在当前页面打开期间有效。':''))}
function notify(msg){clearTimeout(timer);$('#toast').textContent=msg;$('#toast').className="on";timer=setTimeout(()=>$('#toast').className='',2100)}
function link(href,label,cls='btn'){return `<a class="${cls}" href="${E(href)}" rel="noopener noreferrer" target="_blank">${label}</a>`}
function saveBtn(id){const on=list('saved').includes(id);return `<button class="save ${on?'on':''}" data-save="${id}" aria-label="${on?'取消收藏':'收藏'}" title="${on?'取消收藏':'收藏'}" aria-pressed="${on}">${icon('save',19)}</button>`}
function search(val=''){return `<form role="search" class="search" id="search">${icon('search',23)}<input name="q" type="search" aria-label="搜索知识库" value="${E(val)}" placeholder="搜索知识点、课程、论文或实验问题…" autocomplete="off"><button type="submit" class="btn">搜索</button></form>`}
function smallArt(id){
 const html={
 analog:'<path d="M42 20V68L78 44ZM48 34H56M48 54H56M52 50V58M6.5 34H10l2-5 4 10 4-10 4 10 4-10 2 5H42M78 44H89.5M35 34V10H49l2-5 4 10 4-10 4 10 4-10 2 5H84V44M42 54H29V63M21 63H37M24 67H34M27 71H31"/><g fill="currentColor" stroke="none"><circle cx="35" cy="34" r="2.6"/><circle cx="84" cy="44" r="2.6"/></g><circle cx="4" cy="34" r="2.5"/><circle cx="92" cy="44" r="2.5"/>',
 digital:'<path d="M8 18h12v-9h15v18h15V9h15v18h15v-9h9M8 44h19V33h8a11 11 0 010 22h-8V44M8 50h19M46 44h17v-6h15v12h11M8 69h28V59h15v10h25V59h13"/>',
 rf:'<path d="M7 39h82M48 9v60M8 39q6-12 12 0t12 0 12 0 12 0 12 0 12 0 10 0"/><path d="M25 14q-24 25 0 50M71 14q24 25 0 50M32 21q-17 18 0 36M64 21q17 18 0 36"/>',
 fab:'<path d="m8 51 39-16 40 16-40 19zM8 51v5l39 19 40-19v-5M8 38l39 18 40-18-40-17zM8 24l39 18 40-18-40-17zM22 18l40 17M37 12l40 17M22 30l39-17M34 36l40-17"/>',
 eda:'<path d="M12 9h70v61H12zM19 16h26v17H19zM52 16h23v26H52zM19 41h15v22H19zM42 50h33v13H42zM6 38h36v6h6V24h8M64 5v22h-6M84 55H55v14"/><circle cx="55" cy="24" r="2"/><circle cx="55" cy="55" r="2"/>',
 devices:'<path d="M8 35h80v31H8zM14 35v14h20V35m28 0v14h20V35M30 30h36v5H30zM35 17h26v13H35zM22 35V19H11m37-2V6m26 29V19h11M48 66v9"/><path stroke-dasharray="3 4" d="M34 41h28"/>',
 materials:'<path d="M10 10v56h79M14 60l9-2 5-12 3 12 7-1 5-44 4 44 8 1 4-24 3 22 9 2 3-10 4 11h7"/><path stroke-dasharray="3 5" d="M43 13H10m49 21H10"/>',
 paper:'<path d="M18 10h39l16 16v43H18zM57 10v16h16M30 35h30M30 47h30M30 59h20"/>',
 board:'<rect x="11" y="10" width="70" height="58" rx="5"/><rect x="34" y="26" width="25" height="25"/><path d="M18 31h16M18 42h16M59 33h14M59 45h14M42 26V15M51 26V15M42 51v9M51 51v9"/>'
 }[id]
 return `<svg class="sketch" viewBox="0 0 96 80" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${html}</svg>`
}
function pathCard(r){
 const progress=new Set(list('progress'))
 const done=r.steps.filter(s=>progress.has(r.id+s.key)).length
 const next=done&&r.steps.find(s=>!progress.has(r.id+s.key))
 const experiments=new Set(r.steps.flatMap(s=>s.labs.map(([id])=>id))).size
 return `<a class="route ${r.tone}" href="#path/${r.id}${next?'/'+next.key:''}">${smallArt(r.id)}<h3>${r.name}</h3><p>${r.brief}</p><small>${icon('list',16)} ${done?`已完成 ${done}/${r.steps.length}`:`${r.steps.length} 个阶段`}<span class="route-count"> · ${experiments} 个实验</span></small></a>`
}

const topics=[
 ['analog','模拟电路','运放、反馈与数据转换','blue','circuit05','e02','circuit02','借助开源仿真环境理解放大器的偏置、增益和稳定性。'],
 ['digital','数字设计','逻辑、RTL 与处理器','teal','d04','d02','d03','从一张真值表开始，写出能通过仿真的 Verilog 模块。'],
 ['rf','射频电路','匹配、噪声与收发机','violet','design08','r01','r03','用双端口测量和史密斯圆图解释射频信号如何传输。'],
 ['eda','EDA 与版图','VLSI 与时序验证','orange','eda01','eda02','eda04','沿一条信号路径，理解网表如何变成可验证的版图。'],
 ['devices','半导体器件','PN 结与 MOS 器件','violet','nano09','nano10','nano11','从能带、偏置和电荷分布出发，读懂器件的特性曲线。'],
 ['fab','微纳工艺','光刻、刻蚀与封装','blue','nano01','nano02','nano03','用截面图追踪晶圆加工、硅通孔与先进封装，理解工艺参数怎样影响器件和互连。'],
 ['materials','材料表征','显微、衍射与测量','teal','nano05','nano06','nano07','从研究问题选择测量方法，区分仪器信号和材料结论。'],
 ['board','工程测试','PCB 与仪器自动化','orange','pcb01','pcb02','circuit09','从原理图和电路板走线，到测试记录与自动化采集。']
].map(([id,name,brief,tone,course,video,lab,goal])=>({id,name,brief,tone,course,video,lab,goal}))
const kinds=['系统课程','视频讲解','讲义与教程','应用笔记','动手实验','开源工具','论文精读','工具与模板','制度与指南']
const areas=[...topics.map(t=>t.name),'科研通识',...(local?['校园生活']:[])]
const markedSource=items.find(x=>x.stamp)
const field=x=>x.area||x.cat
const inArea=t=>items.filter(x=>field(x)==t.name)
const topicFor=x=>topics.find(t=>t.name==field(x))
const byId=id=>topics.find(t=>t.id==id)
const supplement={
 d04:[['第 6 章 · 注释讲义','https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c6/c6s1/'],['状态机视频','https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c6/c6s2/'],['练习与解答','https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c6/c6s3/']],
 fab01:[['按材料与设备查找','https://snfguide.stanford.edu/']],
 design05:[['流程脚本仓库','https://github.com/The-OpenROAD-Project/OpenROAD-flow-scripts']],
 circuit05:[['课程环境说明','https://iic-jku.github.io/analog-circuit-design/']]
}
function topicCard(t){
 const list=inArea(t)
 return `<a class="topiccard ${t.tone}" href="#topic/${t.id}"><div><h3>${t.name}</h3><span>${t.brief}</span></div>${smallArt(t.id)}<small>${list.length} 项资源</small></a>`
}
// The full subject directory uses technical illustrations. The small, line-art
// topic glyphs stay on the homepage where the emphasis is on quick navigation.
function subjectCover(id){
 const palette={
  analog:['#061f53','#0f518e','#57e7ff'],digital:['#042944','#095360','#6ef5db'],
  rf:['#1b1552','#412888','#b9acff'],eda:['#0d1b32','#203957','#ffa866'],
  devices:['#191550','#3c347c','#cec2ff'],fab:['#0b265e','#15457d','#95daff'],
  materials:['#05273b','#105367','#4ce9d9'],board:['#10243e','#28445c','#ffc17c']
 }[id]
 const [back,glow,c]=palette,prefix='atlas-'+id
 const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const line=(d,col=c,w=2,props='')=>`<path d="${d}" stroke="${col}" fill="none" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${props}/>`
 const rect=(x,y,w,h,fill,props='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${props}/>`
 const dot=(x,y,r,fill,props='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${props}/>`
 const series=(n,point)=>seq(n,i=>(i?'L':'M')+point(i/(n-1)).map(x=>+x.toFixed(2)).join(','))
 const gradient=(key,colors)=>`<linearGradient id="${prefix}-${key}" x1="0%" y1="0%" x2="95%" y2="65%">${seq(colors.length,i=>`<stop offset="${i/(colors.length-1)}" stop-color="${colors[i]}"/>`)}</linearGradient>`
 const fade=(key)=>'url(#'+prefix+'-'+key+')'
 const pi=Math.PI,cos=Math.cos,sin=Math.sin
 let art='',defs=gradient('bg',[back,glow])+gradient('metal',['#387db9','#94e3f7','#7381e5','#5ba8e3','#adf0ff'])
 const grid=seq(18,i=>line('M'+(i*24+6)+' 0v180',c,.8))+seq(8,i=>line('M0 '+(6+i*24)+'h420',c,.8))
 if(id==='analog'){
   const wave=(a,phase)=>series(280,u=>[420*u,90-a*sin(u*5*pi-phase)])
   art=line('M0 90H420M210 0V180',c,1.3,'opacity=".6"')+seq(70,i=>line('M'+6*i+' 87v6',c,1.2,'opacity=".6"'))
   art+=line(wave(24,.18),'#ffca81',2.4)+line(wave(59,.72),c,12,'opacity=".1"')+line(wave(59,.72),c,3.8)
   art+=seq(5,i=>dot((.72+pi/2+i*pi)*84/pi,90-59*(-1)**i,4,'#fff'))
 }else if(id==='digital'){
   art=seq(8,i=>line('M'+(i*56+14)+' 15v150',c,1,'stroke-dasharray="4 5" opacity=".52"'))
   const channel=(bits,y,col)=>line('M-14 '+(y-bits[0]*22)+Array.from(bits,v=>'V'+(y-v*22)+'h'+448/bits.length).join(''),col,3)
   art+=channel('0101010101010101',45,c)+channel('0011110000111100',88,'#9bceff')+channel('0000111111110000',131,'#fff')
   art+=rect(238,12,56,156,c,'opacity=".1"')+line('M238 10V170','#ffca72',2)+dot(238,23,4,'#ffca72')+dot(238,88,4,'#ffca72')
   art+=seq(8,i=>`<text x="${14+56*i}" y="161" fill="${c}" font-family="monospace" font-size="15" text-anchor="middle">${'00111100'[i]}</text>`)
 }else if(id==='rf'){
   // Polar directivity of two uniform arrays, normalized to their broadside gain.
   const polar=(n,theta)=>{
    const a=pi*.5*sin(theta),v=Math.abs(a)<1e-8?1:Math.abs(sin(n*a)/(n*sin(a)))
    const r=145*Math.sqrt(v)
    return [210+r*cos(theta),90+r*sin(theta)]
   }
   art=seq(6,i=>dot(210,90,25*(i+1),'none','stroke="'+c+'" opacity=".36"'))+seq(12,i=>line('M210 90l'+(cos(i*pi/6)*230)+' '+(sin(i*pi/6)*230),c,.9,'opacity=".42"'))
   const path=series(721,u=>polar(6,2*pi*u))
   art+='<path d="'+path+'" fill="'+c+'" opacity=".22"/>'+line(series(361,u=>polar(3,2*pi*u)),'#ffcf86',1.8,'stroke-dasharray="5 6"')+line(path,'#e1ddff',2.9)+dot(210,90,4,'#fff')
 }else if(id==='eda'){
   const block=(x,y,w,h,n,col)=>rect(x,y,w,h,col,'fill-opacity=".12" stroke="'+col+'" stroke-width="1.4"')+seq(n,i=>line('M'+(x+6)+' '+(y+6+i*(h-12)/Math.max(1,n-1))+'h'+(w-12),col,1.8,'opacity=".62"'))
   art=seq(2,i=>seq(5,j=>block(16+308*i,4+36*j,80,30,4,'#90ccff')))
   art+=block(123,18,85,91,13,c)+block(216,18,75,43,5,'#ffda9d')+block(216,69,75,40,5,'#b59fff')+block(123,117,168,45,6,'#76e2da')
   art+=seq(2,i=>`<g transform="translate(${i?420:0} 0) scale(${i?-1:1} 1)">${seq(9,j=>{
     const x=101+7*(j%3),y=8+19*j,end=20+17*j
     return line('M80 '+y+'H'+x+'V'+end+'H134',j%3?'#d9aa75':'#7de4df',1.7)+dot(134,end,2.4,'#ffe7be')
   })}</g>`)
   art+=line('M112 0V9H305V171H112V180','#ffd293',2)
 }else if(id==='devices'){
   // Side view of a planar nMOS. The gate is insulated from the channel.
   defs+='<pattern id="'+prefix+'-doping" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M4 6h4" stroke="#f8f3ff" stroke-width="1.6"/></pattern>'
   art=rect(0,83,420,97,'#756cd1')+rect(0,136,420,44,fade('doping'),'opacity=".48"')
   art+='<path d="M50 83H150V104Q150 126 128 126H72Q50 126 50 104ZM270 83H370V104Q370 126 348 126H292Q270 126 270 104Z" fill="#75cfed"/>'
   art+=seq(2,i=>seq(5,j=>line('M'+(64+220*i+18*j)+' 104h8m-4 -4v8',back,1.8)))
   art+=rect(140,72,140,11,'#ebefff')+rect(140,42,140,30,'#f8b882')+rect(150,83,120,5,'#59f7e0')
   art+=seq(3,i=>rect(85+110*i,-3,30,i===1?45:86,'#afc0ef')+rect(85+110*i,-3,9,i===1?45:86,'#e0e5ff'))
   art+=line('M0 83H50M370 83H420','#fff',2)+seq(6,i=>dot(159+i*20,94,2.3,'#c7ffff'))
 }else if(id==='fab'){
   defs+='<clipPath id="'+prefix+'-disc"><path d="M-6 146A146 146 0 1 1 6 146L0 138Z"/></clipPath>'
   art='<g transform="translate(210 96) scale(1 .51)">'+dot(0,9,147,'#4776c8')+dot(0,5,147,'#c3dcff')+'<g clip-path="url(#'+prefix+'-disc)">'+rect(-150,-150,300,300,fade('metal'))+'<g transform="rotate(-24)">'+seq(18,i=>seq(18,j=>{
     const x=-171+19*i,y=-171+19*j
     return rect(x,y,17,17,(i+j)%7===0?'#384fbd':'#153f8a','opacity=".59"')+rect(x+2,y+2,8,7,'#a4e7ff','opacity=".42"')
   }))+'</g></g>'+dot(0,0,146,'none','stroke="#addbff" stroke-width="2.4"')+'</g>'
   art+=line('M33 25h23m-11.5 -11v22M363 152h23m-11.5 -11v22','#d9faff',1.5)
 }else if(id==='materials'){
   const peaks=[[.14,31,.009],[.255,56,.015],[.34,26,.008],[.44,124,.012],[.52,25,.007],[.66,84,.012],[.73,34,.007],[.86,45,.011]]
   const spectrum=u=>152-9*Math.exp(-4*u)-peaks.reduce((s,[x,h,w])=>s+h/(1+((u-x)/w)**2),0)
   const d=series(421,u=>[420*u,spectrum(u)+Math.sin(811*u)*1.3])
   art='<path d="'+d+'V168H0Z" fill="'+c+'" opacity=".18"/>'+line(d,c,2.8)
   art+=peaks.map(([x])=>line('M'+420*x+' 166v-8','#ffd38d',2.8)).join('')+line('M0 168H420',c,1.2)
 }else if(id==='board'){
   art=seq(2,i=>`<g transform="translate(${i?420:0} 0) scale(${i?-1:1} 1)">${seq(8,j=>{
    const y=34+j*16,a=j<4?-1:1,x=126-Math.abs(3.5-j)*8
    return line('M156 '+y+'H'+x+'l-28 '+28*a+'H0',c,2.5)+dot(x-46,y+28*a,5,'#17324a','stroke="'+c+'" stroke-width="2.2"')+rect(141,y-3,17,6,'#ffd9a8')
   })}</g>`)
   art+=seq(6,i=>rect(166+16*i,0,7,180,'#e7ab67'))+rect(155,20,110,140,'#06162b','rx="7" stroke="#80abcb" stroke-width="1.8"')+rect(164,29,92,122,'#162f46','rx="3"')+dot(177,43,5,'#f1d098')
   art+=seq(2,i=>seq(3,j=>rect(35+i*330,68+j*17,20,8,'#141c28','rx="2" stroke="#e9dcc2" stroke-width="1.6"')))
 }
 return `<svg class="subject-cover" aria-hidden="true" viewBox="0 0 420 180"><defs>${defs}</defs>${rect(0,0,420,180,fade('bg'))}<g opacity=".16">${grid}</g>${art}</svg>`
}
function subjectDirectory(){
 return `<div class="grid8 subject-directory">${topics.map(t=>`<a class="subject-entry" href="#topic/${t.id}">
   ${subjectCover(t.id)}
   <div><h3>${t.name}</h3><span>${inArea(t).length} 项资源</span></div><p>${t.brief}</p></a>`).join('')}</div>`
}

// Each column names a concrete destination in that part of the course.
const routeTopics={
 analog:['晶体管与放大器','反馈与滤波','数据转换'],
 digital:['逻辑与 RTL','时序与状态机','计算架构'],
 rf:['接收链与匹配','噪声与混频','采样与发射'],
 fab:['光刻与氧化','刻蚀与掺杂','封装与良率'],
 board:['原理图与测点','供电与采样','眼图与复测'],
 eda:['网表与连接','模型与时序','流水线与互连'],
 devices:['能带与 PN 结','MOS 特性','缩放与失配'],
 materials:['形貌测量','衍射与光谱','薄膜电阻率'],
 paper:['问题与原理图','复核频谱','指标与证据']
}
function trailRow(r,i){
 const progress=new Set(list('progress'))
 const complete=s=>progress.has(r.id+s.key)
 const next=r.steps.find(s=>!complete(s)), done=r.steps.filter(complete).length
 const state=done?(next?'继续学习':'已完成'):'开始学习'
 const node=(part,j)=>{
   const set=r.steps.filter(s=>s.level===part)
   const status=set.every(complete)?'finished':next?.level===part?'current':''
   return `<span class="trail-node ${status}" aria-label="${part} · ${routeTopics[r.id][j]}"><i>${status==='finished'?icon('check',12):''}</i><span>${routeTopics[r.id][j]}</span></span>`
 }
 return `<a class="route ${r.tone}" href="#path/${r.id}${done&&next?'/'+next.key:''}">
   <div class="trail-name"><span>${String(i+1).padStart(2,'0')}</span><h3>${r.name}</h3></div>
   <div class="trail-map">${['入门','提高','进阶'].map(node).join('')}</div>
   <span class="trail-stats">${done?'已完成 '+done+'/'+r.steps.length:r.steps.length+' 个阶段'} · ${r.steps.reduce((n,s)=>n+s.labs.length,0)} 个实验</span>
   <span class="trail-go">${state}<svg viewBox="0 0 18 18" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 9H16M10 3L16 9L10 15"/></svg></span>
 </a>`
}
function trailList(){
 return `<div class="routes all journey"><div class="trail-labels" aria-hidden="true"><span>学习方向</span><div class="trail-map"><b>入门</b><b>提高</b><b>进阶</b></div><span>阶段与实验</span><span></span></div>${routes.map(trailRow).join('')}</div>`
}

function topicGrid(){return `<div class="grid8">${topics.map(topicCard).join('')}</div>`}
function extras(){
 return `<div class="extras">${['科研通识',...(local?['校园生活']:[])].map(name=>`<a href="#library//${U(name)}">${name} <span>${items.filter(x=>field(x)==name).length}</span></a>`).join('')}${markedSource?`<a href="#library/${U(markedSource.stamp)}">${E(markedSource.stamp)} <span>${items.filter(x=>x.stamp===markedSource.stamp).length}</span></a>`:''}<a href="#qa">科研问答</a><a href="#library">浏览全部资源</a></div>`
}
const typeIcon=x=>x.kind=='动手实验'?'lab':x.kind=='系统课程'?'book':x.ext=='视频'?'play':x.kind=='开源工具'?'list':'doc'
const row=x=>resourceRow(x)
function resourceRow(x,trail=""){
 const meta=[current()[0]==='topic'?'':field(x),x.plenary?'视频讲解 · ISSCC '+x.plenary.year:x.kind,x.noteLab?x.by.split(' · ')[0]:x.by,x.lang].filter(Boolean).map(part=>`<span>${E(part)}</span>`).join(' · ')
 const tone=({'系统课程':'blue','视频讲解':'violet','动手实验':'teal','开源工具':'orange'})[x.kind]||'blue'
 return `<div class="row"><a href="#read/${x.id}${trail}"><span class="tile ${tone}">${icon(typeIcon(x),21)}</span><div><h3>${E(x.title)}</h3><p>${meta}${learning.youtubeURL(x)?'<span class="vpn-tag">视频可能需 VPN</span>':''}</p></div></a>${saveBtn(x.id)}</div>`
}
const selectOptions=(choices,current)=>choices.map(s=>`<option value="${E(s)}"${current==s?' selected':''}>${E(s)}</option>`).join('')
const filtersIn=source=>kinds.filter(s=>source.some(x=>x.kind===s))

// A course can belong to a university and also have a YouTube viewing link.
const learning=window.setupLearning({items,index,icon,E,link,row,saveBtn})
const providerRules=[
 ['TI',['德州仪器','德仪','texasinstruments'],/\bTI\b|德州仪器/i],
 ['ADI',['亚德诺','analogdevices','亚德诺半导体'],/\bADI\b|Analog Devices|亚德诺/],
 ['ams OSRAM',['欧司朗','艾迈斯欧司朗','osram','amsosram','orsam'],/ams OSRAM|ams-osram\.com/i],
 ['Broadcom',['博通','avago','安华高'],/\bBroadcom\b|docs\.broadcom\.com/i],
 ['NVIDIA',['英伟达','輝達','辉达','英偉達'],/\bNVIDIA\b/i],
 ['Apple',['苹果','苹果公司','苹果开发者','wwdc','appledeveloper'],/developer\.apple\.com|\bApple\b/i],
 ['Arm',['安谋','armlearningpaths'],/learn\.arm\.com|\bArm ·/i],
 ['台积电',['tsmc','台積電','台積公司','台积公司','臺積電'],/tsmc\.com|台积电/i],
 ['阳明交通大学',['阳明交大','阳明交通','台湾交大','交大','陽明交通大學','陽明交大','nycu','nctu'],/阳明交通大学|\.nycu\.edu\.tw/i],
 ['新竹清华大学',['台湾清华','清华大学','nthu','清華大學','清华','新竹清华','台湾清华大学','國立清華大學','新竹清華大學'],/新竹清华大学|\.nthu\.edu\.tw/i],
 ['Maxim',['美信','美信半导体','maximintegrated'],/\bMaxim\b|美信/i],
 ['SSCS',['ieeesscs','固态电路学会','ieee固态电路学会'],/\bSSCS\b/i],
 ['ESSCIRC / ESSERC',['欧固','欧洲固态电路会议','esscirc/esserc'],/\b(?:ESSCIRC|ESSERC)\b/i],
 ['阿尔托大学',['aalto','阿尔托','aaltouniversity','kwantaekim'],/阿尔托大学|Kwantae Kim/i],
 ['ISSCC',[],/\bISSCC\b/i],
 ['MIT',['麻省理工','麻省理工学院','mitocw'],/\bMIT\b|\.mit\.edu\b/i],
 ['斯坦福',['stanford','斯坦福大学'],/stanford|斯坦福/i],
 ['伯克利',['ucberkeley','berkeley','加州大学伯克利分校'],/berkeley|伯克利/i],
 ['YouTube',['油管'],/youtube\.com|youtu\.be/i],
 ['复旦芯片院',['fics','芯片院'],/复旦大学 · 林实验室|fics\.fudan\.edu\.cn/i],
 ['NPTEL',[],/\bNPTEL\b/i],
 ['康奈尔',['cornell','康奈尔大学'],/Cornell|康奈尔/i],
 ['OpenROAD',[],/OpenROAD/i]
]
const normalized=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[–—]/g,'-')
const compact=s=>s.replace(/[\s，。·、：?？_\-]/g,'')
const flat=s=>compact(normalized(s))
// Keep boundaries for short Latin tokens: SRAM is not OSRAM, and SiC is not ASIC.
// The compact form is useful for Chinese phrases, printed part numbers and full titles.
function searchField(value){
 const raw=normalized(value)
 return {raw,flat:compact(raw)}
}
const equivalentTerms=[
 ['s参数','sparameter','sparameters'],['lna','低噪声放大器','低噪放'],['pll','锁相环'],
 ['pa','功率放大器','功放'],['vco','压控振荡器'],['lo','本振','本地振荡器'],
 ['adc','模数转换器','模数转换'],['dac','数模转换器','数模转换'],['运放','运算放大器'],
 ['sic','碳化硅'],['gan','氮化镓'],['sram','静态随机存取存储器','静态随机存储器'],
 ['sta','静态时序分析'],['ai','人工智能'],['si','信号完整性'],['rf','射频'],
 ['晶圆制造','硅片制造','芯片制造','芯片工艺','半导体制造','制造工艺','微电子制造','微纳加工','微制造']
]
const synonyms=new Map(equivalentTerms.flatMap(group=>group.map(key=>[key,group])))
const relatedTerms=new Map([
 ['sta',['opensta']],['rf',['rfic','rfid','rfadc','rfdac','rfi']],['gan',['ingan']],['pll',['adpll']],
 ['ic',['集成电路','asic','rfic']],['mos',['mosfet','nmos','pmos','nmosfet','pmosfet','cmos']],
 ['adc',['adcs','rfadc','saradc']],['dac',['dacs','idac','mdac','cdac','rfdac']],
 ['ram',['sram','dram','mram','rram','baseram','openram']],['hbm',['hbm2','hbm2e','hbm3','hbm3e','hbm4']],
 ['eda',['ceda','ieda']],['vlsi',['vlsida','vlsiedu','超大规模集成电路']],
 ['芯片封装',['先进封装','三维封装','扇出封装','封装技术','封装工艺','封装测试']]
])
function literalTest(t){
 if(t==='s参数')return field=>/(?:^|[^a-z0-9])s[\s-]*参数/.test(field.raw)
 if(/^[a-z]{1,4}$/.test(t)){
  const word=new RegExp('(?:^|[^a-z0-9])'+t+'(?=$|[^a-z0-9])')
  return field=>word.test(field.raw)
 }
 return field=>field.flat.includes(t)
}
function concept(t){
 const literal=literalTest(t)
 const aliases=[...(synonyms.get(t)||[]),...(relatedTerms.get(t)||[])].filter(v=>v!==t).map(literalTest)
 return field=>literal(field)?2:aliases.some(test=>test(field))?1:0
}
const sourceNames=new Map(providerRules.flatMap(([label,aliases])=>[label,...aliases].map(s=>[flat(s),label])))
const prefixes=[...sourceNames.keys(),'esscirc','esserc'].sort((a,b)=>b.length-a.length)
function searchTerms(query){
 return query.normalize('NFKC').trim().replace(/\s*\/\s*/g,'/')
  .replace(/\bS[\s-]+参数/gi,'S参数').replace(/\bS[\s-]+parameters?\b/gi,'S参数')
  .replace(/封装测试|封测/g,' 封装 测试 ')
  .replace(/\b(CMOS|MOSFET|ADC|DAC|PLL|VCO|LNA|SRAM|FPGA|RISC-V)(?=\p{Script=Han})/giu,'$1 ')
  .replace(/\b(Analog Devices|Texas Instruments|Maxim Integrated|IEEE SSCS|ams OSRAM|Application Notes?)\b/gi,m=>m.replace(/ /g,''))
  .split(/\s+/).map(flat).filter(Boolean).flatMap(term=>{
   if(sourceNames.has(term))return [term]
   // Keep English words such as "Tiny" intact while accepting TI运放 and 欧固2025.
   const prefix=prefixes.find(p=>term.startsWith(p)&&term.length>p.length&&
     (/^[\p{Script=Han}\d]/u.test(term.slice(p.length))||/\p{Script=Han}$/u.test(p)))
   return prefix?[prefix,term.slice(prefix.length)]:[term]
  }).map(t=>/^(超?大规模(集成)?电路(设计)?|超大规模集成)$/.test(t)?'vlsi':t)
}
// The workshop is loaded separately, but must interpret the same technical query identically.
window.openLabSearch={field:searchField,tests:q=>searchTerms(q).map(concept)}
const origins=new Map(items.map(x=>{
 const info=[x.plenary?'ISSCC':x.by,x.url,x.youtube].join(' ')
 const labels=providerRules.filter(([name,,pattern])=>pattern.test(info)||
   (name==='复旦芯片院'&&(x.campus||x.stamp||x.lab))||(name==='伯克利'&&x.title.startsWith('伯克利 '))||(name==='ISSCC'&&x.plenary)).map(([name])=>name)
 return [x.id,labels.length?labels:['其他来源']]
}))
const providerList=[...providerRules.map(([name])=>name),'其他来源']
const sourcesOf=arr=>providerList.filter(name=>arr.some(x=>origins.get(x.id).includes(name)))
const comesFrom=(x,name)=>!name||origins.get(x.id).includes(name)
function termScore(x,t,test,fields,compound){
 if(t==='keynote'||t==='plenary')return x.plenary?10:0
 const provider=sourceNames.get(t)
 if(provider){
  if(comesFrom(x,provider))return 7
  // The issuer of a plenary is ISSCC. A multi-word search can also name the speaker's affiliation.
  return compound&&x.plenary&&providerRules.some(([name,,pattern])=>name===provider&&pattern.test(x.by))?4:0
 }
 if(/^(?:应用笔记|applicationnotes?|应用报告)$/.test(t))return x.kind==='应用笔记'?10:0
 if((t==='微电子'||t==='微电子学'||t==='microelectronics')&&['半导体器件','微纳工艺','材料表征'].includes(field(x)))return 6
 const title=test(fields.title)
 if(title)return title===2?10:8
 const meta=test(fields.meta)
 return meta?meta+2:test(fields.body)?1:0
}
const searchFields=new WeakMap()
function fieldsFor(x){
 if(!searchFields.has(x))searchFields.set(x,{
  title:searchField(x.title),
  meta:searchField([x.by,x.original,x.plenary?.title,x.plenary?.year,x.stamp,x.keywords,field(x),x.cat,x.kind,x.lang,x.level,x.desc,x.ext,x.license,x.youtube?'YouTube':''].join('|')),
  body:searchField(text[x.id]||x.html?.replace(/<[^>]*>/g,' '))
 })
 return searchFields.get(x)
}
function compactRows(arr,limit){
 if(!limit||arr.length<=limit+1)return arr.map(row).join('')
 return arr.slice(0,limit).map(row).join('')+
 `<details class="rest"><summary><span>展开其余 ${arr.length-limit} 项</span><span>收起</span>${icon('plus',16)}</summary>${arr.slice(limit).map(row).join('')}</details>`
}
const tagsFor=arr=>['站内阅读','不含 YouTube','中文','英文','中英双语','其他','入门','进阶','可查许可','本地资料'].filter(k=>(k!=='不含 YouTube'||arr.some(learning.youtubeURL))&&arr.some(x=>tagMatch(x,k)))
const tagMatch=(x,k)=>!k||(k==='不含 YouTube'&&!learning.youtubeURL(x))||x.lang===k||(x.lang==='中英双语'&&['中文','英文'].includes(k))||x.level===k||(k=='可查许可'&&x.licenseUrl)||(k=='本地资料'&&local&&x.file)||(k=='站内阅读'&&learning.isReading(x))
function startPage(t,kind,tag){
 const main=index.get(t.course),source=inArea(t),filters=tagsFor(source),suppliers=sourcesOf(source)
 if(!filters.includes(tag)&&!suppliers.includes(tag))tag=''
 const all=source.filter(x=>suppliers.includes(tag)?comesFrom(x,tag):tagMatch(x,tag)),kindsHere=filtersIn(source)
 if(!kindsHere.includes(kind))kind=''
 const matches=all.filter(x=>!kind||x.kind===kind).sort((a,b)=>Number(b.id===t.course)-Number(a.id===t.course)||kinds.indexOf(a.kind)-kinds.indexOf(b.kind))
 const prefix='#topic/'+t.id
 const starter=(id,label)=>`<a class="short" href="#read/${id}">${icon(typeIcon(index.get(id)))}<div><span>${label}</span><b>${E(index.get(id).title)}</b></div></a>`
 return `<div class="crumb"><a href="#areas">专业分区</a><i>/</i>${t.name}</div>
 <div class="subjectTitle"><div><h1>${t.name}</h1><p>${t.goal}</p></div><div class="topic-study">${window.labFragment('topic',t.id)}<a class="btn outlined" href="#path/${t.id}">${icon('list',18)} 学习路线</a></div></div>
 <div class="starters"><section class="primary"><div class="etched">${smallArt(t.id)}</div><span>${icon('book',18)} 推荐主课</span><h2><a href="#read/${main.id}">${E(main.title)}</a></h2><p>${E(main.by)} · ${E(main.lang)}</p><a class="whitebtn" href="#read/${main.id}">查看课程</a></section>
 <div class="quick panel">${starter(t.video,'精选视频')}${starter(t.lab,'动手实验')}</div></div>
 <div class="switches"><div class="chips">${['',...kindsHere].map(v=>`<a class="${v==kind?'chosen':''}" href="${prefix}/${U(v)}${tag?'/'+U(tag):''}">${v||'全部'} <small>${v?all.filter(x=>x.kind==v).length:all.length}</small></a>`).join('')}</div>
 <select aria-label="按语言、阶段或来源筛选" id="refine"><option value="">进一步筛选</option><optgroup label="来源">${selectOptions(suppliers,tag)}</optgroup><optgroup label="语言、阶段与许可">${selectOptions(filters,tag)}</optgroup></select></div>
 <div class="panel">${compactRows(matches,kind||tag?0:12)||`<div class="empty"><h3>没有符合条件的资源</h3><a href="${prefix}">清除筛选</a></div>`}</div>
 <div class="moreTopics">${topics.filter(y=>y!==t).map(y=>`<a href="#topic/${y.id}">${y.name}</a>`).join('')}</div>`
}
const savedTag='仅看已收藏'
function filterLibrary(k,q,c,f,tag,provider){
 const saved=k==='saved'||(k==='library'&&tag===savedTag),course=k==='courses'
 const bookmarks=saved?new Set(list('saved')):null
 const base=course?items.filter(x=>x.kind==='系统课程'||x.kind==='视频讲解'||x.ext==='视频'):items
 // Each selection stays visible even when the combination has no matching resource.
 const cats=areas.filter(s=>base.some(x=>field(x)===s))
 if(c&&!cats.includes(c))c=field(base.find(x=>x.cat===c)||{})||''
 const types=filtersIn(base)
 if(!types.includes(f))f=''
 const suppliers=sourcesOf(base)
 if(!suppliers.includes(provider))provider=''
 const choices=tagsFor(base)
 if(k==='library')choices.unshift(savedTag)
 if(!choices.includes(tag))tag=''
 const terms=searchTerms(q),tests=terms.map(concept),whole=flat(q)
 const subset=base.filter(x=>(!saved||bookmarks.has(x.id))&&(!c||field(x)===c)&&(!f||x.kind===f)&&
  comesFrom(x,provider)&&(tag===savedTag||tagMatch(x,tag)))
 const results=subset.map(x=>{
  if(!terms.length)return {x,score:0}
  const fields=fieldsFor(x),title=fields.title.flat
  // Exact titles take precedence over source aliases contained in the title.
  if(whole===title||whole===flat(x.original)||whole===flat(x.plenary?.title))return {x,score:terms.length*10+2}
  const points=terms.map((t,i)=>termScore(x,t,tests[i],fields,terms.length>1))
  const phrase=terms.length>1&&title.includes(whole)?1:0
  return {x,score:points.includes(0)?-1:points.reduce((a,b)=>a+b,phrase)}
 }).filter(x=>x.score>=0).sort((a,b)=>b.score-a.score||areas.indexOf(field(a.x))-areas.indexOf(field(b.x))||kinds.indexOf(a.x.kind)-kinds.indexOf(b.x.kind))
 const showRelated=k==='library'&&terms.length&&!f&&!tag&&!provider
 const matches=showRelated&&!c?questions.map(([a,b],i)=>tests.every(test=>test(searchField(a+' '+b)))?i:-1).filter(i=>i>=0):[]
 const relatedLabs=showRelated?window.labFragment('resultsFor',q,c):''
 const noItems=!results.length&&!matches.length
 const summary=noItems&&relatedLabs
  ?(window.labBench?'已找到相关站内实验':'<span class="ol-query-summary">正在查找站内实验…</span>')
  :!results.length&&matches.length?'已找到相关问答':`共 ${results.length} 项资源`
 const title=k==='saved'?'我的收藏':course?'课程与视频':'知识库'
 const european=!c&&!saved&&(provider==='ESSCIRC / ESSERC'||terms.some(t=>sourceNames.get(t)==='ESSCIRC / ESSERC'||t==='esscirc'||t==='esserc'))
 const groups=european?conferenceGroups(results):
  c||q||saved?[['',results]]:areas.map(a=>[a,results.filter(({x})=>field(x)==a)]).filter(g=>g[1].length)
 const result=groups.filter(([,arr])=>arr.length).map(([name,arr])=>{
  const t=topics.find(t=>t.name===name)
  const preview=name&&!f&&!tag?(!provider?4:arr.length>12?6:0):0
  if(preview&&t&&!provider){
   const guide=arr.find(r=>r.x.stamp)||arr.find(r=>r.x.kind==='讲义与教程'&&r.x.lang==='中文')
   const ids=[t.course,t.video,t.lab,guide?.x.id]
   const rank=id=>ids.includes(id)?ids.indexOf(id):ids.length
   arr.sort((a,b)=>rank(a.x.id)-rank(b.x.id))
  }
  return (name?heading(name+' <small class="tally">'+arr.length+'</small>',t?'topic/'+t.id:'','进入分区'):'')+`<div class="panel results">${compactRows(arr.map(r=>r.x),preview)}</div>`
 }).join('')
 return intro(title,saved?'收藏保存在当前浏览器。':course?'可按来源筛选阳明交大、新竹清华、SSCS 和欧固等课程。国内播放 YouTube 视频可能需要 VPN。':local?'可搜索本机资料和开放课程。长篇 PDF 仅索引前 15,000 个字符。':'可按专业、类型或来源筛选。搜索「应用笔记」可查看厂商原文与配套实验。')+
 (course&&!q&&!c&&!f&&!tag&&!provider?learning.banner():'')+
 `<div class="filters libraryfilters">${search(q)}<select id="category" aria-label="按方向筛选"><option value="">全部方向</option>${selectOptions(cats,c)}</select><select id="format" aria-label="按类型筛选"><option value="">全部类型</option>${selectOptions(types,f)}</select><select id="provider" aria-label="按来源筛选"><option value="">全部来源</option>${selectOptions(suppliers,provider)}</select><select id="scope" aria-label="按收藏、语言、阶段或许可筛选"><option value="">更多筛选</option>${selectOptions(choices,tag)}</select></div>
 ${relatedLabs}
 ${matches.length?heading('相关问答')+`<div class="panel">${matches.map(i=>faq(i)).join('')}</div>`:''}
 <div class="stat">${summary} ${q||f||c||tag||provider?`<a href="#${k}">清除筛选</a>`:''}</div>
 ${noItems?`<div class="empty panel ol-if-no-lab" ${relatedLabs?'hidden':''}>${icon(saved?'save':'search',30)}<h3>${saved&&!bookmarks.size?'还没有收藏':'没有符合条件的资源'}</h3><p>${saved&&!bookmarks.size?'在条目右侧点书签，就可以留到下次阅读。':'试试减少一个筛选条件，或缩短关键词。'}</p><a class="btn" href="#library">浏览全部资源</a></div>`:result}`
}
function conferenceGroups(results){
 const groups=new Map()
 for(const result of results){
  const year=result.x.by?.match(/\b(?:ESSERC|ESSCIRC) \d{4}\b/)?.[0]||'其他场次'
  if(!groups.has(year))groups.set(year,[])
  groups.get(year).push(result)
 }
 return [...groups].sort(([a],[b])=>(parseInt(b.slice(-4))||0)-(parseInt(a.slice(-4))||0))
}
// The first breadcrumb leads back to the exact list that opened this
// detail. Shared links have no previous list, so keep their usual breadcrumb.
let listOrigin
function readingCrumb(){
 const from=history.state?.openLabOrigin
 if(!from||from.to!==location.hash||!/^#(?:library|courses|topic|qa|saved)(?:$|\/)/.test(from.hash))return '<a href="#library">知识库</a>'
 const name=from.hash.startsWith('#qa')?'科研问答':from.hash.startsWith('#topic/')?'分区列表':'资源列表'
 return `<a href="${E(from.hash)}" data-back-list>← 返回${name}</a>`
}
function detailsFor(x){
 if(x.plenary)return learning.conference(String(x.plenary.year),x.plenary.slot.split('.')[1])
 const t=topicFor(x)
 const info=[field(x),x.cat!==field(x)?x.cat:'',x.kind,x.ext==='PDF'?'PDF':'',x.lang,x.level,x.pages?x.pages+' 页':'',x.file?(x.bytes/1048576).toFixed(2)+' MB':''].filter(Boolean).join(' · ')
 const related=items.filter(y=>field(y)==field(x)&&y.id!==x.id)
 const siblings=x.campus?related.filter(y=>y.campus===x.campus).slice(0,3).map(y=>y.id):[]
 const other=x.id.startsWith('cad')?'aalto':x.id=='a09'?'a15':x.id=='a15'?'a09':null
 const series=x.by?.split(' · ')[1]
 const sameSource=['Maxim','TI','ADI','ams OSRAM','Broadcom','Apple','NVIDIA','Arm','台积电','阳明交通大学','新竹清华大学','SSCS'].find(n=>comesFrom(x,n))
 const words=String(x.title+' '+(x.keywords||'')).toLowerCase()
 function relevance(y){
  const tokens=String(y.keywords||'').toLowerCase().split(/[\s,，、]+/)
  const common=tokens.filter(k=>k.length>1&&words.includes(k)&&!/^(?:the|for|and|from|of|to|in|sscs|circuit|insights|ieee|模拟电路|应用笔记|讲义|视频|maxim|integrated)$/.test(k))
  return 2*common.length+Number(y.by?.split(' · ')[1]===series)
 }
 const peers=sameSource?related.filter(y=>comesFrom(y,sameSource)).map(y=>({id:y.id,score:relevance(y)}))
   .sort((a,b)=>b.score-a.score).slice(0,2).map(p=>p.id):[]
 const nearby=[...new Set([other,...siblings,...peers,t?.course,t?.video,t?.lab,...related.sort((a,b)=>Number(b.cat===x.cat)-Number(a.cat===x.cat)).map(y=>y.id)].filter(id=>id&&id!==x.id))].slice(0,4)
 const label={'系统课程':'进入课程','动手实验':'打开实验','开源工具':'查看项目','视频讲解':'观看视频'}[x.kind]||'打开原文'
 const head=x.stamp?`<a class="attribution" title="查看同组教程" href="#library/${U(x.stamp)}">${E(x.stamp)}</a>`:`<p class="credit">${E(x.by||x.cat)}</p>`
 return `<div class="crumb">${readingCrumb()}<i>/</i><a href="${t?'#topic/'+t.id:'#library//'+U(field(x))}">${E(field(x))}</a></div><div class="reading">
 <article class="panel paper"><div class="titleRow"><h1>${E(x.title)}</h1>${saveBtn(x.id)}</div>${head}<p class="meta">${E(info)}</p>${x.original?`<p class="note-original">原题　${E(x.original)}</p>`:''}<p class="lead">${E(x.desc)}</p>${x.accessNote?`<p class="hint">${E(x.accessNote)}</p>`:''}
 ${/^(aalto|cad\d)/.test(x.id)?'':window.labFragment('jump',x.id)}${learning.reader(x)}
 <div class="${x.campus?'reference-only':'actions'}">${x.file?link(x.file,x.ext=='PDF'?'单独查看 PDF':'下载 '+E(x.ext),x.campus?'txt':'btn'):''}${x.url&&x.url!==learning.youtubeURL(x)?link(x.url,(x.campus?(x.lab?'论文原文':'原始出处'):x.file?'查看原始出处':x.ext==='PDF'?'查看 PDF':x.id.startsWith('cad')?'原版 Notebook':label)+icon('new',16),x.campus?'txt':x.file?'btn outlined':'btn'):''}${x.lab?link(x.lab,'实验室原文'+icon('new',16),'txt'):''}${x.md?`<a href="${E(x.md)}" download class="txt">下载 Markdown</a><a href="${E(x.svg)}" download class="txt">下载图示</a>`:''}</div>
 ${comesFrom(x,'SSCS')?'<div class="supplements">'+link(x.id.startsWith('ssci')?'https://sscs.ieee.org/education/circuit-insights/':x.id.startsWith('ssbc')?'https://sscs.ieee.org/education/sscs-video-series/the-beauty-of-circuits/':'https://sscs.ieee.org/education/','SSCS 官方课程介绍 '+icon('new',14),'txt')+'</div>':''}
  ${supplement[x.id]?`<div class="supplements">${supplement[x.id].map(([a,b])=>link(b,a+icon('new',14),'txt')).join('')}</div>`:''}
 <p class="hint">${/https:\/\/(?:[\w-]+\.)?github\.(com|io)\//i.test(x.url||'')?'在中国大陆访问 GitHub 可能需要 VPN。 ':''}${x.campus?'保留原作者与课题组署名。文中引用的图表及论文另按原始出处的许可使用。':x.file?'本地学习资料。分享前请核对作者授权和原始来源。':x.id.startsWith('cad')?'Python 代码 © 2026 Kwantae Kim，按 '+link(x.licenseUrl,'MIT 许可','txt')+' 使用。视频和校内课件另有使用范围。':x.licenseUrl?'许可说明　'+link(x.licenseUrl,E(x.license),'txt')+'。具体范围以原站对各项材料的标注为准。':'前往原站学习。转载或改编前请确认授权。'}</p></article>
 <aside><h2>相关阅读</h2><div class="panel">${rows(nearby)}</div>${t?pathCard(routes.find(r=>r.id==t.id)):''}</aside></div>`
}
const rows=ids=>ids.map(id=>index.get(id)).filter(Boolean).map(row).join('')
const heading=(name,href,action='查看全部')=>`<div class="heading"><h2>${name}</h2>${href?`<a href="#${href}">${action}</a>`:''}</div>`
function faq(i,opened=false){const [q,a,ids]=questions[i];return `<details ${opened?'open':''}><summary>${q}${icon('plus',18)}</summary><p>${a}</p>${rows(ids)}</details>`}
function home(){
 return `<section class="hero"><div class="wrap"><div class="heroArt"></div><div class="heroText"><div class="over"></div><h1>芯片开放知识库</h1><p>从电路设计到微纳加工，<wbr>汇集课程、实验教程与科研笔记。</p>${search()}<div class="hot"><span>常用主题</span>${['运放','VLSI','Verilog','光刻','ISSCC'].map(k=>`<a href="${k==='ISSCC'?'#isscc':'#library/'+U(k)}">${k}</a>`).join('')}</div></div></div></section>
 <div class="wrap home">${heading('专业分区','paths','查看学习路线')}${topicGrid()}
 <div class="columns"><section>${heading('精选资源','library','进入知识库')}<div class="panel">${rows(markedSource?['p07','l01','d04','a01','design05']:['l01','d04','nano07','r02','design05'])}</div></section><section>${heading('科研问答','qa')}<div class="panel faqs">${[0,1,2,3].map(i=>faq(i)).join('')}</div>${heading('互动实验','lab','进入实验室')}${window.chipBanner()}</section></div></div>`
}


function intro(title,sub='',parent='首页',code='home'){
 return `<div class="crumb"><a href="#${code}">${parent}</a><i>/</i>${E(title)}</div><h1>${E(title)}</h1>${sub?`<p class="lead">${E(sub)}</p>`:''}`
}
const study=window.setupStudy({routes,index,E,icon,list,resourceRow})
function contribute(){
 return intro('参与共建','推荐一门课、一篇教程或一张能解释实验现象的图。只需准备链接和简短导读。')+
 `<div class="reading"><form class="panel paper submit" id="pitch">
 <label>资源标题<input name="title" placeholder="如　差分对的第一次仿真" required maxlength="110"></label>
 <div><label>方向<select name="cat">${selectOptions(areas)}</select></label><label>资源形式<select name="ext"><option>网页</option><option>视频</option><option>PDF</option><option>图文</option></select></label></div>
 <div class="selectmeta"><label>类型<select name="kind">${selectOptions(kinds)}</select></label><label>语言<select name="lang">${selectOptions(['中文','英文','中英双语','其他'])}</select></label><label>阶段<select name="level">${selectOptions(['入门','进阶'])}</select></label></div>
 <label>作者或来源<input name="by" placeholder="请保留原作者、课题组或课程来源" required maxlength="100"></label>
 <label>资源链接<input name="url" type="url" placeholder="https://" required pattern="https://.+" maxlength="1000"></label>
 <label>导读<textarea name="desc" placeholder="适合谁，帮助解决什么问题，建议从哪一节开始？" required maxlength="600" rows="4"></textarea></label>
 <label>共享范围<select name="access"><option>待核实</option><option>仅限组内</option><option>院内共享</option><option>可公开链接</option></select></label>
 <button class="btn">下载投稿单</button><p class="hint" id="pitchStatus">只在本机生成 JSON 文件。请将投稿单交给课题组联络人审核。</p></form>
 <aside class="panel instructions"><h2>收录原则</h2><h3>保留来源</h3><p>第三方课程优先引用原始页面。原创笔记请标注撰写者、参考文献和适用版本。</p><h3>分清范围</h3><p>请勿填写内部口令、带访问令牌的链接、未公开科研数据或受限工艺文件。</p><h3>核对内容</h3><p>建议由同学试读、方向老师核准，再由维护者加入对应学习路线。</p></aside></div>`
}
function about(){
 return intro('关于与来源')+`<div class="panel paper article"><h2>FICS OpenLab · 复旦芯片开放知识库</h2><p>面向第一次接触芯片设计、加工与测试的学生，也供不同研究方向的师生相互查阅。教学示意与互动模型不能替代实验室培训、设备操作规程或工艺厂商文件。</p>
 <h2>内容范围</h2><p>${local?'本地完整版包含模拟电路与科研资料，以及工艺和表征教程。资料原件与检索内容仅供本地使用。':markedSource?'本版收录公开链接与导读，另有林实验室的论文精读与仿真资料、MIND 课题组的图文教程，可在知识库筛选「站内阅读」。':'本版收录公开链接与导读。'} 外部课程、视频与手册由各来源站点提供，版权归原作者或相应机构。页面可访问范围以原站点为准。</p>
 <p>${link('https://www.linqiuyang.com/research/resources/','林实验室学习资源','txt')}　${link('https://www.linqiuyang.com/research/review/','论文精读','txt')}　${local?link('files/list.pdf','模拟资料清单','txt')+'　'+link('mind/合订版.pdf','设备与工艺合订版（水印版）','txt'):''}</p>
 <p>封面建筑图来自复旦大学芯片与系统前沿技术研究院官网。原美信（Maxim Integrated）资料现由 ADI 官网提供，可按「Maxim」单独筛选。</p>
 <h2>网络访问</h2><p>中国大陆播放 YouTube 视频可能需要 VPN。点击播放后才会连接 YouTube，视频下方提供原片链接。网络不便时，在「更多筛选」中选择「不含 YouTube」或「站内阅读」。互动实验由浏览器直接计算。</p>
 <h2>学习记录</h2><p>收藏与学习进度只保存在当前浏览器，不会跨设备同步。投稿单仅在本地生成，未经审核的内容不会自动上线。</p></div>`
}
const current=()=>location.hash.slice(1).split('/').map(decode)
function setMenu(open){
 $('#nav').classList.toggle('show',open)
 const menu=$('.hamburger')
 menu.setAttribute('aria-expanded',String(open))
 menu.setAttribute('aria-label',open?'收起导航':'展开导航')
}
function render(){
 window.openLabReader.close()
 window.labBench?.close()
 window.openLabChip?.close()
 let [k,id='',c='',f='',tag='',provider='']=current();k=k||'home'
 const active=k==='practice'?'paths':k==='chip'?'lab':k==='read'&&c==='path'?'paths':k=='topic'?'areas':k=='path'?'paths':k=='isscc'||(k=='read'&&index.get(id)?.plenary)?'courses':k=='read'?'library':k
 document.querySelectorAll('#nav a').forEach(a=>{
  const selected=a.hash==='#'+active
  a.classList.toggle('active',selected)
  if(selected)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 })
 setMenu(false)
 let view=''
 if(!window.ensureLabs(k,id,render,c)){
  root.className='wrap sub'
  root.innerHTML='<div class="ol-unavailable" role="status">正在加载实验组件… <a href="#courses">先看课程</a></div>'
  return
 }
 const offline=window.labBench?.unavailable
 if(offline&&['lab','practice','chip'].includes(k))view=window.labOffline()
 else if(k=='home')view=home()
 else if(k=='isscc')view=learning.conference(id,c)
 else if(k=='areas')view=intro('专业分区','选一个方向，从主课、视频和实验开始。')+subjectDirectory()+extras()
 else if(k=='topic'&&byId(id))view=startPage(byId(id),c,f)
 else if(k=='paths')view=intro('学习路线','从入门到进阶，每个阶段都有资料、实验和自测题。进度保存在当前浏览器。')+window.practiceBanner()+trailList()
 else if(k=='path')view=study.page(id,c)
 else if(['saved','library','courses'].includes(k))view=filterLibrary(k,id,c,f,tag,provider)
 else if(k=='read'&&index.has(id))view=(c==='path'?study.back(f,tag):c==='lab'&&f&&window.labBench.accompanies?.(id,f)?`<a class="path-back" href="#lab/${f}">← 返回实验 · ${E(window.labBench.name(f))}</a>`:'')+detailsFor(index.get(id))
 else if(k=='qa')view=intro('科研问答','按遇到的问题查找分析思路和对应资料。')+`<div class="panel">${questions.map((_,i)=>faq(i,i===0)).join('')}</div>`
 else if(k==='practice')view=window.chipPractice.page(id,c)
 else if(k==='chip')view=window.openLabChip.page()
 else if(k=='lab')view=window.labBench.page(id,c,index,E)
 else if(k=='contribute')view=contribute()
 else if(k=='about')view=about()
 root.className=k=='home'?'':'wrap sub'
 root.innerHTML=view||`<div class="empty"><h2>当前版本未收录该页面</h2><a href="#home">返回首页</a></div>`
 // Keep one institute link. On the home page it serves as the masthead.
 if(footOrigin&&institute){
  footOrigin.replaceChildren('FICS OpenLab · 复旦芯片开放知识库')
  const place=root.querySelector('.over')||footOrigin
  place.replaceChildren(institute)
 }
 if(k=='read'&&index.get(id)?.stamp&&$('.marked')){
  const mark=`<svg xmlns="http://www.w3.org/2000/svg" width="370" height="196"><text x="185" y="103" font-family="sans-serif" font-size="16" fill="#295184" fill-opacity="0.09" text-anchor="middle" transform="rotate(-24 185 103)">${E(index.get(id).stamp)}</text></svg>`
  $('.marked').style.setProperty('--stamp','url("data:image/svg+xml,'+U(mark)+'")')
 }
 if(k==='read'&&view)window.openLabReader.mount(index.get(id))
 if(k==='path')study.bind(id,c)
 if(!offline&&k==='practice'&&view)window.chipPractice.mount()
 if(!offline&&k==='chip')window.openLabChip.mount(id)
 if(k=='lab'&&!offline){if($('#demo'))window.labBench.open($('#demo'),id);else window.labBench.bind()}
 document.title=(root.querySelector('h1')?.textContent||'知识库')+' · FICS OpenLab'
 if(view)window.openLabView?.(k==='chip'||k==='home'||k==='practice'?k:location.hash)
 restoreBrowse()
}
// Scope the list state to this history entry. Reopening the same URL from
// the navigation bar should still start with an unfiltered experiment shelf.
function browseEntry(){
 const entry=history.state?.openLabBrowse
 return entry?.hash===location.hash?entry:null
}
function rememberBrowse(){
 const [key]=current()
 if(!['library','courses','saved','topic','qa','paths','path'].includes(key)&&!$('.workshop'))return
 const openLabBrowse={hash:location.hash,y:window.scrollY,
  open:Array.from(root.querySelectorAll('details'),d=>d.open),
  query:$('#lab-query')?.value,level:$('#lab-level')?.value}
 try{history.replaceState({...history.state,openLabBrowse},'')}catch{}
}
function restoreBrowse(){
 const entry=browseEntry()
 if(!entry)return
 const box=$('#lab-query'),level=$('#lab-level')
 if(box&&level&&(entry.query||entry.level)){
  box.value=entry.query||''
  level.value=entry.level||''
  level.dispatchEvent(new Event('change'))
 }
 root.querySelectorAll('details').forEach((d,i)=>{if(i<entry.open.length)d.open=entry.open[i]})
 window.scrollTo(0,entry.y)
}
function filter(){
 const k=current()[0]
 rememberBrowse()
 location.hash='#'+[(['saved','courses'].includes(k)?k:'library'),U($('#search input').value.trim()),U($('#category')?.value),U($('#format')?.value),U($('#scope')?.value),U($('#provider')?.value)].join('/').replace(/\/+$/,'')
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]')
 if(a&&a.hash!==location.hash&&!a.target&&!e.defaultPrevented&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
  if(a.hasAttribute('data-back-list')){
   e.preventDefault()
   history.back()
   return
  }
  rememberBrowse()
  if(a.hash.startsWith('#read/')&&['library','courses','saved','topic','qa'].includes(current()[0])){
   listOrigin={hash:location.hash,to:a.hash}
  }
 }
 if(e.target.closest('.hamburger'))setMenu(!$('#nav').classList.contains('show'))
 else if($('#nav').classList.contains('show'))setMenu(false)
 const b=e.target.closest('[data-save]')
 if(b){const id=b.dataset.save,on=toggle('saved',id)
 if(current()[0]=='saved'||$('#scope')?.value===savedTag){rememberBrowse();render()}
 else document.querySelectorAll('[data-save="'+id+'"]').forEach(el=>el.outerHTML=saveBtn(id))
 notifyChange('saved',on?'已收藏，可在知识库的「更多筛选」中查看':'已取消收藏')}
})
document.addEventListener('change',e=>{
 if(e.target.matches('[data-progress]')){const done=toggle('progress',e.target.dataset.progress);study.update();notifyChange('progress',done?'已完成本阶段':'已取消完成标记')}
 if(e.target.matches('#category,#format,#scope,#provider'))filter()
 if(e.target.id=='refine'){const [,id,c='']=current();location.hash='#topic/'+id+'/'+U(c)+'/'+U(e.target.value)}
})
document.addEventListener('submit',e=>{
 if(e.target.id=='search'){e.preventDefault();filter()}
 if(e.target.id=='pitch'){
 e.preventDefault()
 const form=Object.fromEntries(new FormData(e.target));for(const key in form)form[key]=form[key].trim()
 if(!form.by||!form.desc||!form.title){notify('请填写标题、作者和导读');return}
 const file=new Blob([JSON.stringify({...form,status:'待审核'},null,2)],{type:'application/json'})
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='OpenLab-投稿-'+form.title.replace(/[\\/:*?"<>|]/g,'').slice(0,24)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 $('#pitchStatus').textContent='已生成投稿单，请将下载的 JSON 文件交给课题组联络人。没有自动上传。'
 }
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('#nav').classList.contains('show')){
  setMenu(false)
  $('.hamburger').focus()
 }
})
window.addEventListener('hashchange',e=>{
 if(listOrigin?.to===location.hash&&listOrigin.hash===new URL(e.oldURL).hash){
  try{history.replaceState({...history.state,openLabOrigin:listOrigin},'')}catch{}
 }
 listOrigin=null
 const was=e.oldURL.split('#')[1]?.split('/'),now=current(),stay=was?.[0]=='topic'&&now[0]=='topic'&&was[1]==now[1]&&$('.switches')
 const y=stay?Math.max(84,stay.getBoundingClientRect().top):0
 render()
 if(!browseEntry())window.scrollTo(0,stay&&$('.switches')?window.scrollY+$('.switches').getBoundingClientRect().top-y:0)
})
render()

})();
