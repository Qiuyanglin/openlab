'use strict'
// Independent sampling demonstrations. The range controls display engineering units.
window.makeSampling = ({hz,fmt,stat,plot}) => {
  const group = '采样与转换'
  const unit = u => v => fmt(v)+' '+u
  const bits = unit('bit'), ns = unit('ns'), pf = unit('pF')
  const cap = ff => ff<1000 ? fmt(ff,1)+' fF' : fmt(ff/1000,3)+' pF'
  const db = v => 20*Math.log10(v)
  const kB = 1.380649e-23

  // Compute one-sided DFT amplitudes directly. Normalize by window sum so a
  // coherent tone measures 0 dBFS with either window. DC and Nyquist are unpaired.
  function spectrum(n,cycles,hann) {
    const step = 2*Math.PI/n
    const samples = Array.from({length:n},(_,i)=>
      Math.sin(step*cycles*i)*(hann ? (1-Math.cos(step*i))/2 : 1))
    const weight = hann?n/2:n
    return Array.from({length:n/2+1},(_,k)=>{
      let a=0,b=0
      for(let j=0;j<n;j++){
        a += samples[j]*Math.cos(step*k*j)
        b -= samples[j]*Math.sin(step*k*j)
      }
      const amplitude = Math.hypot(a,b)*(k===0||k===n/2?1:2)/weight
      return db(Math.max(1e-5,amplitude))
    })
  }
  // Between bin centers we draw a straight line as a visual guide only.
  function joinBins(values) {
    return u=>{
      const x=u*(values.length-1), i=Math.min(Math.floor(x),values.length-2)
      return (100+values[i]+(x-i)*(values[i+1]-values[i]))/120
    }
  }
  return {
    track:{
      title:'采样保持与建立时间',group,
      question:'跟踪多久才能把残余误差压到半个 LSB 以内？',
      cfg:[
        ['time','跟踪时间',0.1,24,0.1,10,ns],
        ['r','总导通电阻',600,1100,10,800,unit('Ω')],
        ['n','目标分辨率',6,14,1,12,bits]
      ],
      chartTitle:'跟踪与保持阶段的残差',legends:['剩余误差','半个 LSB'],
      x:'时间 (ns)',y:'相对满量程的误差 (dB)',
      formula:'t<sub>min</sub> = (N + 1) ln(2) · RC',
      model:'满量程阶跃经总电阻向 2 pF 电容充电。跟踪时剩余误差为满量程的 exp(−t/RC)，绿点处断开开关。保持期间忽略漏电、热噪声和开关注入。',
      preset:'刚好满足半个 LSB 的要求',
      apply:s=>{s.time=Math.ceil((s.n+1)*Math.LN2*s.r*0.002*10)/10},
      render:({time,r,n})=>{
        const tau = r*0.002, needed = (n+1)*Math.LN2*tau
        const lsb = 2**n*Math.exp(-time/tau)
        const residual = u=>1-db(Math.E)*Math.min(u*24,time)/tau/180
        const target = 1-(n+1)*db(2)/180
        return {
          plot:plot({xt:['0','6','12','18','24'],yt:['0','−45','−90','−135','−180'],
            curves:[residual,()=>target],dots:[[time/24,residual(time/24),'teal']],
            label:'开关断开后误差保持不变，目标跟踪时间至少为 '+ns(needed)}),
          readings:stat('时间常数 RC',ns(tau))+stat('最短跟踪时间',fmt(needed,3)+' ns')+
            stat('保持误差',(lsb<0.001?'&lt;0.001':fmt(lsb,3))+' LSB'),
          note:(time>=needed?'<b>已达到目标。</b>开关断开时，误差已进入半个 LSB 以内。':
            '<b>跟踪时间不足。</b>保持阶段再长也无法补回误差，至少再跟踪 '+ns(Math.ceil((needed-time)*100)/100)+'。')+
            '分辨率每增加 1 位，允许误差减半，需多跟踪 '+fmt(tau*Math.LN2,3)+' ns。'
        }
      }
    },
    sc:{
      title:'开关电容与等效 RC',group,
      question:'何时能用一只电阻近似每周期搬运的电荷？',
      cfg:[
        ['cs','采样电容 Cs',0.5,10,0.5,2,pf],
        ['fs','开关频率',2,10,0.5,5,unit('MHz')]
      ],
      chartTitle:'1 V 阶跃的充电过程',legends:['开关电容','连续 RC 近似'],
      x:'时间 (μs)',y:'保持电容电压 (V)',
      formula:'R<sub>eq</sub> ≈ 1 / (C<sub>s</sub> f<sub>s</sub>)',
      model:'每周期先把 Cs 充至 1 V，周期末再与初始为 0 V 的 10 pF 保持电容共享电荷。两相均充分建立。连续模型用等效电阻驱动同一保持电容，忽略寄生。',
      preset:'令两只电容相等',
      apply:s=>{s.cs=10},
      render:({cs,fs})=>{
        const ratio=cs/10, share=ratio/(1+ratio)
        const sc = u=>1-(1+ratio)**(-Math.floor(u*2*fs+1e-10))
        const rc = u=>1-Math.exp(-ratio*fs*2*u)
        return {
          plot:plot({xt:['0','0.5','1','1.5','2'],yt:['1','0.75','0.5','0.25','0'],
            curves:[sc,rc],dots:[],label:'每次共享电荷后补足剩余电压差的 '+fmt(100*share)+'%'}),
          readings:stat('等效电阻',fmt(1000/(cs*fs))+' kΩ')+stat('每次补足比例',fmt(share*100)+'%')+stat('首周期输出',fmt(share,3)+' V'),
          note:'第一周期结束时，离散电路为 <b>'+fmt(share,3)+' V</b>，连续近似为 '+fmt(1-Math.exp(-ratio),3)+' V。'+
            '把采样电容调小，同时提高开关频率以保持等效电阻不变，观察台阶如何逐渐贴近连续曲线。'
        }
      }
    },
    fft:{
      title:'相干采样与频谱泄漏',group,
      question:'只有一个正弦信号，频谱上为何出现一片峰？',
      cfg:[
        ['fin','输入频率',4,28,0.05,10.35,unit('kHz')],
        ['p','记录长度 N',5,7,1,6,p=>2**p+' 点']
      ],
      chartTitle:'单边幅度谱',legends:['矩形窗','周期 Hann 窗'],
      x:'频率 (kHz)',y:'频点幅度 (dBFS)',
      formula:'周期数 M = N f<sub>in</sub> / f<sub>s</sub>',
      model:'用 64 kS/s 采样满量程正弦。按窗函数的相干增益校正幅度，频点间连线只辅助读图，显示下限为 −100 dBFS。远端指距最近主频点至少两个频格。',
      preset:'将信号对齐到最近频点',
      apply:s=>{const step=64/(2**s.p);s.fin=Math.round(s.fin/step)*step},
      render:({fin,p})=>{
        const n=2**p, spacing=64/n, cycles=fin/spacing, center=Math.round(cycles)
        const rect=spectrum(n,cycles,false), hann=spectrum(n,cycles,true)
        const far=a=>Math.max(...a.filter((_,k)=>Math.abs(k-center)>=2))
        const level=a=>far(a)<-99.999?'≤ −100 dBFS':fmt(far(a),1)+' dBFS'
        const coherent = Math.abs(cycles-center)<1e-9
        return {
          plot:plot({xt:['0','8','16','24','32'],yt:['20','0','−20','−40','−60','−80','−100'],
            curves:[joinBins(rect),joinBins(hann)],dots:[],
            label:'矩形窗和周期 Hann 窗的单边谱，记录包含 '+fmt(cycles,3)+' 个周期'}),
          readings:stat('频点间隔',hz(1000*spacing))+stat('记录周期数',fmt(cycles,3))+stat('矩形窗远端峰',level(rect)),
          note:coherent?'<b>相干采样。</b>记录正好容纳整数个周期。矩形窗的能量集中在一个正频率格，Hann 窗则会把主瓣扩展到相邻格。':
            '记录中有 <b>'+fmt(cycles,3)+' 个周期</b>，重复这段记录时相位无法衔接。Hann 窗的远端峰为 '+level(hann)+'，代价是主瓣变宽。试试把频率对齐到 '+hz(center*spacing*1000)+'。'
        }
      }
    },
    enob:{
      title:'噪声与有效位数',group,
      question:'标称 16 位的 ADC，为什么只剩下十几位有效？',
      cfg:[
        ['n','标称分辨率',6,18,1,14,bits],
        ['noise','额外噪声 RMS',0,500,5,100,unit('μV')],
        ['thd','总谐波失真 THD',-120,-40,1,-85,unit('dB')]
      ],
      chartTitle:'有效位数随标称位数的变化',legends:['含噪声和失真','理想量化'],
      x:'标称分辨率 (bit)',y:'有效位数 ENOB (bit)',
      formula:'ENOB ≈ (SNDR − 1.76) / 6.02',
      model:'2 V 峰峰值满量程正弦，量化误差 RMS 为 Δ/√12。量化噪声、带内额外噪声与谐波失真按功率相加。绿点标出当前标称位数，曲线给出连续趋势。',
      preset:'观察 16 位 ADC 的噪声瓶颈',
      apply:s=>{s.n=16;s.noise=500;s.thd=-100},
      render:({n,noise,thd})=>{
        const rms=Math.SQRT1_2, sigma=noise*1e-6, hd=rms*10**(thd/20)
        const quant=b=>2/(2**b*Math.sqrt(12))
        const sndr=b=>db(rms/Math.hypot(quant(b),sigma,hd))
        const enob=b=>(sndr(b)-db(Math.sqrt(1.5)))/db(2)
        const main = quant(n)>=Math.max(sigma,hd)?'量化噪声':sigma>=hd?'额外噪声':'谐波失真'
        const extra = enob(n+1)-enob(n)
        return {
          plot:plot({xt:['6','9','12','15','18'],yt:['18','15','12','9','6','3'],
            curves:[u=>(enob(6+12*u)-3)/15,u=>(3+12*u)/15],dots:[[(n-6)/12,(enob(n)-3)/15,'teal']],
            label:'量化噪声与外部误差共同决定有效位数，本设置为 '+bits(enob(n))}),
          readings:stat('信噪失真比',fmt(sndr(n))+' dB')+stat('有效位数',bits(enob(n)))+stat('损失位数',bits(n-enob(n))),
          note:'当前最大的误差来源是<b>'+main+'</b>。量化噪声约 '+fmt(quant(n)*1e6,1)+' μV RMS，谐波合计 '+fmt(hd*1e6,1)+' μV RMS。'+
            '标称位数增加 1 位时，有效位数'+(extra<0.001?'增加不到 0.001 位。':'约增加 '+fmt(extra,3)+' 位。')
        }
      }
    },
    ktc:{
      title:'采样电容与热噪声',group,
      question:'要让采样噪声减半，电容需要增加到几倍？',
      cfg:[
        ['logc','采样电容',1,5,0.01,3,v=>cap(10**v)],
        ['temp','绝对温度',250,350,1,300,unit('K')],
        ['n','目标分辨率',10,16,1,12,bits]
      ],
      chartTitle:'热噪声与电容大小',legends:['热噪声 RMS','半个 LSB'],
      x:'电容 (F) · 对数刻度',y:'噪声电压 (μV RMS) · 对数刻度',
      formula:'σ<sub>V</sub> = √(k<sub>B</sub>T / C)',
      model:'单端采样电容经电阻充分建立，满量程跨度为 1 V。只计开关热噪声。绿点为当前电容。半个 LSB 用作均方根预算，即使满足也可能有个别样本超出。',
      preset:'把噪声调到半个 LSB 以内',
      apply:s=>{s.logc=Math.ceil(Math.log10(kB*s.temp*1e15*4**(s.n+1))*100)/100},
      render:({logc,temp,n})=>{
        const lsb=1e6/2**n
        const noise=exponent=>1e6*Math.sqrt(kB*temp*1e15/10**exponent)
        const sigma=noise(logc), required=kB*temp*1e15*4**(n+1)
        const line=u=>Math.log10(noise(1+4*u))/3
        return {
          plot:plot({xt:['10f','100f','1p','10p','100p'],yt:['1000','100','10','1'],
            curves:[line,()=>Math.log10(lsb/2)/3],dots:[[(logc-1)/4,Math.log10(sigma)/3,'teal']],
            label:'温度为 '+temp+' K 时噪声随电容平方根的倒数降低，当前 '+fmt(sigma)+' μV RMS'}),
          readings:stat('热噪声 RMS',fmt(sigma)+' μV')+stat('占量化步长',fmt(sigma/lsb,3)+' LSB')+stat('所需最小电容',cap(required)),
          note:'半个 LSB 是 '+fmt(lsb/2)+' μV，当前 RMS 噪声<b>'+(sigma<=lsb/2?'满足':'超出')+'预算</b>。固定温度后，电容增至四倍才能把噪声电压减半。代价是相同导通电阻下，建立时间也增至四倍。'
        }
      }
    }
  }
}
