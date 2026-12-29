'use strict'
window.makeWorkshop=({demos,thumb})=>{
 // Course references use the same persistent IDs as the library. One lab may support several courses.
 const tracks=[
  ['analog','模拟电路',[
    ['滤波器设计','rc highpass biquad damping sallen ripple order'],
    ['运放与反馈','charging invert gbw slew gaintrade drive'],
    ['传感与供电','tia psrr'],
    ['采样与转换','adc track sc ktc ladder'],
    ['频谱与性能','fft leakage enob walden']]],
  ['digital','数字设计',[
    ['组合逻辑与 RTL','logic dgmux dgwidth pwm ledmix'],
    ['功能验证','dgfault dgcover'],
    ['时序与状态','dff counter dgfsm'],
    ['采样与传输','dgdds dgdecim dglink'],
    ['计算与能耗','power dgreuse dgroof'],
    ['缓存与计算架构','cacheline occupancy cpistall']]],
  ['rf','射频电路',[
    ['接收链与噪声','rfchain image friis rfyfactor'],
    ['网络测量与匹配','rlc rfvna match quarter rflnet'],
    ['变频与本振','im3 rfspur rfref rfphase rffold'],
    ['功放与天线阵列','rfharm rfarray']]],
  ['eda','EDA 与版图',[
    ['网表与版图','vias drcgap fitclip'],
    ['时序优化','timing fanout pipeline'],
    ['互连与供电','wire irdrop stub']]],
  ['devices','半导体器件',[
    ['PN 结与光电','diode junction solar pixel leddrive'],
    ['场效应管','mos moscv gm swing mismatch']]],
  ['fab','微纳工艺',[
    ['光刻与氧化','resist litho oxidation oxsplit'],
    ['图形转移与量测','etch liftoff stepheight'],
    ['掺杂与激活','diffusion activate'],
    ['层间互连','overlay stackrc'],
    ['先进封装与组装','tsvreveal interposer padfit bgastrain'],
    ['工艺波动与良率','yield cdwindow bondyield']]],
  ['materials','材料表征',[
    ['光学与衍射','film bragg'],
    ['扫描与电学','pixelsize afm fourprobe']]],
  ['board','工程测试',[
    ['示波器与链路','probe rise eye'],
    ['接口与电源','pullup shunt buck ledheat'],
    ['传感与采样','bridge muxsettle proximity'],
    ['测试统计','repeat rare']]]
 ].map(([id,title,sub],i)=>({id,title,i,sub:sub.map(([name,keys])=>({name,keys:keys.split(' ')})),keys:sub.flatMap(([,keys])=>keys.split(' '))}))
 const ordered=tracks.flatMap(g=>g.keys)
 if(ordered.length!==new Set(ordered).size||ordered.length!==Object.keys(demos).length||ordered.some(k=>!demos[k]))throw Error('实验分区与目录不一致')
 const simple=new Set('ledmix leddrive proximity ledheat padfit charging invert rc highpass adc logic dff counter pwm power rlc match diode mos litho yield bragg afm probe rise pullup shunt tia ladder bridge repeat drcgap pipeline solar pixel pixelsize gaintrade drive dgmux dgwidth dgfault dgcover dgreuse rfchain rfvna rflnet resist oxsplit etch liftoff stepheight overlay'.split(' '))
 const level=k=>simple.has(k)?'入门':'进阶'
 const bindings={
   tsvreveal:'tsvref001',bgastrain:'bgaref001',
   interposer:'tsmc009 nycuc018 nvhw004 course-imec-chiplets course-intel-foveros-25d course-ucie-chiplet course-ucie-packaging course-ucie-versions',
   cacheline:'armhw005 nvhw010 applehw001',occupancy:'nvhw002 nvhw006 applehw006',cpistall:'applehw009 armhw012 armhw011',
   leddrive:'anos001 anos002 anos003',ledmix:'anos006 anos004 anos005',
   proximity:'anos011 anos012 anos013',ledheat:'anos021 anos022 anos025',padfit:'anos026 anos028',
   tia:"max007 adim027 tim019",
   psrr:"adim044 max017 ssci06_04",
   ladder:"adim010 tim050 max008",
   bridge:"tim023 adim050 tim025",
   muxsettle:"adim054 tim038 tim041",
   eye:"max033 max039 ssed25_05",
   repeat:"circuit10 ti024 adim026",
   vias:"zh002 vlsi024",
   fitclip:"max015 stan006 adim038",
   drcgap:"eda03 eda02 vlsi017",
   pipeline:"mit003 vlsi006 vlsi004",
   stub:"adim032 max034 max014",
   solar:"nano11 adim046 cn04",
   pixel:"ssbc14 ssci12_03 stan011",
   moscv:"nano12 mit018 ssbc03",
   mismatch:"mit017 ssci09_03 ssci15_08",
   pixelsize:"nano05 mit029",
   gaintrade:"l05 ssci15_02",
   drive:"l03 adim017 ssbc10",
   leakage:"adim003 ti024",
   walden:"adim001 ssed25_10 max010",
   rare:"l04 ssci12_10 adim008",
   dgmux:"d01 ssbc17 logic02 cn02 design01 vis07",
   dgwidth:"cn02 d02 zh005 cn05 tim014",
   dgfault:"d03 vlsi009 vlsi008 yt017 logic02 d01 course-hdlbits-and course-cocotb-adder",
   dgcover:"vlsi009 d03 vlsi007 vlsi008 yt017 zh003 zh004",
   dgfsm:"d04 cn02 design02 zh005 vlsi002 vis11 stan008",
   dgdds:"adim030 mit006 adim002 ti011",
   dgdecim:"adim002 mit006 ti011 adim011 ssed28_02 ssed28_08",
   dglink:"max031 ssed25_02 tim018 max038 max032 ssci11_06",
   dgreuse:"ssci12_07 stan019 ssed21_02 ssci15_07 ssci09_04 ssed20_01 ssed21_01 ssed29_02",
   dgroof:"ssci05_03 ssci12_07 ssci11_06 ssed21_01 ssci15_07 mit005 stan010",
   rfchain:"r01 adi010 ssci01_02 ssci13_04 ssci09_06 ssci01_05 max040",
   rfvna:"r02 design10 design09 max045 adi025",
   rflnet:"adi011 r03 max043 design06 max044 ucb006 max042",
   rfyfactor:"max046 r04 ssci14_05 ucb005 adi010",
   rfspur:"max047 adim029 ssci01_06 max041 max040",
   rfref:"adim041 adim042 ti015 adi023 ssbc20 adim035",
   rfphase:"adim007 ssed24_09 adim041 ti013 ssed25_11 ssed24_11",
   rffold:"adim053 ti012 adim052 ssed28_06 ssci11_05 vis01",
   rfharm:"max048 ssci11_03 ssci12_08 ssci15_06",
   rfarray:"adi018 ssed24_04 adi019 ssed24_01 ssci12_08 ssci15_06",
   resist:"cn08 e03 nano02 zh014 p07 p08",
   oxsplit:"nano03 nano04 e04 nano01",
   etch:"yt026 stan015 e04 ucb017 p01",
   liftoff:"zh016 zh017 ucb017 e04 p04 p05 p02",
   stepheight:"stan016 mit027 nano08 m05",
   activate:"stan013 vis03 vis12 zh013 stan014 p09 m07",
   overlay:"ssed23_05 ssed27_04 zh014 stan012 course-intel-foveros-3d",
   stackrc:"stan012 ssed23_05 ssed27_04 ssci04_02 mit024",
   cdwindow:"mit026 ucb018 mit025",
   bondyield:"mit025 ssed23_05 ssed27_04 isscc2024-1 course-imec-chiplet-test",
   rc:'cad3 e01 yt001 stan001 mit012 stan006 circuit09 mit007 tim005 tim037 adim025 adim043 max011 ssbc05 ssci01_02',highpass:'e01 stan001 mit012 yt001 tim002 tim007',biquad:'cad3 stan006 mit012 tim003 tim004 adim038 adim039 max012',
   damping:'cad3 mit009 circuit04 aalto-feedback ti014 e02 ssci06_03 ssci11_04 adim035 adim038',sallen:'cad4 aalto stan006 tim001 tim037 max012',ripple:'cad4 aalto adi007 adim039 max012',order:'aalto cad4 adi007 tim037 max011 max012',
   charging:'e01 cad5 stan001 mit007 tim005 tim035 tim038 adim031 ssbc02 ssbc14',invert:'vis10 e01 circuit05 circuit03 ucb001 yt002 ti022 mit007 l01 tim004 tim009 tim010 tim020 tim049 max003 max022 adim017 adim020 adim022 ssbc10 ssbc12 ssbc13 ssci14_04',
   gbw:'aalto-ic e02 circuit05 ucb001 circuit04 mit009 yt002 aalto-feedback circuit03 tim022 adim018 adim019 adim025 ssbc16 ssbc18 ssci06_03 ssci11_04',slew:'ti003 ti002 aalto-ic yt002 ucb001 ssci11_04 tim005 adim020',
   adc:'aalto-alias ucb002 cn01 ti007 ti008 ti012 yt005 mit006 mit010 aalto ucb003 adim002 adim013 adim015 adim016 tim037 max010 max011 max025 ssci12_05 ssci14_06 ssci05_02 ssed28_02 ssed28_03 ssed28_05 ssed28_08',
   track:'cad5 mit010 yt005 ti009 adim006 adim043 max013 tim035 tim038 tim039 tim040 tim043 ssed28_03 ssed28_07',sc:'cad6 mit010 ssci08_03 adim031 ssed19_01',ktc:'cad9 ti004 ti023 mit010 ssci15_03 ssci08_03 adim004 ssed28_07',fft:'cad8 ti024 mit004 mit006 yt030 aalto-alias adim002 adim003 adim005 adim041 max025 ssci11_02',enob:'cad9 ti010 ti013 ti024 ucb002 ti008 adi024 adim001 adim003 adim006 adim007 max010 ssed25_10 ssed25_11 ssci14_06',
   logic:'vis07 design01 d01 d04 cn02 logic02 d02 d03 yt007 design02 zh005 design03 ssbc17 ssci13_02',dff:'vis11 d04 cn02 design02 yt009 d02 mit002 stan008 course-hdlbits-clock course-hdlbits-tff course-cocotb-timing',
   counter:'zh006 vis11 d04 cn02 design02 d02 zh005 stan008 mit016',pwm:'stan002 mit011 zh005',power:'yt010 mit001 vlsi001 stan007 yt008 vlsi004 ssci05_01 ssci06_05 ssci13_02 ssci12_07 ssci15_07 ssed29_02 ssed21_01',
   rlc:'design09 design08 mit013 r04 e01 ssbc06 ssbc07 ssbc20 ssed24_11',match:'adi011 r02 r03 r04 ucb006 adi025 design06 design09 design10 ucb008 mit013 l02 max042 max044 max045 ssci14_05',
   quarter:'ucb006 mit013 ucb007 r03 design06 adim032 max042 ssed24_01',image:'vis01 r01 design08 adi014 adi016 yt012 ucb005 design07 ssci01_05 ssci01_06 ssci09_06 max040 max044',
   im3:'vis08 adi010 r01 ucb005 design08 yt030 yt012 ssci11_02 ssci09_06 ssed24_03 max040',friis:'adi010 cn06 r04 mit015 ucb005 yt013 design07 max040 max046 ssci01_05 ssci14_05 ssci09_06 ssed24_03 ssed24_12',
   timing:'eda02 eda01 vlsi017 vis05 stan007 design04 yt016 mit001 mit002 vlsi020 max031 ssed25_01 ssed25_10',fanout:'vis05 mit001 eda01 vlsi020 vlsi001 stan007 design04 yt008 ssci13_02',
   wire:'vlsi021 vis05 mit001 eda01 vlsi001 stan012 eda04 design05 yt016 ssbc16 max034 max038 adim032',irdrop:'vlsi022 vlsi019 design05 eda05 eda04 stan012 tim051',
   diode:'nano10 nano09 nano11 zh010 mit017 mit018 mit022 nano04 yt021 ssbc08 ssbc14 ssbc15 tim011 max030',junction:'nano11 nano09 mit017 nano10 yt021 ssci04_03 ssci12_03',
   mos:'aalto-mos aalto-ic nano09 mit018 stan003 circuit02 mit008 yt022 ucb014 ssci04_03 ssci04_04 ssci04_05 ssci02_01 ssbc09',gm:'l06 circuit06 mit018 stan003 circuit02 mit008 circuit01 ssci04_05 ssci08_02 ssci02_01',
   swing:'vis09 ucb016 mit017 stan003 yt022 ssci04_04 ssed29_02',litho:'cn08 nano02 nano01 e03 fab01 e04 zh014 yt025 nano04 p07 course-asml-rayleigh',
   oxidation:'nano03 nano01 e04 nano04 stan012',diffusion:'vis03 vis12 e04 nano01 nano04 stan014',yield:'mit025 mit026 ucb018 ssci09_03',
   bragg:'vis04 nano06 nano05 cn07 mit029',film:'mit031 mit021 nano05 ucb020',afm:'nano08 yt028 stan017 mit028 nano05 mit029',
   fourprobe:'stan013 ucb020 stan016 nano05',probe:'vis02 yt029 pcb01 circuit09 l02 pcb02 adim032 max034',rise:'yt029 vis02 pcb01 l02 pcb02 max033 max038 max039 ssed25_02',
   pullup:'ti020 ti021 pcb01 stan002',shunt:'ti006 adi005 circuit10 tim027 tim028 tim029 tim030 tim031 tim039 max005',buck:'vis06 ti017 adi009 adi021 yt006 mit011 ti018 ti025 max017 max018 ssed19_01 ssed19_02 ssed22_01 ssci06_04'
 }
 const aliases={
   tsvreveal:'TSV 硅通孔 通孔露出 背磨 减薄 刻蚀 3D 先进封装',bgastrain:'BGA 封装 焊点 剪切应变 热膨胀 热循环 CTE DNP',
   interposer:'CoWoS HBM 台积电 TSMC 中介层 2.5D 先进封装 芯粒 堆栈 带宽',
   cacheline:'CPU 缓存 Cache 访存 步长 数组 Arm',occupancy:'GPU occupancy 寄存器 线程 CUDA NVIDIA',cpistall:'CPU 流水线 CPI 分支预测 IPC Arm 苹果',
   leddrive:'LED 欧司朗 OSRAM current',ledmix:'RGB LED 调光 混色',ledheat:'结温 热阻 热管理 LED OSRAM',
   proximity:'接近传感器 光学 串扰 OSRAM',padfit:'贴装 吸嘴 透镜 组装',
   tia:"TIA 光电二极管 暗电流 运放",
   psrr:"PSRR 电源抑制 噪声 LDO",
   ladder:"R-2R DAC DNL 微分非线性",
   bridge:"仪表放大器 电桥 CMRR 差模",
   muxsettle:"多路复用器 ADC 采样保持 通道切换",
   eye:"眼图 UI SerDes 抖动",
   repeat:"测量不确定度 标准差 复测 统计",
   vias:"LVS 提取网表 反相器 过孔",
   fitclip:"SPICE 运放 宏模型 建立时间",
   drcgap:"DRC 设计规则 间距 版图",
   pipeline:"CPU 流水线 寄存器 吞吐率",
   stub:"反射 传输线 TDR 端接",
   solar:"太阳能电池 光伏 MPPT IV",
   pixel:"CMOS 图像传感器 CIS 曝光 光电二极管",
   moscv:"MOSCAP MOS CV 电容 半导体",
   mismatch:"阈值电压 失配 Pelgrom 工艺角",
   pixelsize:"SEM 图像分辨率 采样 网格 台阶",
   gaintrade:"带宽增益 GBW 比较基线",
   drive:"输出驱动 电流 限幅 运放",
   leakage:"FFT 栅栏效应 频谱泄漏 Hann 窗函数",
   walden:"ADC 能效 FoM 有效位数 ENOB",
   rare:"BER 错码 零失效 置信度",
   dgmux:"MUX 二选一 多路选择器 数据通路 掩码 位运算 Verilog RTL",
   dgwidth:"比较器 溢出 截断 寄存器 PWM 占空比 无符号数 Verilog RTL",
   dgfault:"故障注入 仿真 测试平台 真值表 stuck-at 卡死 testbench RTL",
   dgcover:"向量 覆盖率 故障模拟 固定故障 stuck-at 测试集 验证",
   dgfsm:"FSM 有限状态机 Mealy 序列检测 重叠 复位",
   dgdds:"DDS 数字频率合成 相位累加器 调谐字 折叠 混叠 Nyquist",
   dgdecim:"抽取 降采样 混叠 FIR 平均滤波 数字信号处理 DSP",
   dglink:"SerDes 采样窗口 抖动 时序 电平门限 串行接口 码间干扰",
   dgreuse:"权重复用 缓存 存内计算 SRAM 访存 机器学习 AI 低功耗",
   dgroof:"Roofline 屋顶线模型 算力 带宽 神经网络 MAC 矩阵乘法 吞吐率",
   rfchain:"RF receiver blocker 阻塞 信号链 增益预算 混频器 接收灵敏度",
   rfvna:"S参数 S11 S21 VNA 矢量网络分析仪 插入损耗 回波损耗 RLC",
   rflnet:"L型阻抗匹配 LC 史密斯圆图 Smith Chart 电纳 电抗",
   rfyfactor:"Y因子 Y factor NF 噪声系数 ENR 冷热噪声 噪声源",
   rfspur:"IP2 二阶互调 2x2 杂散 半中频 混频器 下变频",
   rfref:"PLL 本振 参考杂散 频谱仪 RBW 分辨率带宽 PFD",
   rfphase:"相噪 本振抖动 积分 相位噪声 Phase Noise Jitter SSB",
   rffold:"欠采样 带通采样 中频 频谱搬移 混叠 Nyquist 奈奎斯特区 ADC",
   rfharm:"射频功放 PA 波形工程 F类 B类 漏极效率 谐波终端",
   rfarray:"相控阵 天线阵列 阵列因子 波束偏斜 栅瓣 宽带 波束形成",
   resist:"光刻胶 正性胶 负性胶 显影剂 掩模 曝光 阈值 photoresist",
   oxsplit:"二氧化硅 热氧化 沉积 硅消耗 SiO2 CMOS",
   etch:"图形转移 刻蚀 侧蚀 干法 各向同性 RIE 掩膜 etching",
   liftoff:"金属剥离 胶底切 覆盖 阴影 蒸发沉积 lift-off liftoff undercut",
   stepheight:"台阶仪 厚度 轮廓仪 斜率 形貌 量测 profilometer",
   activate:"电活化 退火 杂质 掺杂 剂量 方阻 迁移率 RTA anneal",
   overlay:"套刻 偏移 接触面积 键合对准 3D bonding",
   stackrc:"堆叠 3D 键合寄生 垂直互连 Elmore RC 延时",
   cdwindow:"线宽控制 工艺窗口 参数波动 正态分布 标准差 合格率 CD SPC",
   bondyield:"已知良片 KGD 裸片 堆叠良率 3D 封装 键合 缺陷",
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
 const appNotes=window.LIBRARY.items.filter(x=>x.noteLab)
 const companions=window.LIBRARY.items.filter(x=>x.companion)
 for(const x of [...appNotes,...companions])courseMap.set(x.id,[x.noteLab||x.companion])
 const accompanies=(id,lab)=>courseMap.get(id)?.includes(lab)
 const extraCourses=window.LIBRARY.items.filter(x=>x.companion||x.id.startsWith('course-')&&courseMap.has(x.id))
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
 function search(q,g,stage=''){
   const candidates=(g?.keys||ordered).filter(k=>!stage||stage===level(k))
   if(!q.trim())return candidates
   const {field,tests}=window.openLabSearch,terms=tests(q)
   const ranked=[]
   for(const k of candidates){
     const d=demos[k]
     const title=field(d.title),meta=field([d.section.title,d.section.id,d.theme.name,d.question,d.chartTitle,aliases[k]||''].join('|'))
     // Rf denotes a feedback resistor, not radio frequency.
     const params=field(d.cfg.map(c=>c[1]).join(' ').replace(/反馈电阻\s*Rf/g,'反馈电阻'))
     const scores=terms.map(test=>test(title)*5||test(meta)*2||Number(Boolean(test(params))))
     if(!scores.includes(0))ranked.push({k,score:scores.reduce((a,b)=>a+b,0)})
   }
   return ranked.sort((a,b)=>b.score-a.score).map(r=>r.k)
 }
 const practiceQuery=/综合实践|芯片设计实践|反相器设计|实践项目/
 const processQuery=/从一片硅|芯片制造|制造流程|芯片生产|流片流程|芯片全流程|晶圆制造|硅片制造|芯片工艺|半导体制造|封装\s*测试|封测/
 function resultsFor(q,area){
   if(!q.trim())return ''
   const group=tracks.find(g=>g.title===area)
   const matching=search(q,group)
   if(practiceQuery.test(q)||/^(?:CMOS\s*)?反相器$/i.test(q.trim()))return window.practiceBanner()+related(matching.slice(0,3))
   if(processQuery.test(q)&&(!area||group?.id==='fab'))return window.openLabChip.banner()+related(matching.slice(0,3))
   if(!matching.length)return ''
   return related(matching.slice(0,3))
 }
 const sample={analog:['invert','sc','adc'],digital:['dgmux','dgfsm','ledmix'],rf:['rfvna','rfphase','rfarray'],eda:['timing','wire','irdrop'],devices:['diode','mos','swing'],fab:['resist','etch','interposer'],materials:['bragg','afm','fourprobe'],board:['eye','proximity','buck']}
 function gallery(group,E){
   const legacy={'滤波器设计':'analog','采样与转换':'analog','模拟与器件':'analog','数字与射频':'digital'}
   const g=byArea(group)||byArea(Object.hasOwn(legacy,group)?legacy[group]:'')
   const current=tracks.find(t=>t.title===group)||g
   const links=tracks.map(t=>`<a href="${areaLink(t)}" ${current===t?'aria-current="page"':''}>${t.title}<span>${t.keys.length}</span></a>`).join('')
   const key=current?current.id:''
   return `<section class="workshop" data-section="${key}"><div class="bench-title"><h1>互动实验</h1>
   <div class="lab-filters"><input type="search" aria-label="搜索互动实验" placeholder="搜索实验，例如 FFT、光刻、运放" id="lab-query" maxlength="60">
   <select aria-label="实验难度" id="lab-level"><option value="">全部难度</option><option>入门</option><option>进阶</option></select></div></div>
   ${!current||current.id==='fab'?window.openLabChip.banner():''}
   ${!current?window.practiceBanner():''}
   <div class="shelf"><aside class="bench-tabs" aria-label="按专业浏览"><a href="#lab" ${current?'':'aria-current="page"'}>全部方向<span>${ordered.length}</span></a>${links}</aside>
   <div class="lab-results">${listing(current,'','')}</div></div></section>`
 }
 function listing(g,q,stage){
   if(practiceQuery.test(q))return '<a class="cf-study" href="#practice">综合实践 · 反相器设计 →</a>'
   const visible=search(q,g,stage)
   if(processQuery.test(q)&&!visible.length&&(!g||g.id==='fab'))return '<a class="cf-study" href="#chip">从一片硅到一颗芯片 · 全流程动画 →</a>'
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
   const refresh=()=>{
    target.innerHTML=listing(byArea(w.dataset.section),box.value,stage.value)
    w.querySelectorAll('.cf-banner,.pr-banner').forEach(el=>{el.hidden=Boolean(box.value.trim()||stage.value)})
   }
   box.oninput=e=>{if(!e.isComposing)refresh()}
   box.oncompositionend=refresh
   stage.onchange=refresh
   w.addEventListener('click',e=>{if(e.target.id==='lab-clear'){stage.value=box.value='';refresh();box.focus()}})
 }
 function page(id,group,index,E){
   if(!ordered.includes(id))return gallery(group,E)
   const d=demos[id],g=d.section,reading=index.get(d.ref),i=g.keys.indexOf(id)
   const relatedNotes=appNotes.filter(x=>x.noteLab===id)
   const references=relatedNotes.length?`<section class="bench-notes panel"><h2>配套应用笔记</h2>${relatedNotes.map(x=>
    `<a href="#read/${x.id}/lab/${id}"><b>${E(x.title)}</b><span>${E(x.by.split(' · ')[0])} · ${x.lang} · ${x.ext}</span></a>`).join('')}</section>`:''
   const courses=extraCourses.filter(x=>accompanies(x.id,id)&&x.id!==reading.id)
   const relatedCourses=courses.length?`<section class="bench-notes bench-courses panel"><h2>配套课程与技术资料</h2>${courses.map(x=>
    `<a href="#read/${x.id}/lab/${id}"><b>${E(x.title)}</b><span>${E(x.by.split(' · ')[0])} · ${x.lang}${x.requiresYT?' · 视频可能需 VPN':''}</span></a>`).join('')}</section>`:''
   const next=i+1<g.keys.length?`<a href="#lab/${g.keys[i+1]}">下一个实验 · ${demos[g.keys[i+1]].title} →</a>`:`<a href="${areaLink(g)}">返回${g.title}实验 →</a>`
   return `<section class="bench-detail"><div class="crumb"><a href="#lab">互动实验</a><i>/</i><a href="${areaLink(g)}">${g.title}</a><i>/</i>${d.theme.name}</div>
    <div class="bench-title"><h1>${d.title}</h1><select id="lab-switch" aria-label="切换实验"><option disabled selected value="">切换实验</option>${tracks.map(t=>`<optgroup label="${t.title}">${t.keys.map(k=>`<option value="${k}">${demos[k].title}</option>`).join('')}</optgroup>`).join('')}</select></div>
    <p class="lead">${d.question}</p><div id="demo"></div><div class="bench-end"><a href="#read/${reading.id}${accompanies(reading.id,id)?'/lab/'+id:''}">配套学习 · ${E(reading.title)} →</a>${next}</div>${references}${relatedCourses}</section>`
 }
 return {page,related,jump,topic,bind,resultsFor,accompanies,count:ordered.length}
}
