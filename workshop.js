'use strict'
window.makeWorkshop=({demos,thumb})=>{
 // Course references use the same persistent IDs as the library. One lab may support several courses.
 const tracks=[
  ['analog','模拟电路',[
    ['滤波器设计','rc highpass biquad damping sallen ripple order'],
    ['运放与反馈','charging invert gbw slew'],
    ['采样与转换','adc track sc ktc fft enob']]],
  ['digital','数字设计',[['逻辑与时序','logic dff counter'],['调制与功耗','pwm power']]],
  ['rf','射频电路',[['谐振与匹配','rlc match quarter'],['接收机与非线性','image im3 friis']]],
  ['eda','EDA 与版图',[['时序优化','timing fanout'],['互连与供电','wire irdrop']]],
  ['devices','半导体器件',[['PN 结','diode junction'],['场效应管','mos gm swing']]],
  ['fab','微纳工艺',[['图形与薄膜','litho oxidation'],['掺杂与良率','diffusion yield']]],
  ['materials','材料表征',[['光学与衍射','film bragg'],['扫描与电学','afm fourprobe']]],
  ['board','工程测试',[['示波器测量','probe rise'],['接口与电源','pullup shunt buck']]]
 ].map(([id,title,sub],i)=>({id,title,i,sub:sub.map(([name,keys])=>({name,keys:keys.split(' ')})),keys:sub.flatMap(([,keys])=>keys.split(' '))}))
 const ordered=tracks.flatMap(g=>g.keys)
 const simple=new Set('charging invert rc highpass adc logic dff counter pwm power rlc match diode mos litho yield bragg afm probe rise pullup shunt'.split(' '))
 const level=k=>simple.has(k)?'入门':'进阶'
 const bindings={
   rc:'cad3 e01 yt001 stan001 mit012 stan006 circuit09 mit007 tim005 tim037 adim025 adim043 max011 ssbc05 ssci01_02',highpass:'e01 stan001 mit012 yt001 tim002 tim007',biquad:'cad3 stan006 mit012 tim003 tim004 adim038 adim039 max012',
   damping:'cad3 mit009 circuit04 aalto-feedback ti014 e02 ssci06_03 ssci11_04 adim035 adim038',sallen:'cad4 aalto stan006 tim001 tim037 max012',ripple:'cad4 aalto adi007 adim039 max012',order:'aalto cad4 adi007 tim037 max011 max012',
   charging:'e01 cad5 stan001 mit007 tim005 tim035 tim038 adim031 ssbc02 ssbc14',invert:'vis10 e01 circuit05 circuit03 ucb001 yt002 ti022 mit007 l01 tim004 tim009 tim010 tim020 tim049 max003 max022 adim017 adim020 adim022 ssbc10 ssbc12 ssbc13 ssci14_04',
   gbw:'aalto-ic e02 circuit05 ucb001 circuit04 mit009 yt002 aalto-feedback circuit03 tim022 adim018 adim019 adim025 ssbc16 ssbc18 ssci06_03 ssci11_04',slew:'ti003 ti002 aalto-ic yt002 ucb001 ssci11_04 tim005 adim020',
   adc:'aalto-alias ucb002 cn01 ti007 ti008 ti012 yt005 mit006 mit010 aalto ucb003 adim002 adim013 adim015 adim016 tim037 max010 max011 max025 ssci12_05 ssci14_06 ssci05_02 ssed28_02 ssed28_03 ssed28_05 ssed28_08',
   track:'cad5 mit010 yt005 ti009 adim006 adim043 max013 tim035 tim038 tim039 tim040 tim043 ssed28_03 ssed28_07',sc:'cad6 mit010 ssci08_03 adim031 ssed19_01',ktc:'cad9 ti004 ti023 mit010 ssci15_03 ssci08_03 adim004 ssed28_07',fft:'cad8 ti024 mit004 mit006 yt030 aalto-alias adim002 adim003 adim005 adim041 max025 ssci11_02',enob:'cad9 ti010 ti013 ti024 ucb002 ti008 adi024 adim001 adim003 adim006 adim007 max010 ssed25_10 ssed25_11 ssci14_06',
   logic:'vis07 design01 d01 d04 cn02 logic02 d02 d03 yt007 design02 zh005 design03 ssbc17 ssci13_02',dff:'vis11 d04 cn02 design02 yt009 d02 mit002 stan008',
   counter:'zh006 vis11 d04 cn02 design02 d02 zh005 stan008 mit016',pwm:'stan002 mit011 zh005',power:'yt010 mit001 vlsi001 stan007 yt008 vlsi004 ssci05_01 ssci06_05 ssci13_02 ssci12_07 ssci15_07 ssed29_02 ssed21_01',
   rlc:'design09 design08 mit013 r04 e01 ssbc06 ssbc07 ssbc20 ssed24_11',match:'adi011 r02 r03 r04 ucb006 adi025 design06 design09 design10 ucb008 mit013 l02 max042 max044 max045 ssci14_05',
   quarter:'ucb006 mit013 ucb007 r03 design06 adim032 max042 ssed24_01',image:'vis01 r01 design08 adi014 adi016 yt012 ucb005 design07 ssci01_05 ssci01_06 ssci09_06 max040 max044',
   im3:'vis08 adi010 r01 ucb005 design08 yt030 yt012 ssci11_02 ssci09_06 ssed24_03 max040',friis:'adi010 cn06 r04 mit015 ucb005 yt013 design07 max040 max046 ssci01_05 ssci14_05 ssci09_06 ssed24_03 ssed24_12',
   timing:'eda02 eda01 vlsi017 vis05 stan007 design04 yt016 mit001 mit002 vlsi020 max031 ssed25_01 ssed25_10',fanout:'vis05 mit001 eda01 vlsi020 vlsi001 stan007 design04 yt008 ssci13_02',
   wire:'vlsi021 vis05 mit001 eda01 vlsi001 stan012 eda04 design05 yt016 ssbc16 max034 max038 adim032',irdrop:'vlsi022 vlsi019 design05 eda05 eda04 stan012 tim051',
   diode:'nano10 nano09 nano11 zh010 mit017 mit018 mit022 nano04 yt021 ssbc08 ssbc14 ssbc15 tim011 max030',junction:'nano11 nano09 mit017 nano10 yt021 ssci04_03 ssci12_03',
   mos:'aalto-mos aalto-ic nano09 mit018 stan003 circuit02 mit008 yt022 ucb014 ssci04_03 ssci04_04 ssci04_05 ssci02_01 ssbc09',gm:'l06 circuit06 mit018 stan003 circuit02 mit008 circuit01 ssci04_05 ssci08_02 ssci02_01',
   swing:'vis09 ucb016 mit017 stan003 yt022 ssci04_04 ssed29_02',litho:'cn08 nano02 nano01 e03 fab01 e04 zh014 yt025 nano04 p07',
   oxidation:'nano03 nano01 e04 nano04 stan012',diffusion:'vis03 vis12 e04 nano01 nano04 stan014',yield:'mit025 mit026 ucb018 ssci09_03',
   bragg:'vis04 nano06 nano05 cn07 mit029',film:'mit031 mit021 nano05 ucb020',afm:'nano08 yt028 stan017 mit028 nano05 mit029',
   fourprobe:'stan013 ucb020 stan016 nano05',probe:'vis02 yt029 pcb01 circuit09 l02 pcb02 adim032 max034',rise:'yt029 vis02 pcb01 l02 pcb02 max033 max038 max039 ssed25_02',
   pullup:'ti020 ti021 pcb01 stan002',shunt:'ti006 adi005 circuit10 tim027 tim028 tim029 tim030 tim031 tim039 max005',buck:'vis06 ti017 adi009 adi021 yt006 mit011 ti018 ti025 max017 max018 ssed19_01 ssed19_02 ssed22_01 ssci06_04'
 }
 const aliases={
  order:'butterworth chebyshev 巴特沃斯 切比雪夫',ripple:'chebyshev 巴特沃斯 切比雪夫',sallen:'sallen key 低通 有源滤波器',
  highpass:'高通滤波器',biquad:'滤波器设计 低通',gbw:'GBW 运算放大器 频响',invert:'运算放大器 负反馈 饱和',slew:'slew rate SR 运放',
  im3:'IM3 IIP3 OIP3 IP3',match:'反射系数 S11 VSWR',image:'mixer 下变频',friis:'Friis noise figure NF 低噪声放大器 LNA',quarter:'传输线 阻抗匹配',
  logic:'XOR 与门 或门 异或门 门延时',timing:'STA setup hold 时钟偏斜',dff:'DFF 寄存器',power:'VDD 低功耗',irdrop:'IR drop 供电网络',
  diode:'diode 二极管',gm:'gm MOSFET',swing:'SS 弱反型',mos:'MOSFET 晶体管',litho:'光刻机 NA',oxidation:'热氧化',diffusion:'掺杂',
  bragg:'XRD X射线 晶面间距',afm:'AFM 形貌',enob:'ADC SNDR SINAD 有效位数',ktc:'kT/C 采样噪声',sc:'SC 低通滤波器',fft:'FFT DFT 窗函数',track:'ADC 采样保持',
  pullup:'i2c 开漏',buck:'Buck DC DC 开关电源',shunt:'电流检测',rise:'示波器 上升时间'
 }
 const courseMap=new Map()
 for(const k of ordered){
   const section=tracks.find(g=>g.keys.includes(k))
   const theme=section.sub.find(s=>s.keys.includes(k))
   const d=demos[k]
   Object.assign(d,{section,theme,ref:bindings[k].split(' ')[0]})
   for(const id of bindings[k].split(' ')){
     if(!courseMap.has(id))courseMap.set(id,[])
     courseMap.get(id).push(k)
   }
 }
 const labLink=k=>`<a href="#lab/${k}">${demos[k].title} →</a>`
 const related=keys=>keys?.length?`<div class="lab-jump"><strong>站内实验</strong>${keys.map(labLink).join('')}</div>`:''
 const jump=id=>related(courseMap.get(id)?.slice(0,3))
 const byArea=id=>tracks.find(g=>g.id===id)
 const areaLink=g=>'#lab/group/'+g.id
 function topic(id){
   const g=byArea(id)
   return `<a class="bench-topic" href="${areaLink(g)}">${g.keys.length} 个互动实验 →</a>`
 }
 function card(k){
   const d=demos[k]
   return `<a class="bench-card g${d.section.i%4}" href="#lab/${k}"><div><small>${d.theme.name}</small><span>${level(k)}</span></div>${thumb(k)}<h3>${d.title}</h3><p>${d.question}</p></a>`
 }
 const norm=s=>s.toLowerCase().replace(/[\s–_·/²-]/g,'')
 function search(q,g,stage=''){
   const terms=q.trim().split(/\s+/).map(norm).filter(Boolean)
   return (g?.keys||ordered).filter(k=>{
     const d=demos[k]
     const text=norm([d.section.title,d.theme.name,d.title,d.question,d.chartTitle,aliases[k]||'',d.cfg.map(c=>c[1]).join(' ')].join(' '))
     return (!stage||stage===level(k))&&terms.every(t=>text.includes(t))
   })
 }
 function resultsFor(q,area){
   if(!q.trim())return ''
   const group=tracks.find(g=>g.title===area)
   const matching=search(q,group)
   if(!matching.length)return ''
   return related(matching.slice(0,3))
 }
 const sample={analog:['invert','sallen','adc'],digital:['logic','dff','power'],rf:['match','image','friis'],eda:['timing','wire','irdrop'],devices:['diode','mos','swing'],fab:['litho','diffusion','yield'],materials:['bragg','afm','fourprobe'],board:['probe','pullup','buck']}
 function gallery(group,E){
   const legacy={'滤波器设计':'analog','采样与转换':'analog','模拟与器件':'analog','数字与射频':'digital'}
   const g=byArea(group)||byArea(Object.hasOwn(legacy,group)?legacy[group]:'')
   const current=tracks.find(t=>t.title===group)||g
   const links=tracks.map(t=>`<a href="${areaLink(t)}" ${current===t?'aria-current="page"':''}>${t.title}<span>${t.keys.length}</span></a>`).join('')
   const key=current?current.id:''
   return `<section class="workshop" data-section="${key}"><div class="bench-title"><h1>互动实验</h1>
   <div class="lab-filters"><input type="search" aria-label="搜索互动实验" placeholder="搜索实验，例如 FFT、光刻、运放" id="lab-query" maxlength="60">
   <select aria-label="实验难度" id="lab-level"><option value="">全部难度</option><option>入门</option><option>进阶</option></select></div></div>
   <div class="shelf"><aside class="bench-tabs" aria-label="按专业浏览"><a href="#lab" ${current?'':'aria-current="page"'}>全部方向<span>${ordered.length}</span></a>${links}</aside>
   <div class="lab-results">${listing(current,'','')}</div></div></section>`
 }
 function listing(g,q,stage){
   const visible=search(q,g,stage)
   if(!visible.length)return `<div class="panel empty"><h3>当前条件下没有实验</h3><p>可以换个关键词或选择其他方向。</p><button class="txt" id="lab-clear">清除筛选</button></div>`
   const filtered=q.trim()||stage
   return (filtered?`<div class="match-stat" role="status">找到 ${visible.length} 个实验 <button class="txt" id="lab-clear">清除筛选</button></div>`:'')+
     (g?g.sub:tracks).map(block=>{
       let picked=block.keys.filter(k=>visible.includes(k))
       if(!picked.length)return ''
       const more=!g&&!filtered&&picked.length>3
       const extra=more?`<a href="${areaLink(block)}">查看全部 ${picked.length} 个 →</a>`:
         g&&block.name==='滤波器设计'?'<a href="#read/aalto">Kim 老师的配套课程 →</a>':''
       return `<section class="lab-unit"><div class="unit-head"><h2>${g?block.name:block.title}</h2>${extra}</div>
        <div class="bench-grid">${(more?sample[block.id]:picked).map(card).join('')}</div></section>`
     }).join('')
 }
 function bind(){
   const w=document.querySelector('.workshop')
   if(!w)return
   const target=w.querySelector('.lab-results'),box=w.querySelector('#lab-query'),stage=w.querySelector('#lab-level')
   const refresh=()=>{target.innerHTML=listing(byArea(w.dataset.section),box.value,stage.value)}
   box.oninput=e=>{if(!e.isComposing)refresh()}
   box.oncompositionend=refresh
   stage.onchange=refresh
   w.addEventListener('click',e=>{if(e.target.id==='lab-clear'){stage.value=box.value='';refresh();box.focus()}})
 }
 function page(id,group,index,E){
   if(!ordered.includes(id))return gallery(group,E)
   const d=demos[id],g=d.section,reading=index.get(d.ref),i=g.keys.indexOf(id)
   const next=i+1<g.keys.length?`<a href="#lab/${g.keys[i+1]}">下一个实验 · ${demos[g.keys[i+1]].title} →</a>`:`<a href="${areaLink(g)}">返回${g.title}实验 →</a>`
   return `<section class="bench-detail"><div class="crumb"><a href="#lab">互动实验</a><i>/</i><a href="${areaLink(g)}">${g.title}</a><i>/</i>${d.theme.name}</div>
    <div class="bench-title"><h1>${d.title}</h1><select id="lab-switch" aria-label="切换实验"><option disabled selected value="">切换实验</option>${tracks.map(t=>`<optgroup label="${t.title}">${t.keys.map(k=>`<option value="${k}">${demos[k].title}</option>`).join('')}</optgroup>`).join('')}</select></div>
    <p class="lead">${d.question}</p><div id="demo"></div><div class="bench-end"><a href="#read/${reading.id}">配套学习 · ${E(reading.title)} →</a>${next}</div></section>`
 }
 return {page,related,jump,topic,bind,resultsFor,count:ordered.length}
}
