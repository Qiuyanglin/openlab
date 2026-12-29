'use strict'
// Standalone teaching models. Slider units are given next to their controls.
window.makeElectronics = ({hz,fmt,stat,plot}) => {
  const tau = 2*Math.PI
  const unit = u => v => fmt(v)+' '+u
  const volts = unit('V'), ohms = unit('Ω')
  const analog = '模拟与器件', digital = '数字与射频'
  const pct = n => fmt(100*n,2)+'%'

  // An ideal symmetric slew limiter tracks its target whenever the slope allows.
  // For a periodic sine, y(0) = -y(T/2). Solve for y(0) to avoid startup artifacts.
  function slewTrace(amplitude,khz,sr) {
    const n = 1024, step = sr*1000/(khz*n)
    const target = Array.from({length:n+1},(_,i)=>amplitude*Math.sin(tau*i/n))
    const move = (y,i) => Math.min(y+step,Math.max(y-step,target[i]))
    let lo = -amplitude, hi = 0
    for(let k=0;k<32;k++){
      const start = (lo+hi)/2
      let y = start
      for(let i=1;i<=n/2;i++) y = move(y,i)
      if(start+y > 0) hi = start
      else lo = start
    }
    const signal = [(lo+hi)/2]
    for(let i=1;i<=n;i++) signal.push(move(signal[i-1],i))
    return u => {
      const t = (2*u%1)*n, i = Math.floor(t)
      return signal[i]+(signal[i+1]-signal[i])*(t-i)
    }
  }

  return {
    gbw:{
      title:'运放增益带宽积', group:analog,
      question:'闭环增益提高十倍，还能放大同样快的信号吗？',
      cfg:[
        ['gbw','增益带宽积',1,50,1,10,unit('MHz')],
        ['gain','同相闭环增益 G',1,100,1,10,v=>v+' 倍'],
        ['f','信号频率',3,8,0.01,5,v=>hz(10**v)]
      ],
      chartTitle:'闭环幅频响应',legends:['同相放大器','单位增益缓冲器'],
      x:'频率 (Hz) · 对数刻度',y:'增益 (dB)',
      formula:'f<sub>−3 dB</sub> ≈ GBW / G',
      model:'同相电压反馈运放，信号增益等于噪声增益。采用单主极点近似，假设直流开环增益远大于 G，忽略压摆率和其他极点。绿点标出信号频率。',
      preset:'用 100 倍增益放大 100 kHz 信号',
      apply:s=>{s.gbw=10;s.gain=100;s.f=5},
      render:({gbw,gain,f})=>{
        const ft = gbw*1e6, bw = ft/gain, freq = 10**f
        const amp = (g,v) => g/Math.hypot(1,v*g/ft)
        const norm = a => (20*Math.log10(a)+40)/80
        const line = g => u => norm(amp(g,10**(3+5*u)))
        const actual = amp(gain,freq)
        return {
          plot:plot({xt:['1k','10k','100k','1M','10M','100M'],yt:['40','20','0','−20','−40'],
            curves:[line(gain),line(1)],dots:[[(f-3)/5,norm(actual),'teal']],
            label:'同相放大器和缓冲器的增益曲线，闭环带宽 '+hz(bw)}),
          readings:stat('闭环带宽',hz(bw))+stat('实际增益',fmt(actual,3)+' 倍')+stat('相对低频',pct(actual/gain)),
          note:'输入为 '+hz(freq)+' 时，增益比低频下降了 <b>'+fmt(-20*Math.log10(actual/gain))+' dB</b>。'+
            (Math.abs(freq/bw-1)<0.001?'恰好到达带宽边界，幅度只剩低频的 1/√2。':'保持 GBW 不变，试着把 G 调大，观察曲线左上方的拐点往哪里移动。')
        }
      }
    },
    slew:{
      title:'压摆率与大信号失真',group:analog,
      question:'正弦波为什么会变成近似三角波？',
      cfg:[
        ['amp','目标峰值',0.2,2,0.1,1.5,volts],
        ['khz','信号频率',50,1000,10,500,unit('kHz')],
        ['sr','压摆率 SR',0.5,15,0.5,3,unit('V/μs')]
      ],
      chartTitle:'正弦跟随波形',legends:['目标输出','限速后输出'],
      x:'时间 / 周期 T',y:'输出电压 (V)',
      formula:'SR<sub>所需</sub> = 2πfV<sub>p</sub>',
      model:'稳态跟随器仅限制正负斜率，忽略小信号带宽、输出摆幅和负载限制。横轴始终显示两个周期，改变频率会改变每格代表的时间。',
      preset:'观察 500 kHz 大信号限速',
      apply:s=>{s.amp=1.5;s.khz=500;s.sr=1},
      render:({amp,khz,sr})=>{
        const required = tau*khz*amp/1000, limit = sr*1e6/(tau*amp)
        const y = slewTrace(amp,khz,sr)
        return {
          plot:plot({xt:['0','0.5','1','1.5','2'],yt:['2','1','0','−1','−2'],
            curves:[u=>0.5+amp*Math.sin(2*tau*u)/4,u=>0.5+y(u)/4],dots:[],
            label:'目标与限速后的正弦波，'+(required>sr?'斜率受限':'波形重合')}),
          readings:stat('所需压摆率',fmt(required)+' V/μs')+stat('当前压摆率',sr+' V/μs')+stat('满功率带宽',hz(limit)),
          note:'正弦波在<b>过零处</b>最陡，每个周期长 '+fmt(1000/khz)+' μs。'+
            (required>sr?'输出最多只能跟上所需峰值斜率的 '+pct(sr/required)+'。减小峰值或降低频率，让两条线重新重合。':'当前斜率足够，两条波形重合。若峰值加倍，跟上同一频率所需的压摆率也会加倍。')
        }
      }
    },
    mos:{
      title:'NMOS 输出特性',group:analog,
      question:'漏源电压继续增大，漏电流为什么几乎不变？',
      cfg:[
        ['vg','栅源电压 VGS',0,1.8,0.05,1.4,volts],
        ['vd','漏源电压 VDS',0,2,0.05,0.5,volts],
        ['vt','阈值电压 VTH',0.3,0.7,0.05,0.5,volts]
      ],
      chartTitle:'漏电流与漏源电压',legends:['当前栅压','VGS = 1 V'],
      x:'漏源电压 (V)',y:'漏电流 (mA)',
      formula:'V<sub>OV</sub> = V<sub>GS</sub> − V<sub>TH</sub>',
      model:'长沟道 NMOS 平方律，β = 1 mA/V²。源极与衬底相连，忽略亚阈值电流和沟道长度调制。绿点为工作点。导通后，饱和区电流为 β(VGS − VTH)² / 2。',
      preset:'把工作点移至饱和边界',
      apply:s=>{if(s.vg<=s.vt)s.vg=1.4;s.vd=+(s.vg-s.vt).toFixed(2)},
      render:({vg,vd,vt})=>{
        const ov = +(vg-vt).toFixed(2)
        const current = (vgs,vds) => {
          const over = Math.max(0,vgs-vt), v = Math.min(vds,over)
          return (over-v/2)*v
        }
        const id = current(vg,vd)
        const region = ov<=0?'截止区':vd<ov?'线性区':vd===ov?'饱和边界':'饱和区'
        return {
          plot:plot({xt:['0','0.5','1','1.5','2'],yt:['1.2','0.9','0.6','0.3','0'],
            curves:[u=>current(vg,2*u)/1.2,u=>current(1,2*u)/1.2],dots:[[vd/2,id/1.2,'teal']],
            label:'NMOS 输出特性，工作区为'+region+'，电流 '+fmt(id*1000,3)+' μA'}),
          readings:stat('工作区',region)+stat('过驱动电压',volts(ov))+stat('漏电流',fmt(id*1000,3)+' μA'),
          note:ov<=0?'栅源电压未超过阈值，模型中的漏电流为零。将栅压升到 <b>'+volts(vt)+'</b> 以上，观察导电沟道形成。':
            '饱和边界在 VDS = <b>'+volts(ov)+'</b>。'+(vd<ov?'当前仍在线性区，增加 VDS 会提高漏电流。':'继续增大 VDS，理想曲线已变平。提高栅压后，观察边界和平台电流一起改变。')
        }
      }
    },
    power:{
      title:'CMOS 动态功耗',group:digital,
      question:'电压减半和时钟减半，哪一种更省电？',
      cfg:[
        ['v','供电电压 VDD',0.4,1.4,0.05,1.2,volts],
        ['f','时钟频率',50,500,10,400,unit('MHz')],
        ['alpha','每周期上升次数 α',0.05,1,0.05,0.5,v=>fmt(v)]
      ],
      chartTitle:'开关功耗与电压',legends:['当前时钟','半频时钟'],
      x:'供电电压 (V)',y:'开关功耗 (μW)',
      formula:'P = α C<sub>L</sub> V<sub>DD</sub>² f',
      model:'负载电容 1 pF，每次翻转都完成全摆幅充放电。α 为每周期平均 0→1 次数。绿点为当前工作点。不计漏电和短路功耗，也不判断降压后的时序能否满足。',
      preset:'切换到 0.6 V 供电',
      apply:s=>{s.v=0.6},
      render:({v,f,alpha})=>{
        const watts = voltage => alpha*f*voltage*voltage // pF × MHz × V² gives μW
        const p = watts(v)
        return {
          plot:plot({xt:['0','0.35','0.7','1.05','1.4'],yt:['1000','750','500','250','0'],
            curves:[u=>watts(1.4*u)/1000,u=>watts(1.4*u)/2000],dots:[[v/1.4,p/1000,'teal']],
            label:'动态功耗按供电电压的平方增加，当前 '+fmt(p,3)+' μW'}),
          readings:stat('开关功耗',fmt(p,3)+' μW')+stat('半频功耗',fmt(p/2,3)+' μW')+stat('每周期能耗',fmt(p/f*1000,3)+' fJ'),
          note:'同一频率下，当前功耗是 1.2 V 时的 <b>'+pct((v/1.2)**2)+'</b>。频率减半只会让单位时间内的翻转次数减半，而电压减半能让每次充电从电源取得的能量降到四分之一。'
        }
      }
    },
    match:{
      title:'阻抗匹配与驻波',group:digital,
      question:'负载的电阻正好是 50 Ω，就一定没有反射吗？',
      cfg:[
        ['r','负载电阻 R',0,200,1,50,ohms],
        ['x','负载电抗 X',-100,100,1,50,ohms],
        ['z','特性阻抗 Z₀',25,100,5,50,ohms]
      ],
      chartTitle:'传输线上的电压包络',legends:['总电压幅值','入射波幅值'],
      x:'距负载的距离 / 波长 λ',y:'归一化电压幅值',
      formula:'Γ = (Z<sub>L</sub> − Z₀) / (Z<sub>L</sub> + Z₀)',
      model:'无损传输线，Z₀ 为实数，负载 ZL = R + jX。以入射电压幅度为 1，从负载向信号源观察。X 为正时呈感性，为负时呈容性。',
      preset:'消除反射，匹配当前 Z₀',
      apply:s=>{s.r=s.z;s.x=0},
      render:({r,x,z})=>{
        const den = (r+z)**2+x*x
        const re = (r*r+x*x-z*z)/den, im = 2*x*z/den
        const g = r===0?1:Math.hypot(re,im)
        const wave = u => Math.hypot(Math.cos(2*tau*u)+re,Math.sin(2*tau*u)+im)
        return {
          plot:plot({xt:['0','0.25','0.5','0.75','1'],yt:['2','1.5','1','0.5','0'],
            curves:[u=>wave(u)/2,()=>0.5],dots:[],
            label:'沿一波长的电压包络，反射功率占入射功率的 '+pct(g*g)}),
          readings:stat('反射系数 |Γ|',fmt(g,3))+stat('反射功率占比',pct(g*g))+stat('驻波比',g===1?'∞':fmt((1+g)/(1-g))),
          note:g===0?'<b>负载匹配</b>，入射功率全部进入负载，电压包络沿线保持不变。只改变电抗，观察反射如何出现。':
            (g===1?'<b>全反射</b>，纯电抗负载或短路不消耗平均功率。':'电压最大值为入射幅值的 <b>'+fmt(1+g,3)+' 倍</b>，最小值为 '+fmt(1-g,3)+' 倍。')+
            '要消除反射，电阻应为 '+ohms(z)+'，同时电抗应为零。'
        }
      }
    },
    rlc:{
      title:'串联 RLC 谐振',group:digital,
      question:'同一个谐振频率，怎样只让更窄的频带通过？',
      cfg:[
        ['r','串联电阻 R',20,200,5,60,ohms],
        ['l','电感 L',50,200,5,100,unit('μH')],
        ['c','电容 C',2,10,0.5,5,unit('nF')]
      ],
      chartTitle:'电阻两端的带通响应',legends:['当前电路','R = 100 Ω'],
      x:'频率 (kHz)',y:'幅度比 |VR / Vin|',
      formula:'f₀ = 1 / (2π√LC)　Q = 2πf₀L / R',
      model:'理想电压源驱动串联 RLC，取电阻两端的电压。忽略电感和电容的寄生损耗。两个绿点为半功率点，电压幅值等于峰值的 1/√2。',
      preset:'将电阻降至 20 Ω',
      apply:s=>{s.r=20},
      render:({r,l,c})=>{
        const L = l*1e-6, C = c*1e-9, f0 = 1/(tau*Math.sqrt(L*C))
        const bw = r/(tau*L), mid = Math.hypot(f0,bw/2)
        const low = mid-bw/2, high = mid+bw/2
        const line = R => u => {
          const w = tau*1e6*u
          return w===0?0:R/Math.hypot(R,w*L-1/(w*C))
        }
        return {
          plot:plot({xt:['0','200','400','600','800','1000'],yt:['1','0.75','0.5','0.25','0'],
            curves:[line(r),line(100)],dots:[low,high].map(f=>[f/1e6,Math.SQRT1_2,'teal']),
            label:'串联谐振带通响应，谐振频率 '+hz(f0)+'，半功率带宽 '+hz(bw)}),
          readings:stat('谐振频率',hz(f0))+stat('品质因数 Q',fmt(f0/bw))+stat('半功率带宽',hz(bw)),
          note:'半功率点在 <b>'+hz(low)+'</b> 与 <b>'+hz(high)+'</b>。固定 L 和 C，只减小 R，谐振频率不变，带宽 R / (2πL) 按比例缩小，Q 随之增大。'
        }
      }
    }
  }
}
