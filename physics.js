'use strict'
// Generic teaching examples, independent of foundry models and external files.
window.makePhysics=({hz,fmt,stat,plot})=>{
  const devices='器件物理', rf='射频通信'
  const unit=u=>v=>fmt(v)+' '+u
  const volt=unit('V'), db=unit('dB'), dbm=unit('dBm'), ohm=unit('Ω')
  const kq=1.380649e-23/1.602176634e-19  // V/K
  const thermal=300*kq
  const current=i=>{
    const power=Math.max(-5,Math.min(0,Math.floor(Math.log10(i)/3)))
    return fmt(i/10**(3*power))+' '+['f','p','n','μ','m',''][power+5]+'A'
  }
  // Abrupt silicon p-n junction, concentrations in cm⁻³, results in SI.
  const barrier=n=>thermal*Math.log(1e17*10**n/1e20)
  const MHz=f=>hz(f*1e6)
  return {
    diode:{
      group:devices,title:'PN 结正向伏安特性',
      question:'电压只增加几十毫伏，电流为什么能翻好几倍？',
      cfg:[
        ['v','正向电压',0.1,0.5,0.001,0.4,v=>fmt(v,3)+' V'],
        ['n','理想因子 n',1,2,0.05,1.4,v=>fmt(v)],
        ['is','饱和电流 Iₛ',1,10,1,2,unit('pA')]
      ],
      chartTitle:'正向电流随偏压的变化',legends:['当前理想因子','理想因子为 1'],
      x:'正向电压 (V)',y:'正向电流 (A) · 对数刻度',
      formula:'I = Iₛ [exp(V / nVₜ) − 1]',
      model:'温度 300 K，热电压 Vₜ 约 25.85 mV。比较两只饱和电流相同的二极管，忽略串联电阻和大电流效应。绿点为工作点。',
      preset:'观察 n = 1 时的斜率',
      apply:s=>{s.n=1;s.v=0.4},
      render:({v,n,is})=>{
        const i0=is*1e-12
        const amp=(x,m)=>i0*Math.expm1(x/(m*thermal))
        const y=i=>(Math.log10(i)+12)/10
        const trace=m=>u=>y(amp(0.1+0.4*u,m))
        const i=amp(v,n), vt=n*thermal, step=vt*Math.log(10)
        const resistance=vt/(i+i0), j=Math.min(3,Math.floor(Math.log10(resistance)/3))
        return {
          plot:plot({xt:['0.1','0.2','0.3','0.4','0.5'],yt:['10m','100μ','1μ','10n','100p','1p'],
            curves:[trace(n),trace(1)],dots:[[(v-0.1)/0.4,y(i),'teal']],
            label:'正向电流随电压指数增加，工作点电流 '+current(i)}),
          readings:stat('正向电流',current(i))+stat('微分电阻',fmt(resistance/10**(3*j))+' '+['Ω','kΩ','MΩ','GΩ'][j])+stat('热电压',fmt(thermal*1000)+' mV'),
          note:'当电流远大于饱和电流时，每升高约 <b>'+fmt(step*1000,1)+' mV</b>，电流就增至原来的十倍。试着把理想因子从 1 调到 2，观察半对数图上的斜率。'
        }
      }
    },
    junction:{
      group:devices,title:'耗尽层与结电容',
      question:'反向电压越高，为什么结电容反而越小？',
      cfg:[
        ['vr','反向电压',0,5,0.01,1,volt],
        ['n','施主浓度',15,17,0.05,16,v=>fmt(10**(v-15))+' × 10¹⁵ cm⁻³'],
        ['a','结面积',100,1000,25,400,unit('μm²')]
      ],
      chartTitle:'相对零偏压的变化',legends:['耗尽层宽度','结电容'],
      x:'反向电压 (V)',y:'相对零偏值 (倍)',
      formula:'W ∝ √(V<sub>bi</sub> + V<sub>R</sub>)　Cⱼ = εA / W',
      model:'300 K 硅突变结的耗尽近似。受主浓度 10¹⁷ cm⁻³，本征载流子浓度取 10¹⁰ cm⁻³，相对介电常数取 11.7。仅计算平面结的耗尽电容。',
      preset:'把耗尽层宽度调到零偏的两倍',
      apply:s=>{s.vr=+((3*barrier(s.n)).toFixed(2))},
      render:({vr,n,a})=>{
        const bi=barrier(n), eps=11.7*8.8541878128e-12
        const w=Math.sqrt(2*eps/1.602176634e-19*(bi+vr)*(1e-17+10**(-n))*1e-6)
        const c=eps*a*1e-12/w, scale=v=>Math.sqrt(1+v/bi), factor=scale(vr)
        return {
          plot:plot({xt:['0','1','2','3','4','5'],yt:['3','2','1','0'],
            curves:[u=>scale(5*u)/3,u=>1/(3*scale(5*u))],
            dots:[[vr/5,factor/3,'teal'],[vr/5,1/(3*factor),'teal']],
            label:'反向偏压增大，耗尽层加宽，结电容减小至零偏时的 '+fmt(100/factor)+'%'}),
          readings:stat('内建电势',fmt(bi,3)+' V')+stat('耗尽层宽度',fmt(w*1e6,3)+' μm')+stat('结电容',fmt(c*1e15)+' fF'),
          note:'当前耗尽层宽度为零偏时的 <b>'+fmt(factor)+' 倍</b>，结电容为零偏时的 <b>'+fmt(100/factor,1)+'%</b>。把结面积加倍，留意实际电容的读数。两条曲线按各自的零偏值归一化，因此形状不随面积改变。'
        }
      }
    },
    gm:{
      group:devices,title:'NMOS 转移特性与跨导',
      question:'怎样从漏电流曲线的切线读出跨导？',
      cfg:[
        ['vg','栅源电压 VGS',0,1.5,0.01,1.15,volt],
        ['vt','阈值电压 VTH',0.3,0.7,0.05,0.5,volt],
        ['beta','导电参数 β',0.5,2,0.1,1.5,unit('mA/V²')]
      ],
      chartTitle:'转移曲线和工作点切线',legends:['漏电流','局部切线'],
      x:'栅源电压 (V)',y:'漏电流 (mA)',
      formula:'I<sub>D</sub> = βV<sub>OV</sub>² / 2　gₘ = βV<sub>OV</sub>',
      model:'长沟道平方律，过驱动电压取 VGS − VTH。固定 VDS 为 1.5 V，使导通的器件处于饱和区。阈值以下电流按零处理，忽略沟道长度调制。切线仅用于小信号近似。',
      preset:'切换到 200 mV 过驱动',
      apply:s=>{s.vg=+(s.vt+0.2).toFixed(2)},
      render:({vg,vt,beta})=>{
        const id=v=>beta*Math.max(0,v-vt)**2/2
        const gm=beta*Math.max(0,vg-vt), i=id(vg)
        return {
          plot:plot({xt:['0','0.3','0.6','0.9','1.2','1.5'],yt:['1.5','1','0.5','0'],
            curves:[u=>id(1.5*u)/1.5,u=>(i+gm*(1.5*u-vg))/1.5],
            dots:[[vg/1.5,i/1.5,'teal']],label:'漏电流对栅源电压的局部斜率为 '+fmt(gm,3)+' mS'}),
          readings:stat('漏电流',fmt(i*1000,3)+' μA')+stat('跨导',fmt(gm,3)+' mS')+stat('过驱动电压',fmt(1000*(vg-vt))+' mV'),
          note:gm===0?'当前栅压未超过阈值，平方律模型中的跨导为零。实际器件在这一带的微小电流可以在「亚阈值摆幅」中观察。':
            '栅压上升 10 mV 时，切线预测电流增加 <b>'+fmt(10*gm,3)+' μA</b>，平方律计算得到 '+fmt(1000*(id(vg+0.01)-i),3)+' μA。过驱动越小，固定幅度的小信号近似相对误差越大。'
        }
      }
    },
    swing:{
      group:devices,title:'亚阈值摆幅',
      question:'同样降低 120 mV 栅压，漏电流会减小几个数量级？',
      cfg:[
        ['drop','栅压降低量',0,240,1,120,unit('mV')],
        ['temp','绝对温度',250,400,5,325,unit('K')],
        ['n','亚阈值因子 n',1,2,0.05,1.4,v=>fmt(v)]
      ],
      chartTitle:'弱反型区的电流衰减',legends:['当前条件','300 K，n = 1'],
      x:'相对参考栅压的变化 (mV)',y:'漏电流 (A) · 对数刻度',
      formula:'S = ln(10) · n kT / q',
      model:'弱反型、漏压远大于热电压。为单独比较斜率，将各曲线在参考栅压下的漏电流统一为 100 nA。忽略阈值和参考电流随温度的漂移。',
      preset:'室温理想极限，栅压降低 60 mV',
      apply:s=>{s.drop=60;s.temp=300;s.n=1},
      render:({drop,temp,n})=>{
        const ideal=1000*Math.LN10*thermal, ss=ideal*n*temp/300
        const trace=s=>u=>1-240*(1-u)/(6*s)
        const decades=drop/ss, i=1e-7*10**(-decades)
        return {
          plot:plot({xt:['−240','−180','−120','−60','0'],yt:['100n','1n','10p','100f'],
            curves:[trace(ss),trace(ideal)],dots:[[1-drop/240,1-decades/6,'teal']],
            label:'弱反型区工作点电流为 '+current(i)+'，摆幅 '+fmt(ss)+' mV/dec'}),
          readings:stat('摆幅 S',fmt(ss,1)+' mV/dec')+stat('漏电流',current(i))+stat('下降数量级',fmt(decades)+' 级'),
          note:'栅压每降低 <b>'+fmt(ss,1)+' mV</b>，电流就降至原来的十分之一。固定 n 和栅压降低量，提高温度，观察达到相同抑制程度还需要多少额外的栅压变化。'
        }
      }
    },
    im3:{
      group:rf,title:'双音三阶互调',
      question:'每个输入音调降低 1 dB，互调干扰会下降多少？',
      cfg:[
        ['pin','每音输入功率',-40,-10,1,-20,dbm],
        ['ip3','输入三阶截点 IIP3',0,20,1,5,dbm],
        ['gain','小信号功率增益',0,20,1,15,db]
      ],
      chartTitle:'双音测试中的输出功率',legends:['单个基波','单个 IM3 产物'],
      x:'每音输入功率 (dBm)',y:'每音输出功率 (dBm)',
      formula:'P<sub>IM3</sub> = 3Pᵢₙ + G − 2IIP3',
      model:'输入 900 和 901 MHz 两个等功率正弦波，三阶互调分别落在 899 和 902 MHz。采用小信号三阶外推，功率用 dBm，增益用 dB。忽略压缩与噪声底。',
      preset:'将默认每音输入降低 10 dB',
      apply:s=>{s.pin=-30;s.ip3=5;s.gain=15},
      render:({pin,ip3,gain})=>{
        const y=p=>(p+160)/180
        const base=p=>p+gain, spur=p=>3*p+gain-2*ip3
        return {
          plot:plot({xt:['−40','−30','−20','−10'],yt:['20','−25','−70','−115','−160'],
            curves:[u=>y(base(30*u-40)),u=>y(spur(30*u-40))],
            dots:[base,spur].map(fn=>[(pin+40)/30,y(fn(pin)),'teal']),
            label:'基波与互调功率差 '+db(2*(ip3-pin))}),
          readings:stat('单音输出',dbm(base(pin)))+stat('互调输出',dbm(spur(pin)))+stat('相对基波',2*(pin-ip3)+' dBc'),
          note:'每音输入降低 1 dB，基波下降 1 dB，三阶互调下降 <b>3 dB</b>，两者间距增加 2 dB。试着只改增益，看看当前的 <b>'+db(2*(ip3-pin))+'</b> 间距会不会变。'
        }
      }
    },
    image:{
      group:rf,title:'混频与镜像频率',
      question:'两个不同频率的电台，为什么会落到同一个中频？',
      cfg:[
        ['carrier','目标射频',900,1100,5,1000,MHz],
        ['inter','中频',10,80,5,40,MHz],
        ['high','本振注入方式',0,1,1,0,v=>v?'高侧':'低侧']
      ],
      chartTitle:'本振两侧的差频映射',legends:['混频后的差频','目标中频'],
      x:'输入射频 (MHz)',y:'差频 (MHz)',
      formula:'f<sub>IF</sub> = |f<sub>RF</sub> − f<sub>LO</sub>|',
      model:'理想实数混频器只观察差频，忽略和频与高次混频。高侧注入时本振高于目标射频。绿点是目标信号，橙点是同样能通过中频滤波器的镜像信号。',
      preset:'切换本振到另一侧',
      apply:s=>{s.high=1-s.high},
      render:({carrier,inter,high})=>{
        const sign=high?1:-1, lo=carrier+sign*inter, mirror=lo+sign*inter
        return {
          plot:plot({xt:[-100,-50,0,50,100].map(d=>lo+d),yt:['100','75','50','25','0'],
            curves:[u=>Math.abs(2*u-1),()=>inter/100],
            dots:[[(carrier-lo+100)/200,inter/100,'teal'],[(mirror-lo+100)/200,inter/100,'orange']],
            label:'目标 '+MHz(carrier)+' 和镜像 '+MHz(mirror)+' 都变换到 '+MHz(inter)}),
          readings:stat('本振频率',MHz(lo))+stat('镜像频率',MHz(mirror))+stat('目标与镜像间距',MHz(2*inter)),
          note:'横轴随本振移动。目标和镜像到本振的距离都是 <b>'+MHz(inter)+'</b>。中频滤波器无法区分它们，因此可在混频前用射频滤波器衰减位于目标'+(high?'上方':'下方')+'的镜像。'
        }
      }
    },
    friis:{
      group:rf,title:'级联噪声系数',
      question:'前级增益提高后，后级噪声还会有多大影响？',
      cfg:[
        ['gain','第一级功率增益',0,30,0.5,10,db],
        ['first','第一级噪声系数',1,4,0.1,2,db],
        ['second','第二级噪声系数',6,18,0.5,12,db]
      ],
      chartTitle:'两级接收机的噪声系数',legends:['两级级联','仅第一级'],
      x:'第一级功率增益 (dB)',y:'噪声系数 NF (dB)',
      formula:'F = F₁ + (F₂ − 1) / G₁',
      model:'两级线性放大器匹配连接，噪声互不相关。公式中的噪声因子 F 和可用功率增益 G 取线性比值。输入和读数以 dB 表示，NF = 10 log₁₀ F。',
      preset:'把第一级增益提高到 25 dB',
      apply:s=>{s.gain=25},
      render:({gain,first,second})=>{
        const f1=10**(first/10), excess=10**(second/10)-1
        const total=g=>10*Math.log10(f1+excess/10**(g/10))
        const nf=total(gain), extra=nf-first
        const min=10*Math.log10(excess/(f1*(10**0.05-1)))
        return {
          plot:plot({xt:['0','5','10','15','20','25','30'],yt:['20','15','10','5','0'],
            curves:[u=>total(30*u)/20,()=>first/20],dots:[[gain/30,nf/20,'teal']],
            label:'当前级联噪声系数 '+db(nf)+'，比第一级增加 '+db(extra)}),
          readings:stat('总噪声系数',db(nf))+stat('后级增加量',db(extra))+stat('前级线性增益',fmt(10**(gain/10))+' 倍'),
          note:'若希望第二级带来的额外噪声系数不超过 0.5 dB，第一级增益至少需要 <b>'+db(Math.ceil(min*2)/2)+'</b>（按滑块步进取整）。前级增益过大也会减小后级的过载余量。'
        }
      }
    },
    quarter:{
      group:rf,title:'四分之一波长变换器',
      question:'插入一段传输线，怎样让 200 Ω 负载与 50 Ω 馈线匹配？',
      cfg:[
        ['load','负载电阻',25,200,5,200,ohm],
        ['zt','变换段特性阻抗',25,125,1,75,ohm],
        ['f','信号频率',0.1,4,0.01,2,unit('GHz')]
      ],
      chartTitle:'反射功率与信号频率',legends:['插入变换段','直接连接'],
      x:'信号频率 (GHz)',y:'反射功率占比 (%)',
      formula:'Zᵢₙ(f₀) = Zₜ² / Rₗ　Zₜ = √(Z₀Rₗ)',
      model:'50 Ω 馈线与纯电阻负载之间接一段无损、无色散的传输线，在 2 GHz 时长度为四分之一波长。上式第二项是中心频率的匹配条件。绿点为当前频率。',
      preset:'用 100 Ω 线段匹配 200 Ω 负载',
      apply:s=>{s.load=200;s.zt=100;s.f=2},
      render:({load,zt,f})=>{
        const z=50, direct=((load-z)/(load+z))**2
        // Evaluate |Γ|² in sin/cos form so the quarter-wave limit stays finite.
        const reflected=u=>{
          const c=zt*Math.cos(Math.PI*u), s=Math.sin(Math.PI*u)
          const num=((load-z)*c)**2+((zt*zt-z*load)*s)**2
          const den=((load+z)*c)**2+((zt*zt+z*load)*s)**2
          return num/den
        }
        const now=reflected(f/4), match=Math.sqrt(z*load)
        return {
          plot:plot({xt:['0','1','2','3','4'],yt:['100','75','50','25','0'],
            curves:[reflected,()=>direct],dots:[[f/4,now,'teal']],
            label:'反射功率占比 '+fmt(100*now)+'%，直连时为 '+fmt(100*direct)+'%'}),
          readings:stat('当前反射功率比',fmt(100*now)+'%')+stat('2 GHz 输入阻抗',ohm(zt*zt/load))+stat('匹配所需 Zₜ',ohm(match)),
          note:'在 2 GHz，匹配所需的特性阻抗为 <b>'+ohm(match)+'</b>。'+(Number.isInteger(match)?'':'滑块按 1 Ω 步进，可取近似值。')+'将频率调至 4 GHz，线长变为半个波长，输入阻抗重新等于 <b>'+ohm(load)+'</b>，反射与直连相同。'
        }
      }
    }
  }
}
