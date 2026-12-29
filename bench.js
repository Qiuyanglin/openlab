'use strict'
window.makeBench=({hz,fmt,stat,plot})=>{
 const txt=u=>n=>fmt(n,3)+' '+u,volts=txt('V'),mv=txt('mV'),ns=txt('ns'),pf=txt('pF'),kohm=txt('kΩ')
 const t=(n,m=0)=>Array.from({length:5},(_,i)=>fmt(m+i*(n-m)/4,2))
 const group='工程测试',pi=Math.PI,cap=['c','总线电容',20,400,10,150,pf]
 const clip=(v,l)=>Math.max(-l,Math.min(l,v))
 const osc=['bw','示波器带宽',20,500,10,100,txt('MHz')]
 return {
  invert:{
   group:'模拟电路',title:'反相放大器与削顶',question:'反馈电阻加倍，输出也一定加倍吗？',
   cfg:[['rf','反馈电阻 Rf',1,100,1,20,kohm],['a','输入峰值',0.1,2,0.1,1,volts],['rail','输出摆幅上限 ±',1,5,0.25,3,volts]],
   chartTitle:'正弦输入与输出摆幅',legends:['输入','实际输出'],x:'时间 (ms) · 1 kHz',y:'电压 (V)',
   formula:'V<sub>out</sub> = −R<sub>f</sub> V<sub>in</sub> / R<sub>in</sub>',
   model:'Rin = 10 kΩ，同相端接地。假设输入电流为零、开环增益无穷大，线性区外按对称输出限幅处理。未计带宽、压摆率或负载。',
   preset:'观察 5 倍反相增益的削顶',apply:s=>Object.assign(s,{rf:50,a:1,rail:3}),
   render:({rf,a,rail})=>{
    const g=rf/10,v=u=>a*Math.sin(4*pi*u)
    return {plot:plot({xt:t(2),yt:[5,2.5,0,-2.5,-5],curves:[u=>0.5+v(u)/10,u=>0.5+clip(-g*v(u),rail)/10],label:'反相放大器输入与经摆幅限幅的输出'}),
     readings:stat('线性增益','−'+fmt(g)+' 倍')+stat('输出峰值',volts(Math.min(g*a,rail)))+stat('最大线性输入',volts(rail/g)),
     note:`线性模型预计峰值为 <b>${volts(g*a)}</b>。${g*a>rail+1e-10?'输出已经削顶。减小反馈电阻或输入幅度，直到正弦恢复。':'输入正峰对应输出负峰。保持输入不变，增大反馈电阻，观察何时出现平台。'}`}
   }
  },
  probe:{
   group,title:'示波器探头的负载',question:'接上探头后，电路的带宽为什么变小？',
   cfg:[['r','信号源内阻',1,50,1,10,kohm],['c','节点自身电容',2,60,1,8,pf],['p','探头输入电容',1,100,1,12,pf]],
   chartTitle:'探头接入前后的幅频响应',legends:['原始节点','接入探头'],x:'频率 (Hz) · 对数刻度',y:'增益 (dB)',
   formula:'f<sub>c</sub> = 1 / [2πR (C + C<sub>p</sub>)]',
   model:'将被测节点视为带内阻的理想源。高阻探头只计并联电容，忽略探头输入电阻、地线电感和示波器自身带宽。',
   preset:'换用 2 pF 低电容探头',apply:s=>{s.p=2},
   render:({r,c,p})=>{
    const fc=n=>1e9/(2*pi*r*n),a=fc(c),b=fc(c+p)
    return {plot:plot({xt:['10k','100k','1M','10M','100M'],yt:[0,-20,-40,-60,-80],curves:[a,b].map(f=>u=>1-Math.log10(1+(10**(4+4*u)/f)**2)/8),label:'探头电容增加后，高频部分的信号先衰减'}),
     readings:stat('原带宽',hz(a))+stat('测得带宽',hz(b))+stat('带宽损失',fmt(100*(1-b/a))+'%'),
     note:`测量后保留了原带宽的 <b>${fmt(100*b/a)}%</b>。即使直流输入阻抗很高，探头并联电容仍会拖慢快速边沿。`}
   }
  },
  rise:{
   group,title:'带宽与上升时间',question:'示波器带宽有限时，边沿会慢多少？',
   cfg:[osc,['tr','信号上升时间',1,20,0.5,3,ns]],
   chartTitle:'带宽对阶跃边沿的影响',legends:['原始信号','仪器显示'],x:'相对边沿中心时间 (ns)',y:'归一化幅度',
   formula:'t<sub>测</sub> ≈ √(t<sub>信号</sub>² + t<sub>仪器</sub>²)',
   model:'使用高斯低通模型，以 10% 至 90% 定义上升时间。高斯响应下仪器上升时间约为 0.34 / BW。图中已对齐两个波形的中点。',
   preset:'对比 1 ns 边沿与 100 MHz 示波器',apply:s=>{s.bw=100;s.tr=1},
   render:({bw,tr})=>{
    const inst=340/bw,both=Math.hypot(inst,tr)
    const erf=x=>{const a=Math.abs(x),v=1/(1+0.3275911*a);return Math.sign(x)*(1-(((((1.061405429*v-1.453152027)*v+1.421413741)*v-0.284496736)*v+0.254829592)*v)*Math.exp(-a*a))}
    return {plot:plot({xt:t(24,-24),yt:t(0,1),curves:[tr,both].map(w=>u=>0.5+0.5*erf(1.8123876*(48*u-24)/w)),label:'高斯模型中测量带宽把信号边沿展宽'}),
     readings:stat('仪器上升时间',ns(inst))+stat('显示上升时间',ns(both))+stat('相对偏差',fmt(100*(both/tr-1))+'%'),
     note:`让示波器带宽提高一倍，仪器自身的上升时间就会减半。若想让偏差小于 5%，在此模型下带宽需要超过 <b>${fmt(340/tr/Math.sqrt(1.05**2-1),1)} MHz</b>。`}
   }
  },
  pullup:{
   group,title:'I²C 上拉与总线电容',question:'怎样让信号更快回到高电平，又不过度耗电？',
   cfg:[['r','上拉电阻',1,10,0.1,4.7,kohm],cap,['v','上拉电源',1.8,3.3,0.1,3.3,volts]],
   chartTitle:'开漏输出释放后的上升沿',legends:['总线电压','电源的 70%'],x:'释放后的时间 (µs)',y:'电压 (V)',
   formula:'t<sub>30–70%</sub> = RC ln(7 / 3)',
   model:'低电平按 0 V 计。开漏管释放后，上拉电阻给总线电容充电。绿点为 70% 电平处，模型不计漏电和驱动管压降。',
   preset:'将上拉电阻减到 1 kΩ',apply:s=>{s.r=1},
   render:({r,c,v})=>{
    const tau=r*c,span=5
    return {plot:plot({xt:t(span),yt:t(0,4),curves:[u=>v*(1-Math.exp(-span*1000*u/tau))/4,()=>0.7*v/4],dots:[[-Math.log(0.3)*tau/5000,0.7*v/4,'teal']],label:'开漏总线从零上升到高电平'}),
     readings:stat('30–70% 时间',ns(tau*Math.log(7/3)))+stat('低态电流',fmt(v/r)+' mA')+stat('低态功耗',fmt(v*v/r)+' mW'),
     note:`上拉电阻减半时，上升时间减半，低电平时的静态功耗却翻倍。固定 R，比较不同走线和器件带来的总线电容。`}
   }
  },
  shunt:{
   group,title:'分流电阻与电流测量',question:'测量信号更大，付出的功耗代价是多少？',
   cfg:[['r','分流电阻',1,50,1,10,txt('mΩ')],['i','被测电流',0.1,5,0.1,2,txt('A')],['off','输入失调',10,500,10,100,txt('µV')]],
   chartTitle:'分流电阻上的压降',legends:['理想压降','当前电流下的读数'],x:'负载电流 (A)',y:'差分电压 (mV)',
   formula:'V = IR　·　P = I²R',
   model:'输入失调按正值叠加，橙色虚线是当前电流下含失调的读数。只考虑分流器的欧姆损耗与前端固定失调，忽略增益误差和温漂。',
   preset:'观察小电流下的失调',apply:s=>Object.assign(s,{r:2,i:0.1,off:200}),
   render:({r,i,off})=>{
    const v=i*r,m=v+off/1000,span=6*r
    return {plot:plot({xt:t(5),yt:t(0,span),curves:[u=>5*u*r/span,()=>m/span],dots:[[i/5,v/span,'teal']],label:'线性电流检测电压与固定失调的关系'}),
     readings:stat('信号电压',mv(v))+stat('分流器耗散',fmt(i*v)+' mW')+stat('相对误差',fmt(off/10/v,3)+'%'),
     note:`当前读数相当于 <b>${fmt(m/r,4)} A</b>。加大电阻能减小失调造成的相对误差，同时增加串联压降和功耗。`}
   }
  },
  buck:{
   group,title:'降压电源的输出纹波',question:'增大滤波电容，为什么不能完全消除纹波？',
   cfg:[['c','输出电容',2,100,1,22,txt('µF')],['r','电容 ESR',0,100,1,30,txt('mΩ')],['f','开关频率',200,1000,10,500,txt('kHz')]],
   chartTitle:'电容充放电与串联电阻压降',legends:['理想电容','计入 ESR'],x:'时间 (µs) · 两个开关周期',y:'去除直流分量 (mV)',
   formula:'ΔV<sub>C,pp</sub> ≈ ΔI<sub>L,pp</sub> / (8fC)',
   model:'连续导通，固定 50% 占空比，流入电容的电流为峰峰值 1 A 的对称三角波。改变频率时保持电流纹波不变，忽略 ESL 与开关尖峰。',
   preset:'隔离电容本身的影响',apply:s=>{s.r=0},
   render:({r,c,f})=>{
    const ideal=1e6/(8*f*c),span=Math.ceil((ideal+r)/2)+1
    const cap=u=>{const p=2*u%1,x=p%0.5;return (p<0.5?1:-1)*8*ideal*(x*x-0.5*x)}
    const real=u=>cap(u)+r*(0.5-2*Math.abs((2*u%1)-0.5))
    // On the first half period the derivative in phase p is 16*ideal*(p-1/4) + 2*r.
    const x=Math.max(0,0.25-r/(8*ideal)),pp=2*Math.abs(real(x/2))
    return {plot:plot({xt:t(2000/f),yt:t(-span,span),curves:[cap,real].map(fn=>u=>0.5+fn(u)/(2*span)),label:'两周期电容积分纹波和 ESR 电压之和'}),
      readings:stat('电容峰峰值',mv(ideal))+stat('ESR 峰峰值',mv(r))+stat('合成峰峰值',mv(pp)),
      note:`总纹波按瞬时电压相加。两项的峰值出现时刻不同，不能直接把两个峰峰值相加。只增大电容，观察橙线如何接近三角波。`}
   }
  }
 }
}
