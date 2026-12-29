'use strict'
window.makeFilters=({hz,fmt,stat,plot})=>{
 const pi=Math.PI,amp=n=>fmt(n)+' dB',us=n=>fmt(n)+' µs'
 const ticks=(end,n=4,start=0)=>Array.from({length:n+1},(_,i)=>fmt(start+i*(end-start)/n))
 const down=(top,low=0)=>ticks(low,4,top)
 const filter='滤波器设计',faxis='频率 (Hz) · 对数刻度',gain='增益 (dB)',xnorm='归一化频率 f / fₚ'
 const f0=['f','固有频率 f₀',1,20,1,5,v=>hz(v*1000)]
 const q=['q','品质因数 Q',0.3,4,0.01,0.71,v=>fmt(v)]
 const ripple=['rp','通带衰减上限',0.1,3,0.1,1,amp]
 const rc=[['r','电阻 R',1,50,1,10,v=>v+' kΩ'],['c','电容 C',1,50,1,10,v=>v+' nF']]
 const eps=rp=>Math.expm1(rp*Math.LN10/10)
 const butter=(n,rp,z)=>10*Math.log10(1+eps(rp)*z**(2*n))
 const cheby=(n,rp,z)=>10*Math.log10(1+eps(rp)*(z<=1?Math.cos(n*Math.acos(z)):Math.cosh(n*Math.acosh(z)))**2)
 const compare=(b,c,rp,span,depth,dots=[])=>plot({xt:ticks(span),yt:down(0,-depth),curves:[u=>1-butter(b,rp,u*span)/depth,u=>1-cheby(c,rp,u*span)/depth],dots,label:'巴特沃斯与切比雪夫 I 型低通响应比较'})
 const families=['巴特沃斯','切比雪夫 I 型']
 function response(a,q){
    const db=(z,Q)=>-10*Math.log10((1-z*z)**2+(z/Q)**2)
    const m=1-1/(2*q*q),k=Math.sqrt(m+Math.hypot(m,1))
    return {fc:a*k,peak:m>0?db(Math.sqrt(m),q):0,
      graph:plot({xt:[10,100,'1k','10k','100k','1M'],yt:down(20,-60),curves:[q,Math.SQRT1_2].map(Q=>u=>(db(10**(1+u*5)/a,Q)+60)/80),dots:[[(Math.log10(a*k)-1)/5,(60-10*Math.log10(2))/80,'teal']],label:'当前二阶低通与同一固有频率的巴特沃斯低通对比，绿点为半功率点'})}
 }
 return {
  order:{
   title:'滤波器的最低阶数',group:filter,question:'通带与阻带越靠近，需要多高的阶数？',
   cfg:[ripple,['ratio','阻带边缘 fₛ / fₚ',1.2,4,0.05,2,v=>fmt(v)+' 倍'],['loss','阻带衰减下限',20,80,2,40,amp]],
   chartTitle:'满足指标的两种低通',legends:families,x:xnorm,y:gain,
   formula:'|H(jω)|² = 1 / (1 + ε² F<sub>N</sub>²)',
   model:'两种原型在通带边缘的衰减相同。蓝线用幂函数，橙线用切比雪夫多项式。绿点是阻带要求，实际响应应在绿点下方或与之重合。',
   preset:'把过渡带缩到通带的 20%',apply:s=>{s.ratio=1.2},
   render:({rp,ratio,loss})=>{
    const a=Math.sqrt(eps(loss)/eps(rp))
    const b=Math.ceil(Math.log(a)/Math.log(ratio)-1e-12),c=Math.ceil(Math.acosh(a)/Math.acosh(ratio)-1e-12)
    const span=Math.ceil((ratio+0.15)*2)/2,depth=loss+20
    return {plot:compare(b,c,rp,span,depth,[[ratio/span,1-loss/depth,'teal']]),
     readings:stat('巴特沃斯',b+' 阶')+stat('切比雪夫 I 型',c+' 阶')+stat('相差',(b-c)+' 阶'),
     note:`在 ${fmt(ratio)} 倍通带边缘频率处，两种设计分别衰减 <b>${amp(butter(b,rp,ratio))}</b> 与 <b>${amp(cheby(c,rp,ratio))}</b>。允许通带出现等波纹，通常可以降低所需阶数。试着放宽阻带边缘，观察阶数变化。`}
   }
  },
  ripple:{
   title:'通带纹波与滚降',group:filter,question:'同样阶数下，纹波换来了多少阻带衰减？',
   cfg:[['n','滤波器阶数 N',1,8,1,3,v=>v+' 阶'],ripple,['zoom','观察范围',0,1,1,0,v=>v?'通带细节':'完整响应']],
   chartTitle:'同阶低通幅频对比',legends:families,x:xnorm,y:gain,
   formula:'ε² = 10<sup>Aₚ / 10</sup> − 1',
   model:'两条曲线按通带内的最大增益归一化，fₚ 是约定的通带边缘。偶数阶切比雪夫 I 型在直流处也有衰减。',
   preset:'放大四阶滤波器的通带',apply:s=>Object.assign(s,{zoom:1,n:4,rp:1}),
   render:({n,rp,zoom})=>{
    const b=butter(n,rp,2),c=cheby(n,rp,2)
    return {plot:compare(n,n,rp,zoom?1:3,zoom?rp*1.2:100),
     readings:stat('蓝线 @ 2fₚ',amp(-b))+stat('橙线 @ 2fₚ',amp(-c))+stat('衰减差',amp(c-b)),
     note:`${zoom?'现在只看通带。把阶数在 3 和 4 之间切换，留意直流处的增益。':'把观察范围滑到「通带细节」，看橙线在哪些频率回到 0 dB。'}${n===1?'一阶时两种响应完全重合。':`在 2fₚ 处，切比雪夫 I 型多衰减了 <b>${amp(c-b)}</b>。`}`}
   }
  },
  biquad:{
   title:'二阶低通与峰化',group:filter,question:'为什么固有频率不一定是 −3 dB 截止点？',cfg:[f0,q],
   chartTitle:'品质因数与频率响应',legends:['当前 Q','巴特沃斯'],x:faxis,y:gain,
   formula:'H(s) = ω₀² / (s² + ω₀s/Q + ω₀²)',
   model:'直流增益设为 1，橙线固定 Q = 1/√2。绿点标出当前曲线相对直流增益下降 3.01 dB 的位置。',
   preset:'观察高 Q 造成的峰化',apply:s=>{s.q=3},
   render:({q,f})=>{
    const {graph,fc,peak}=response(f*1000,q)
    return {plot:graph,readings:stat('−3 dB 频率',hz(fc))+stat('f₀ 处增益',amp(20*Math.log10(q)))+stat('最大增益',amp(peak)),
     note:`${q<=Math.SQRT1_2?'此时增益随频率单调下降。':`峰值出现在 <b>${hz(f*1000*Math.sqrt(1-0.5/q**2))}</b>，低于固有频率。`}在 f₀ 处，幅度比恰好为 Q。把 Q 调至约 0.71，两条曲线就会接近重合。`}
   }
  },
  sallen:{
   title:'Sallen–Key 元件选型',group:filter,question:'电阻相同，怎样选择两只电容做出平坦通带？',
   cfg:[['r','两只相等的电阻',1,50,1,10,v=>v+' kΩ'],['cf','反馈电容 C₁',1,40,1,10,v=>v+' nF'],['cg','接地电容 C₂',1,20,1,10,v=>v+' nF']],
   chartTitle:'单位增益 Sallen–Key 低通',legends:['元件设计','同 f₀ 巴特沃斯'],x:faxis,y:gain,
   formula:'Q = ½ √(C₁ / C₂)',
   model:'两只 R 串联到理想跟随器同相端。C₁ 从电阻中点接至输出，C₂ 从同相端接地。f₀ = 1 / (2πR√(C₁C₂))。绿点为半功率点。',
   preset:'令 C₁ 等于两倍 C₂',apply:s=>{s.cf=2*s.cg},
   render:({r,cf,cg})=>{
    const q=0.5*Math.sqrt(cf/cg),a=1e6/(2*pi*r*Math.sqrt(cf*cg))
    const {graph,fc}=response(a,q)
    return {plot:graph,readings:stat('固有频率',hz(a))+stat('品质因数',fmt(q,3))+stat('−3 dB 频率',hz(fc)),
     note:`${cf===2*cg?'<b>已得到二阶巴特沃斯响应。</b> 两条曲线完全重合。':'先调节电容比，让 Q 接近 0.707。'}再同时改变两个相等的电阻，观察频率位置移动，而曲线形状保持不变。`}
   }
  },
  damping:{
   title:'二阶阶跃与振铃',group:filter,question:'怎样从阶跃响应看出过阻尼和欠阻尼？',cfg:[q,f0],
   chartTitle:'单位阶跃响应',legends:['输出','稳态值'],x:'时间 (µs)',y:'输出电压 (V)',
   formula:'ζ = 1 / (2Q)　·　ω₀ = 2πf₀',
   model:'二阶全极点低通，初始静止，输入在零时刻从 0 V 跳至 1 V。横轴固定 1 ms，方便比较不同固有频率。',
   preset:'调至临界阻尼',apply:s=>{s.q=0.5},
   render:({q,f})=>{
    const z=1/(2*q),b=Math.sqrt(Math.abs(1-z*z)),over=z<1?100*Math.exp(-pi*z/b):0
    function y(u){
      const t=2*pi*f*u
      if(z===1)return 1-(1+t)*Math.exp(-t)
      if(z<1)return 1-Math.exp(-z*t)*(Math.cos(b*t)+z/b*Math.sin(b*t))
      return 1-((z+b)*Math.exp((-z+b)*t)-(z-b)*Math.exp((-z-b)*t))/(2*b)
    }
    return {plot:plot({xt:ticks(1000),yt:down(2),curves:[u=>y(u)/2,()=>0.5],label:'单位阶跃下的二阶系统时域输出与 1 V 稳态值'}),
     readings:stat('阻尼比 ζ',fmt(z,3))+stat('超调量',fmt(over)+'%')+stat('首峰时间',z<1?us(500/(f*b)):'无峰值'),
     note:`当前为<b>${z>1?'过阻尼':z===1?'临界阻尼':'欠阻尼'}</b>。固定 Q，把固有频率翻倍，响应时间缩短一半，超调百分比保持不变。${z<1&&500/(f*b)>1000?'首峰在当前时间窗之外。':''}`}
   }
  },
  highpass:{
   title:'RC 高通与相位',group:filter,question:'把输出从电容改到电阻，高低频会怎样变化？',cfg:[...rc,['f','观察频率',1,6,0.01,3,v=>hz(10**v)]],
   chartTitle:'同一串联 RC 的两种输出',legends:['高通 · 电阻','低通 · 电容'],x:faxis,y:gain,
   formula:'H<sub>HP</sub>(s) = sRC / (1 + sRC)',
   model:'输入为理想电压源，测量两个元件各自的端电压，假设没有负载。幅度平方之和为 1，相量之和等于输入。',
   preset:'让两路输出幅度相同',apply:s=>{s.f=Math.log10(1e6/(2*pi*s.r*s.c))},
   render:({r,c,f})=>{
    const a=1e6/(2*pi*r*c),v=10**f,db=x=>-10*Math.log10(1+x*x)
    const lo=u=>10**(1+5*u)/a
    return {plot:plot({xt:[10,100,'1k','10k','100k','1M'],yt:down(0,-80),curves:[u=>1+db(1/lo(u))/80,u=>1+db(lo(u))/80],dots:[[(f-1)/5,1+db(a/v)/80,'teal']],label:'绿点标出所选频率的高通增益'}),
     readings:stat('截止频率',hz(a))+stat('高通增益',amp(db(a/v)))+stat('高通相位',fmt(Math.atan(a/v)*180/pi)+'°'),
     note:`在 ${hz(v)} 处，低通增益为 <b>${amp(db(v/a))}</b>。两端电压相差 90°。把观察频率调到交点，高通超前 45°，低通滞后 45°。`}
   }
  },
  charging:{
   title:'RC 充放电',group:'模拟与器件',question:'只给一个时间常数，电容能充到多少？',cfg:[...rc,['t','观察时间',0,5,0.01,1,v=>fmt(v)+' τ']],
   chartTitle:'充电与放电的指数曲线',legends:['从 0 V 充电','从 1 V 放电'],x:'时间 (µs)',y:'电容电压 (V)',
   formula:'τ = RC　·　V(t) = 1 − e<sup>−t/τ</sup>',
   model:'蓝线使用 1 V 理想阶跃，橙线对应初始 1 V 的电容经同一电阻放电。图中始终显示五个时间常数。',
   preset:'充到终值的 99%',apply:s=>{s.t=Math.log(100)},
   render:({r,c,t})=>{
    const tau=r*c,a=Math.exp(-t)
    return {plot:plot({xt:ticks(5*tau,5),yt:down(1),curves:[u=>1-Math.exp(-5*u),u=>Math.exp(-5*u)],dots:[[t/5,1-a,'teal']],label:'充放电曲线，绿点是当前充电电压'}),
     readings:stat('时间常数',us(tau))+stat('经过时间',us(t*tau))+stat('充电电压',fmt(1-a,4)+' V'),
     note:`电容已充至终值的 <b>${fmt(100*(1-a))}%</b>。让 R 加倍，归一化曲线不变，横轴每一格的实际时间会翻倍。`}
   }
  }
 }
}
