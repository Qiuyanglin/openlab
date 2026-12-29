(()=>{
'use strict'
const $=s=>document.querySelector(s),root=$('#root'),{items,local,text}=window.LIBRARY, index=new Map(items.map(i=>[i.id,i]))
const E=s=>String(s??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const U=s=>encodeURIComponent(s||''),decode=s=>{try{return decodeURIComponent(s||'')}catch{return ''}}
const svg=(d,n=20,v=24)=>`<svg width="${n}" height="${n}" viewBox="0 0 ${v} ${v}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const icon=(k,n)=>svg(({search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',book:'<path d="M12 6Q6 2 2 5v15q5-3 10 0 5-3 10 0V5q-5-3-10 1v14"/>',save:'<path d="M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-4-7 4z"/>',play:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M10 9v6l5-3z" fill="currentColor"/>',doc:'<path d="M5 2h10l4 4v16H5zM14 2v5h5M9 12h6M9 16h6"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',lab:'<path d="M8 3h8M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8"/>',check:'<path d="m4 12 5 5L20 6"/>',list:'<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>',new:'<path d="M14 4h6v6M20 4l-9 9M9 5H4v15h15v-5"/>',plus:'<path d="M12 5v14M5 12h14"/>'})[k],n)
const routes=[
 {id:'analog',name:'模拟电路',tone:'blue',brief:'从 MOS 管到运放稳定性',goal:'完成一次闭环放大器的仿真，能用频域和时域结果解释输出波形。',steps:[
 ['认识晶体管与放大器','用一张草图标出输入、输出和静态工作点。',['e01','l06']],
 ['搭建第一张原理图','设置输入源和负载，保留工作点、增益曲线与仿真条件。',['l01','circuit05','vlsi028','a29','a30','a18']],
 ['看懂反馈与环路稳定性','对比不同负载的环路增益和阶跃响应，标注振铃与稳定时间。',['e02','mit009','a19','a20']],
 ['从噪声读到精度预算','用一句话说明参考源的噪声与驱动能力怎样限制 ADC 性能。',['ti004','adi002','l04','a01','a33','a34']]]},
 {id:'digital',name:'数字设计',tone:'teal',brief:'从逻辑门到 Verilog 验证',goal:'做一个二选一多路选择器，能用真值表检查 RTL 仿真结果。',steps:[
 ['用真值表描述逻辑','分别画出选择信号为 0 和 1 时的数据路径。',['d01']],
 ['把电路写成 Verilog','在模块接口上明确输入输出，用组合逻辑写出选择关系。',['d02','cn02','zh005']],
 ['在线验证模块','先跑通一个简单模块，再试着写出上一步的电路，检查所有输入组合。',['d03','zh008']],
 ['加入时钟与状态','用时序图解释一个寄存器在上升沿前后保存的值。',['d04','design02','vlsi002','mit002']]]},
 {id:'rf',name:'射频电路',tone:'violet',brief:'从 S 参数到阻抗匹配',goal:'读懂一张双端口网络的测量图，用史密斯圆图解释阻抗匹配。',steps:[
 ['画出接收机信号链','在框图上标明天线、滤波器、低噪声放大器与混频器。',['r01']],
 ['读懂网络分析仪','标出端口激励方向，比较同一频点的 S11 与 S21。',['r02','design09']],
 ['练习史密斯圆图','分别标出开路、短路和匹配点，观察反射系数的变化。',['r03']],
 ['分析匹配与噪声','选一张放大器电路图，区分设计中的匹配条件和噪声目标。',['r04','ucb005','adi010']]]},
 {id:'fab',name:'微纳工艺',tone:'orange',brief:'从光刻到薄膜表征',goal:'为同一个图形画出几道工艺后的截面，选择能验证推断的表征方法。',steps:[
 ['认识光刻图形','画出曝光和显影后的胶层，标清需要保留的区域。',['e03','zh014','stan012','p07','p08']],
 ['理解沉积与图形转移','对照刻蚀和剥离两条路线，指出沉积方向如何影响边缘。',['e04','p01','p02','p05','p06']],
 ['从截面选择测量方法','分别为厚度、表面形貌与材料组成各选一种测量方式。',['nano07','m01','m04','m05']],
 ['判断退火前后的差异','列出方阻变化的两种可能解释和需要补测的物理量。',['stan013','nano05','p09','p11','m07']]]},
 {id:'board',name:'工程测试',tone:'teal',brief:'从原理图到 PCB 测试',goal:'把电路画清楚，检查回流路径，为第一轮测试列出可复现的记录表。',steps:[
 ['统一原理图表达','画一张带有输入、输出、电源和参考方向的电路图。',['l03','a64','a65','a66']],
 ['规划板级走线','选择合适的板层，画出信号与回流的完整路径。',['l02','circuit07','a55','a56','a57','a59']],
 ['准备验证记录','列出测量对象、输入范围、仪器和判定标准，记录版本与异常。',['circuit10','ti024','adi021','a60','a61']]]},
 {id:'eda',name:'EDA 与版图',tone:'orange',brief:'VLSI 从 RTL 到版图验证',goal:'从 CMOS 单元开始，完成一次数字芯片设计流程分析，读懂面积、功耗和时序报告。',steps:[
 ['梳理物理设计流程','从输入网表开始，标出布局、时钟树和布线的先后次序。',['zh001','mit001','eda01','yt016','design05']],
 ['绘制一个标准单元','在反相器版图里找出栅极、接触孔和电源轨。',['eda04','vlsi003','vlsi024','a47']],
 ['检查间距与时序','记录一条宽度或间距规则，再画出一条寄存器间的时序路径。',['eda03','eda02','vlsi017','a49']],
 ['实现一个处理器模块','对照两级 MIPS 实验，将同一份 RTL 经过功能验证、综合和布局布线，比较各阶段的输出。',['mit003','vlsi006','vlsi004','eda05']],
 ['复核时钟、供电和互连','从时钟树报告选一条路径，再对照布线寄生和供电压降，整理一页设计复核记录。',['vlsi020','vlsi021','vlsi022','a52']]]},
 {id:'devices',name:'半导体器件',tone:'violet',brief:'从 PN 结到 MOS 电容',goal:'用能带和载流子分布解释偏置如何改变器件的特性曲线。',steps:[
 ['画出平衡时的能带','标明费米能级和耗尽区，区分扩散与漂移。',['nano09','nano10','zh011']],
 ['改变 PN 结偏置','比较正、反向偏置下耗尽区的宽度，在光伏特性曲线上寻找最大功率点。',['nano11','cn04']],
 ['解释一条 C–V 曲线','在图上标注积累、耗尽和反型，并说明测量频率的作用。',['nano12','mit018','ucb014']]]},
 {id:'materials',name:'材料表征',tone:'teal',brief:'从显微图像到晶体结构',goal:'给定一个样品，选出能够回答研究问题的测量方式。',steps:[
 ['选择观察尺度','列出要看的结构与预期大小，区分形貌和成分。',['nano05','m01','m05']],
 ['对比两种显微镜','调整虚拟仪器，对照电子束和扫描探针形成的图像。',['nano07','nano08','mit028','m03']],
 ['从衍射峰看结构','比较两组衍射数据，记录峰位和强度的差别。',['nano06','cn07','m02']]]},
 {id:'paper',name:'论文精读',tone:'blue',brief:'从研究问题到电路证据',goal:'用一页笔记说明一篇论文提出了什么问题、怎样验证、还留下什么限制。',steps:[
 ['选题与精读','挑一篇笔记，先辨认它讨论的设计目标，再写出一条验证问题。',['l04','a06','a08','a16']],
 ['拆开阅读关键图表','重画一幅关键框图，在每条信号旁写下含义和单位。',['l03','a10','a11','a13']],
 ['记录出处和贡献','在引用旁补充作者、年份和图号，把自己的判断与原文结论分开。',['l05','a67','a69','a70']]]}
]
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
let memory={},timer
function list(key){try{return JSON.parse(localStorage.getItem('fics.'+key)||'[]')}catch{return memory[key]||[]}}
function toggle(key,id){
 const a=new Set(list(key));a.has(id)?a.delete(id):a.add(id)
 memory[key]=[...a];try{localStorage.setItem('fics.'+key,JSON.stringify([...a]))}catch{notify('浏览器限制了存储，本次打开期间有效')}
 return a.has(id)
}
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
 const done=r.steps.filter((s,j)=>list('progress').includes(r.id+j)).length
 return `<a class="route ${r.tone}" href="#path/${r.id}">${smallArt(r.id)}<h3>${r.name}</h3><p>${r.brief}</p><small>${icon('list',16)} ${done?`已完成 ${done}/${r.steps.length}`:`${r.steps.length} 个阶段`}</small></a>`
}

const topics=[
 ['analog','模拟电路','运放、反馈与数据转换','blue','circuit05','e02','circuit02','借助开源仿真环境理解放大器的偏置、增益和稳定性。'],
 ['digital','数字设计','逻辑、RTL 与处理器','teal','d04','d02','d03','从一张真值表开始，写出能通过仿真的 Verilog 模块。'],
 ['rf','射频电路','匹配、噪声与收发机','violet','design08','r01','r03','用双端口测量和史密斯圆图解释射频信号如何传输。'],
 ['eda','EDA 与版图','VLSI 与时序验证','orange','eda01','eda02','eda04','沿一条信号路径，理解网表如何变成可验证的版图。'],
 ['devices','半导体器件','PN 结与 MOS 器件','violet','nano09','nano10','nano11','从能带、偏置和电荷分布出发，读懂器件的特性曲线。'],
 ['fab','微纳工艺','光刻、刻蚀与沉积','blue','nano01','nano02','nano03','把每道加工步骤画成截面，理解图形怎样转移到晶圆上。'],
 ['materials','材料表征','显微、衍射与测量','teal','nano05','nano06','nano07','从研究问题选择测量方法，区分仪器信号和材料结论。'],
 ['board','工程测试','PCB 与仪器自动化','orange','pcb01','pcb02','circuit09','从原理图和电路板走线，到测试记录与自动化采集。']
].map(([id,name,brief,tone,course,video,lab,goal])=>({id,name,brief,tone,course,video,lab,goal}))
const kinds=['系统课程','视频讲解','讲义与教程','动手实验','开源工具','论文精读','工具与模板','制度与指南']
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
function topicGrid(){return `<div class="grid8">${topics.map(topicCard).join('')}</div>`}
function extras(){
 return `<div class="extras">${['科研通识',...(local?['校园生活']:[])].map(name=>`<a href="#library//${U(name)}">${name} <span>${items.filter(x=>field(x)==name).length}</span></a>`).join('')}${markedSource?`<a href="#library/${U(markedSource.stamp)}">${E(markedSource.stamp)} <span>${items.filter(x=>x.stamp===markedSource.stamp).length}</span></a>`:''}<a href="#qa">科研问答</a><a href="#library">浏览全部资源</a></div>`
}
const typeIcon=x=>x.kind=='动手实验'?'lab':x.kind=='系统课程'?'book':x.ext=='视频'?'play':x.kind=='开源工具'?'list':'doc'
function row(x){
 const meta=[current()[0]==='topic'?'':field(x),x.plenary?'视频讲解 · ISSCC '+x.plenary.year:x.kind,x.by,x.lang].filter(Boolean).map(part=>`<span>${E(part)}</span>`).join(' · ')
 const tone=({'系统课程':'blue','视频讲解':'violet','动手实验':'teal','开源工具':'orange'})[x.kind]||'blue'
 return `<div class="row"><a href="#read/${x.id}"><span class="tile ${tone}">${icon(typeIcon(x),21)}</span><div><h3>${E(x.title)}</h3><p>${meta}${learning.youtubeURL(x)?'<span class="vpn-tag">视频可能需 VPN</span>':''}</p></div></a>${saveBtn(x.id)}</div>`
}
const selectOptions=(choices,current)=>choices.map(s=>`<option value="${E(s)}"${current==s?' selected':''}>${E(s)}</option>`).join('')
const filtersIn=source=>kinds.filter(s=>source.some(x=>x.kind===s))

// A course can belong to a university and also have a YouTube viewing link.
const learning=window.setupLearning({items,index,icon,E,link,row,saveBtn})
const providerRules=[
 ['TI',['德州仪器','德仪','texasinstruments'],/\bTI\b|德州仪器/i],
 ['ADI',['亚德诺','analogdevices','亚德诺半导体'],/\bADI\b|Analog Devices|亚德诺/],
 ['Maxim',['美信','美信半导体','maximintegrated'],/\bMaxim\b|美信/i],
 ['SSCS',['ieeesscs','固态电路学会','ieee固态电路学会'],/\bSSCS\b/i],
 ['ESSCIRC / ESSERC',['欧固','欧洲固态电路会议','esscirc/esserc'],/\b(?:ESSCIRC|ESSERC)\b/i],
 ['阿尔托大学',['aalto','阿尔托','aaltouniversity','kwantaekim'],/阿尔托大学|Kwantae Kim/i],
 ['ISSCC',['keynote','plenary'],/\bISSCC\b/i],
 ['MIT',['麻省理工','麻省理工学院','mitocw'],/\bMIT\b|\.mit\.edu\b/i],
 ['斯坦福',['stanford','斯坦福大学'],/stanford|斯坦福/i],
 ['伯克利',['ucberkeley','berkeley','加州大学伯克利分校'],/berkeley|伯克利/i],
 ['YouTube',['油管'],/youtube\.com|youtu\.be/i],
 ['复旦芯片院',['fics','芯片院'],/复旦大学 · 林实验室|fics\.fudan\.edu\.cn/i],
 ['NPTEL',[],/\bNPTEL\b/i],
 ['康奈尔',['cornell','康奈尔大学'],/Cornell|康奈尔/i],
 ['OpenROAD',[],/OpenROAD/i]
]
const origins=new Map(items.map(x=>{
 const info=[x.plenary?'ISSCC':x.by,x.url,x.youtube].join(' ')
 const labels=providerRules.filter(([name,,pattern])=>pattern.test(info)||
   (name==='复旦芯片院'&&(x.campus||x.stamp||x.lab))||(name==='伯克利'&&x.title.startsWith('伯克利 '))||(name==='ISSCC'&&x.plenary)).map(([name])=>name)
 return [x.id,labels.length?labels:['其他来源']]
}))
const providerList=[...providerRules.map(([name])=>name),'其他来源']
const sourcesOf=arr=>providerList.filter(name=>arr.some(x=>origins.get(x.id).includes(name)))
const comesFrom=(x,name)=>!name||origins.get(x.id).includes(name)
function termScore(x,t,title,meta,body){
 const provider=providerRules.find(([label,aliases])=>label.toLowerCase()===t||aliases.includes(t))
 if(provider)return comesFrom(x,provider[0])?7:0
 if(/^(超?大规模(集成)?电路(设计)?|超大规模集成|vlsi)$/.test(t))t='vlsi'
 if((t==='微电子'||t==='微电子学'||t==='microelectronics')&&['半导体器件','微纳工艺','材料表征'].includes(field(x)))return 6
 return title.includes(t)?10:meta.includes(t)?4:body.includes(t)?1:0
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
 const all=source.filter(x=>suppliers.includes(tag)?comesFrom(x,tag):tagMatch(x,tag)),kindsHere=filtersIn(all)
 if(!kindsHere.includes(kind))kind=''
 const matches=all.filter(x=>!kind||x.kind===kind).sort((a,b)=>Number(b.id===t.course)-Number(a.id===t.course)||kinds.indexOf(a.kind)-kinds.indexOf(b.kind))
 const prefix='#topic/'+t.id
 const starter=(id,label)=>`<a class="short" href="#read/${id}">${icon(typeIcon(index.get(id)))}<div><span>${label}</span><b>${E(index.get(id).title)}</b></div></a>`
 return `<div class="crumb"><a href="#areas">专业分区</a><i>/</i>${t.name}</div>
 <div class="subjectTitle"><div><h1>${t.name}</h1><p>${t.goal}</p></div><div class="topic-study">${window.labBench.topic(t.id)}<a class="btn outlined" href="#path/${t.id}">${icon('list',18)} 学习路线</a></div></div>
 <div class="starters"><section class="primary"><div class="etched">${smallArt(t.id)}</div><span>${icon('book',18)} 推荐主课</span><h2><a href="#read/${main.id}">${E(main.title)}</a></h2><p>${E(main.by)} · ${E(main.lang)}</p><a class="whitebtn" href="#read/${main.id}">查看课程</a></section>
 <div class="quick panel">${starter(t.video,'精选视频')}${starter(t.lab,'动手实验')}</div></div>
 <div class="switches"><div class="chips">${['',...kindsHere].map(v=>`<a class="${v==kind?'chosen':''}" href="${prefix}/${U(v)}${tag?'/'+U(tag):''}">${v||'全部'} <small>${v?all.filter(x=>x.kind==v).length:all.length}</small></a>`).join('')}</div>
 <select aria-label="按语言、阶段或来源筛选" id="refine"><option value="">进一步筛选</option><optgroup label="来源">${selectOptions(suppliers,tag)}</optgroup><optgroup label="语言、阶段与许可">${selectOptions(filters,tag)}</optgroup></select></div>
 <div class="panel">${compactRows(matches,kind||tag?0:12)}</div>
 <div class="moreTopics">${topics.filter(y=>y!==t).map(y=>`<a href="#topic/${y.id}">${y.name}</a>`).join('')}</div>`
}
function filterLibrary(k,q,c,f,tag,provider){
 const saved=k=='saved',course=k=='courses'
 const base=items.filter(x=>course?(x.kind=='系统课程'||x.kind=='视频讲解'||x.ext=='视频'):saved?list('saved').includes(x.id):true)
 const cats=areas.filter(s=>base.some(x=>field(x)===s))
 if(c&&!cats.includes(c))c=field(base.find(x=>x.cat===c)||{})||''
 const first=base.filter(x=>!c||field(x)==c)
 const types=filtersIn(first)
 if(!types.includes(f))f=''
 const second=first.filter(x=>!f||x.kind==f)
 const suppliers=sourcesOf(second)
 if(!suppliers.includes(provider))provider=''
 const subset=second.filter(x=>comesFrom(x,provider))
 const choices=tagsFor(subset)
 if(!choices.includes(tag))tag=''
 const terms=q.trim().replace(/\b(Analog Devices|Texas Instruments|Maxim Integrated|IEEE SSCS)\b/gi,m=>m.replace(/ /g,'')).split(/\s+/).map(flat).filter(Boolean)
 const results=subset.filter(x=>tagMatch(x,tag)).map(x=>{
 const title=flat(x.title),meta=flat([x.by,x.stamp,x.keywords,field(x),x.cat,x.kind,x.lang,x.level,x.desc,x.ext,x.license,x.youtube?'YouTube':''].join(' ')),body=terms.length?flat(text[x.id]||x.html?.replace(/<[^>]*>/g,'')):''
 const points=terms.map(t=>termScore(x,t,title,meta,body))
 return {x,score:points.includes(0)?-1:points.reduce((a,b)=>a+b,0)}
 }).filter(x=>x.score>=0).sort((a,b)=>b.score-a.score||areas.indexOf(field(a.x))-areas.indexOf(field(b.x))||kinds.indexOf(a.x.kind)-kinds.indexOf(b.x.kind))
 const matches=!c&&!f&&!tag&&!provider&&q&&k=='library'?questions.map(([a,b],i)=>terms.every(t=>flat(a+b).includes(t))?i:-1).filter(i=>i>=0):[]
 const title=saved?'我的收藏':course?'课程与视频':'知识库'
 const european=!c&&!saved&&(provider==='ESSCIRC / ESSERC'||/^(欧固|欧洲固态电路会议|esscirc|esserc)$/i.test(q.trim()))
 const groups=european?['ESSERC 2026','ESSERC 2025','ESSERC 2024','ESSCIRC 2023'].map(year=>[year,results.filter(({x})=>x.by?.includes(year))]):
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
 return intro(title,saved?'收藏保存在当前浏览器。':course?'可按来源筛选 SSCS 和欧固课程。国内播放 YouTube 视频可能需要 VPN。':local?'可搜索本机资料和开放课程。长篇 PDF 仅索引前 15,000 个字符。':'可按专业和来源筛选，试试搜索「TI 运放」「ADI 采样」或「美信 电源」。')+
 (course&&!q&&!c&&!f&&!tag&&!provider?learning.banner():'')+
 `<div class="filters libraryfilters">${search(q)}<select id="category" aria-label="按方向筛选"><option value="">全部方向</option>${selectOptions(cats,c)}</select><select id="format" aria-label="按类型筛选"><option value="">全部类型</option>${selectOptions(types,f)}</select><select id="provider" aria-label="按来源筛选"><option value="">全部来源</option>${selectOptions(suppliers,provider)}</select><select id="scope" aria-label="按语言、阶段或许可筛选"><option value="">更多筛选</option>${selectOptions(choices,tag)}</select></div>
 ${!saved&&!f&&!provider&&!tag?window.labBench.resultsFor(q,c):''}
 ${matches.length?heading('相关问答')+`<div class="panel">${matches.map(i=>faq(i)).join('')}</div>`:''}
 <div class="stat">共 ${results.length} 项资源 ${q||f||c||tag||provider?`<a href="#${k}">清除筛选</a>`:''}</div>
 ${result||`<div class="empty panel">${icon(saved?'save':'search',30)}<h3>${saved&&!base.length?'还没有收藏':'没有符合条件的资源'}</h3><p>${saved&&!base.length?'在条目右侧点书签，就可以留到下次阅读。':'试试缩短关键词，或在不同方向查找。'}</p><a class="btn" href="#library">浏览全部资源</a></div>`}`
}
function detailsFor(x){
 if(x.plenary)return learning.conference(String(x.plenary.year),x.plenary.slot.split('.')[1])
 const t=topicFor(x)
 const info=[field(x),x.cat!==field(x)?x.cat:'',x.kind,x.ext==='PDF'?'PDF':'',x.lang,x.level,x.pages?x.pages+' 页':'',x.file?(x.bytes/1048576).toFixed(2)+' MB':''].filter(Boolean).join(' · ')
 const related=items.filter(y=>field(y)==field(x)&&y.id!==x.id)
 const siblings=x.campus?related.filter(y=>y.campus===x.campus).slice(0,3).map(y=>y.id):[]
 const other=x.id.startsWith('cad')?'aalto':x.id=='a09'?'a15':x.id=='a15'?'a09':null
 const series=x.by?.split(' · ')[1]
 const sameSource=['Maxim','TI','ADI','SSCS'].find(n=>comesFrom(x,n))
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
 return `<div class="crumb"><a href="#library">知识库</a><i>/</i><a href="${t?'#topic/'+t.id:'#library//'+U(field(x))}">${E(field(x))}</a></div><div class="reading">
 <article class="panel paper"><div class="titleRow"><h1>${E(x.title)}</h1>${saveBtn(x.id)}</div>${head}<p class="meta">${E(info)}</p><p class="lead">${E(x.desc)}</p>
 ${/^(aalto|cad\d)/.test(x.id)?'':window.labBench.jump(x.id)}${learning.reader(x)}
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
 <div class="columns"><section>${heading('精选资源','library','进入知识库')}<div class="panel">${rows(markedSource?['p07','l01','d04','a01','design05']:['l01','d04','nano07','r02','design05'])}</div></section><section>${heading('科研问答','qa')}<div class="panel faqs">${[0,1,2,3].map(i=>faq(i)).join('')}</div>${heading('互动实验','lab','进入实验室')}<a class="experiment" href="#lab"><b>${icon('lab',20)} ${window.labBench.count} 个互动实验</b><span>按专业查找实验，调参数看变化</span><svg viewBox="0 0 105 60"><path d="M0 30 Q13 -20 26 30T52 30T78 30T104 30" stroke="#90d5ff"/><path d="M0 30h7V9h13v20h7v21h14V30h12V9h14v21h12v21h12V30h14" stroke="#fff"/></svg></a></section></div></div>`
}


function intro(title,sub='',parent='首页',code='home'){
 return `<div class="crumb"><a href="#${code}">${parent}</a><i>/</i>${E(title)}</div><h1>${E(title)}</h1>${sub?`<p class="lead">${E(sub)}</p>`:''}`
}
function pathPage(r){
 const done=list("progress")
 return intro(r.name,r.goal,'学习路线','paths')+`<div class="study">${r.steps.map(([title,task,ids],i)=>`<section class="panel stage"><div class="step"><b>第 ${i+1} 阶段</b><label><input type="checkbox" data-progress="${r.id+i}" ${done.includes(r.id+i)?'checked':''}> 已完成</label></div><h2>${title}</h2><p>${task}</p>${rows(ids)}</section>`).join('')}</div><p class="hint">进度保存在当前浏览器。</p>`
}
const flat=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[\s，。·、：?？_\-]/g,'')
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
function render(){
 let [k,id='',c='',f='',tag='',provider='']=current();k=k||'home'
 const active=k=='topic'?'areas':k=='path'?'paths':k=='isscc'||(k=='read'&&index.get(id)?.plenary)?'courses':k=='read'?'library':k
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash=='#'+active))
 $('#nav').classList.remove('show');$('.hamburger').setAttribute('aria-expanded','false')
 let view=''
 if(k=='home')view=home()
 else if(k=='isscc')view=learning.conference(id,c)
 else if(k=='areas')view=intro('专业分区','每个方向都从一门主课、一段视频和一个实验开始。')+topicGrid()+extras()
 else if(k=='topic'&&byId(id))view=startPage(byId(id),c,f)
 else if(k=='paths')view=intro('学习路线','从一个具体任务开始。每个阶段都有练习和可供对照的资料。')+`<div class="routes all">${routes.map(pathCard).join('')}</div>`
 else if(k=='path'){const r=routes.find(r=>r.id==id);if(r)view=pathPage(r)}
 else if(['saved','library','courses'].includes(k))view=filterLibrary(k,id,c,f,tag,provider)
 else if(k=='read'&&index.has(id))view=detailsFor(index.get(id))
 else if(k=='qa')view=intro('科研问答','按遇到的问题查找分析思路和对应资料。')+`<div class="panel">${questions.map((_,i)=>faq(i,i===0)).join('')}</div>`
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
 if(k=='lab'){if($('#demo'))window.labBench.open($('#demo'),id);else window.labBench.bind()}
 document.title=(root.querySelector('h1')?.textContent||'知识库')+' · FICS OpenLab'
}
function filter(){
 const k=current()[0]
 location.hash='#'+[(['saved','courses'].includes(k)?k:'library'),U($('#search input').value.trim()),U($('#category')?.value),U($('#format')?.value),U($('#scope')?.value),U($('#provider')?.value)].join('/').replace(/\/+$/,'')
}
document.addEventListener('click',e=>{
 const m=e.target.closest('.hamburger')
 if(m)m.setAttribute('aria-expanded',$('#nav').classList.toggle('show'))
 const b=e.target.closest('[data-save]')
 if(b){const id=b.dataset.save,on=toggle('saved',id)
 if(current()[0]=='saved')render()
 else document.querySelectorAll('[data-save="'+id+'"]').forEach(el=>el.outerHTML=saveBtn(id))
 notify(on?'已加入我的收藏':'已取消收藏')}
})
document.addEventListener('change',e=>{
 if(e.target.matches('[data-progress]')){toggle('progress',e.target.dataset.progress);notify('已更新本机学习进度')}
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
window.addEventListener('hashchange',e=>{
 const was=e.oldURL.split('#')[1]?.split('/'),now=current(),stay=was?.[0]=='topic'&&now[0]=='topic'&&was[1]==now[1]&&$('.switches')
 const y=stay?Math.max(84,stay.getBoundingClientRect().top):0
 render()
 window.scrollTo(0,stay&&$('.switches')?window.scrollY+$('.switches').getBoundingClientRect().top-y:0)
})
render()

})();
