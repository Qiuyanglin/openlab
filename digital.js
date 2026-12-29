'use strict'
// The three digital lanes are offset vertically. Each transition occurs at the
// indicated sample, including when a propagation delay moves it to the next period.
window.makeDigital=({hz,fmt,stat,plot})=>{
  const logicGroup='数字逻辑',eda='时序与互连'
  const unit=u=>v=>fmt(v)+' '+u
  const ns=unit('ns'), ps=unit('ps'), pct=v=>fmt(v*100)+'%'
  const time=['0','4','8','12','16']
  const mod=(a,n)=>((a%n)+n)%n
  const lane=(i,b)=>(5-2*i+Number(b))/7
  function timingPlot(xt,names,functions,label,dots=[]){
    const yt=['',...names.flatMap(v=>[v+' 1',v+' 0']),'']
    return plot({xt,yt,curves:functions.map((fn,i)=>u=>lane(i,fn(u))),dots,label})
  }
  const logicY='逻辑电平 · 各行独立'
  const gates=['与门 AND','或门 OR','异或 XOR','与非 NAND']
  const operations=[(a,b)=>a&&b,(a,b)=>a||b,(a,b)=>a!==b,(a,b)=>!(a&&b)]
  const rises=[1,5,9,13]
  const clock=t=>mod(t-1,4)<2
  const binary=n=>n.toString(2).padStart(4,'0')
  const bestStages=(f,p)=>{
    let best=1
    for(let n=2;n<=9;n++)if(n*(p+f**(1/n))<best*(p+f**(1/best)))best=n
    return best
  }
  return {
    logic:{
      title:'两输入逻辑门',group:logicGroup,question:'同一对方波，怎样让异或门只输出窄脉冲？',
      cfg:[
        ['gate','逻辑运算',0,3,1,2,v=>gates[v]],
        ['shift','B 相对 A 的延时',0,4,0.25,1,ns],
        ['delay','门传播延时',0,2,0.25,0.5,ns]
      ],
      chartTitle:'输入与门输出',legends:['输入 A','输入 B','输出 Y'],x:'时间 (ns)',y:logicY,
      formula:'Y(t) = F[A(t − d), B(t − d)]',
      model:'两路输入的周期均为 8 ns，高电平持续 4 ns。B 是 A 的延时副本。门延时 d 为纯传输延时，上升沿和下降沿延时相同，忽略短脉冲抑制。',
      preset:'用异或门产生 0.5 ns 脉冲',
      apply:s=>{s.gate=2;s.shift=0.5;s.delay=0.25},
      render:({gate,shift,delay})=>{
        const a=t=>mod(t-1,8)<4,b=t=>a(t-shift)
        const y=t=>operations[gate](a(t-delay),b(t-delay))
        const overlap=4-shift, high=[overlap,4+shift,2*shift,4+shift][gate]
        return {
          plot:timingPlot(time,['A','B','Y'],[u=>a(16*u),u=>b(16*u),u=>y(16*u)],gates[gate]+'的输出高电平占比为 '+pct(high/8)),
          readings:stat('每周期重叠',ns(overlap))+stat('输出高电平',ns(high)+'/周期')+stat('输出占空比',pct(high/8)),
          note:'每个输入周期内，A 和 B 同时为高的时间为 <b>'+ns(overlap)+'</b>。'+
            (gate===2?(shift===0?'两路完全相同，异或输出恒为低。':shift===4?'两路刚好互补，异或输出恒为高。':'异或门只在两路不同的时候输出高电平，因此每个输入周期出现两个宽度为 '+ns(shift)+' 的脉冲。'):
              '调节传播延时，只会平移输出波形。再改变 B 的延时，观察输出占空比。')
        }
      }
    },
    dff:{
      title:'上升沿 D 触发器',group:logicGroup,question:'输入明明有脉冲，为什么输出一直是低电平？',
      cfg:[
        ['start','D 脉冲起点',0.25,8.75,0.5,3.75,ns],
        ['width','高电平宽度',0.5,6,0.5,3,ns],
        ['cq','时钟到 Q 延时',0,0.75,0.125,0.5,v=>fmt(v,3)+' ns']
      ],
      chartTitle:'采样与保持',legends:['时钟','数据 D','输出 Q'],x:'时间 (ns)',y:logicY,
      formula:'Q(t<sub>↑</sub> + t<sub>CQ</sub>) = D(t<sub>↑</sub>)',
      model:'初始 Q 为 0，时钟在 1、5、9、13 ns 上升。橙点为上升沿采到的数据，Q 经过时钟到输出延时才更新。本模型避开同时跳变，不模拟亚稳态。',
      preset:'让整个脉冲落在两个上升沿之间',
      apply:s=>{s.start=1.75;s.width=2;s.cq=0.5},
      render:({start,width,cq})=>{
        const d=t=>t>=start&&t<start+width
        const values=rises.map(t=>Number(d(t)))
        const q=t=>values[Math.floor((t-1-cq)/4)]||0
        const dots=rises.map((t,i)=>[t/16,lane(1,values[i])])
        const first=rises[values.indexOf(1)]
        return {
          plot:timingPlot(time,['C','D','Q'],[u=>clock(16*u),u=>d(16*u),u=>q(16*u)],'时钟四个上升沿依次采到 '+values.join('、'),dots),
          readings:stat('采样结果',values.join(' '))+stat('采到高电平',values.filter(Boolean).length+' 次')+
            stat('Q 首次上升',first?fmt(first+cq,3)+' ns':'未上升'),
          note:first?'上升沿在 <b>'+ns(first)+'</b> 采到 1，Q 在 '+fmt(first+cq,3)+' ns 变为高电平。之后即使 D 提前回落，Q 也要等待下一个有效边沿更新。':
            '<b>脉冲被漏采了。</b> D 在 '+ns(start)+' 到 '+ns(start+width)+' 为高，但没有覆盖任何上升沿。平移脉冲，直到一个橙点落在高电平上。'
        }
      }
    },
    counter:{
      title:'二进制计数与分频',group:logicGroup,question:'计数器每高一位，输出频率为什么就减半？',
      cfg:[
        ['speed','输入时钟',0,3,1,2,v=>hz((2**v)*1e6)],
        ['n','观察位 k',1,3,1,2,v=>'Q'+v],
        ['initial','初始计数',0,15,1,0,binary]
      ],
      chartTitle:'同步计数器时序',legends:['时钟','最低位 Q0','观察位 Qk'],x:'时间 (μs)',y:logicY,
      formula:'f<sub>Qk</sub> = f<sub>CLK</sub> / 2<sup>k+1</sup>',
      model:'4 位同步加法计数器，每个上升沿计数加一，1111 后回到 0000。第一个上升沿在四分之一周期，忽略时钟到输出的延时。初值影响相位，不改变分频比。',
      preset:'从 1110 开始，观察进位回绕',
      apply:s=>{s.initial=14;s.n=3;s.speed=2},
      render:({speed,n,initial})=>{
        const f=2**speed, cycles=4*f, divider=2**(n+1)
        const clockAt=u=>mod(cycles*u-0.25,1)<0.5
        const count=u=>(initial+Math.floor(cycles*u+0.75))%16
        const bit=k=>u=>(count(u)>>k)&1
        return {
          plot:timingPlot(['0','1','2','3','4'],['C','Q0','Q'+n],[clockAt,bit(0),bit(n)],'最低位将时钟二分频，Q'+n+' 将时钟 '+divider+' 分频'),
          readings:stat('最低位频率',hz(f*1e6/2))+stat('Q'+n+' 频率',hz(f*1e6/divider))+stat('末尾计数',binary(count(1))),
          note:'Q'+n+' 每经过 <b>'+2**n+' 个上升沿</b>翻转一次，两个翻转才构成完整周期。图中共计数 '+cycles+' 次，寄存器从 '+binary(initial)+' 变成 '+binary(count(1))+'。'
        }
      }
    },
    pwm:{
      title:'PWM 与平均电压',group:logicGroup,question:'占空比不变，提高开关频率能减小纹波吗？',
      cfg:[
        ['on','每周期高电平格数',0,16,1,6,v=>v+' / 16'],
        ['freq','开关频率',10,200,5,50,unit('kHz')],
        ['tau','RC 时间常数',1,100,1,10,unit('μs')]
      ],
      chartTitle:'脉宽调制与低通滤波',legends:['原始 PWM','周期均值','RC 输出'],x:'时间 / PWM 周期',y:'电压 (V)',
      formula:'V<sub>avg</sub> = D · V<sub>DD</sub>',
      model:'3.3 V 理想 PWM，每周期分成 16 格。一阶 RC 低通由稳态初值开始，输出无负载。横轴始终显示四个周期，每格实际时长随频率改变。',
      preset:'固定半占空比，观察高频平滑',
      apply:s=>{s.on=8;s.freq=200;s.tau=20},
      render:({on,freq,tau})=>{
        const d=on/16, ratio=1000/(freq*tau)
        const hi=Math.expm1(-d*ratio)/Math.expm1(-ratio),lo=hi*Math.exp(-(1-d)*ratio)
        const phase=u=>4*u%1
        const filtered=u=>{
          const x=phase(u)
          return x<d?1-(1-lo)*Math.exp(-x*ratio):hi*Math.exp(-(x-d)*ratio)
        }
        return {
          plot:plot({xt:['0','1','2','3','4'],yt:['3.3','2.2','1.1','0'],
            curves:[u=>Number(phase(u)<d),()=>d,filtered],dots:[],label:'PWM 占空比 '+pct(d)+'，平均电压 '+fmt(d*3.3,4)+' V'}),
          readings:stat('占空比',pct(d))+stat('平均电压',fmt(d*3.3,4)+' V')+stat('峰峰纹波',fmt(3300*(hi-lo),1)+' mV'),
          note:d===0||d===1?'输入为恒定电平，RC 输出没有纹波。把格数调到 8，观察半占空比的充放电波形。':
            '每个周期长 <b>'+fmt(1000/freq)+' μs</b>，其中 '+fmt(1000*d/freq)+' μs 为高电平。增加频率或时间常数都能减小纹波，但只有改变占空比才能改变这里的稳态均值。'
        }
      }
    },
    timing:{
      title:'建立与保持裕量',group:eda,question:'让接收时钟晚到，为什么有时反而产生违例？',
      cfg:[
        ['period','时钟周期 T',600,1200,10,900,ps],
        ['max','最慢路径延时',600,1000,10,850,ps],
        ['min','最快路径延时',100,300,10,150,ps],
        ['skew','时钟偏斜 s',-200,200,10,80,ps]
      ],
      chartTitle:'偏斜对两类裕量的影响',legends:['建立裕量','保持裕量','零裕量'],x:'接收时钟减发送时钟 (ps)',y:'时序裕量 (ps)',
      formula:'S<sub>su</sub> = T + s − t<sub>max</sub> − 100 ps<br>S<sub>h</sub> = t<sub>min</sub> − s − 50 ps',
      model:'同一时钟域、单周期路径。路径延时包含时钟到 Q 和组合逻辑。建立时间 100 ps，保持时间 50 ps，忽略时钟不确定度。两点标出当前偏斜。',
      preset:'改善建立裕量，却违反保持要求',
      apply:s=>{s.period=900;s.max=850;s.min=150;s.skew=160},
      render:({period,max,min,skew})=>{
        const lower=max+100-period,upper=min-50
        const su=skew-lower,hold=upper-skew,norm=v=>(v+800)/1600
        const x=(skew+200)/400
        return {
          plot:plot({xt:['−200','−100','0','100','200'],yt:['800','400','0','−400','−800'],
            curves:[u=>norm(400*u-200-lower),u=>norm(upper-400*u+200),()=>0.5],
            dots:[[x,norm(su),'teal'],[x,norm(hold)]],label:'建立裕量 '+ps(su)+'，保持裕量 '+ps(hold)}),
          readings:stat('建立裕量',ps(su))+stat('保持裕量',ps(hold))+stat('时序检查',su<0&&hold<0?'均违例':su<0?'建立违例':hold<0?'保持违例':'通过'),
          note:(lower>upper?'<b>没有可行偏斜。</b> 必须放宽时钟周期或修改路径。':'两项都通过需要 <b>'+lower+' ps ≤ s ≤ '+upper+' ps</b>。')+
            '偏斜每增加 10 ps，建立裕量增加 10 ps，保持裕量却减少 10 ps。单纯降频不能修复保持违例。'
        }
      }
    },
    fanout:{
      title:'扇出与缓冲级数',group:eda,question:'负载很大时，多插几级门为何可能更快？',
      cfg:[
        ['load','总电容比 F',1,8,1,6,v=>2**v+' 倍'],
        ['stages','当前级数 N',1,9,1,2,v=>v+' 级'],
        ['p','每级寄生延时 p',1,3,0.25,1,v=>fmt(v)+' τ']
      ],
      chartTitle:'级数与路径延时',legends:['等倍率放大','全部同尺寸'],x:'缓冲链级数 N',y:'延时 (τ) · 对数刻度',
      formula:'D / τ = N (p + F<sup>1/N</sup>)',
      model:'简化逻辑努力模型，每级逻辑努力为 1，τ 为单位延时。首级尺寸固定，级数为整数，连线仅辅助读图。绿点为当前等倍率方案，忽略极性、分支和布线。',
      preset:'自动选择最快的整数级数',
      apply:s=>{s.stages=bestStages(2**s.load,s.p)},
      render:({load,stages,p})=>{
        const f=2**load,best=bestStages(f,p)
        const delay=n=>n*(p+f**(1/n)),uniform=n=>n*p+n-1+f
        const scale=v=>(Math.log2(v)-1)/8
        const path=cost=>u=>{
          const x=1+8*u,n=Math.min(8,Math.floor(x))
          return scale(cost(n))+(x-n)*(scale(cost(n+1))-scale(cost(n)))
        }
        return {
          plot:plot({xt:['1','3','5','7','9'],yt:['512','128','32','8','2'],curves:[path(delay),path(uniform)],
            dots:[[(stages-1)/8,scale(delay(stages)),'teal']],label:'总电容比 '+f+'，等倍率方案的最优级数为 '+best}),
          readings:stat('每级电容比',fmt(f**(1/stages))+' 倍')+stat('当前延时',fmt(delay(stages))+' τ')+stat('最优级数',best+' 级'),
          note:'把负载拆给多级驱动，每一级的电容比会下降，但每多一级也多付出 '+fmt(p)+' τ 的寄生延时。当前参数下，<b>'+best+' 级</b>的等倍率方案最快，延时为 '+fmt(delay(best))+' τ。'
        }
      }
    },
    wire:{
      title:'互连 RC 延迟',group:eda,question:'把长线的电容全放在末端，会高估多少延时？',
      cfg:[
        ['length','互连长度',0.1,2,0.05,1.5,unit('mm')],
        ['r','单位长度电阻',0.1,0.3,0.01,0.25,unit('Ω/μm')],
        ['c','单位长度电容',0.1,0.3,0.01,0.25,unit('fF/μm')]
      ],
      chartTitle:'均匀互连与集中负载',legends:['分布 RC','线电容集中到末端'],x:'线长 (mm)',y:'Elmore 时间常数 (ps)',
      formula:'τ = R<sub>d</sub>(C<sub>L</sub> + C) + R(C<sub>L</sub> + C / 2)',
      model:'驱动电阻 100 Ω，末端负载 50 fF。R、C 是全线总电阻和总电容，绿点标出当前长度。Elmore 一阶矩用于比较延时趋势，不直接代表 50% 交越时间。',
      preset:'对比 2 mm 长线的两种模型',
      apply:s=>{s.length=2;s.r=0.3;s.c=0.3},
      render:({length,r,c})=>{
        const delay=(l,k)=>(100*(50+1000*l*c)+1000*l*r*(50+k*1000*l*c))/1000
        const dist=delay(length,0.5),lumped=delay(length,1)
        return {
          plot:plot({xt:['0','0.5','1','1.5','2'],yt:['500','375','250','125','0'],
            curves:[u=>delay(2*u,0.5)/500,u=>delay(2*u,1)/500],dots:[[length/2,dist/500,'teal']],
            label:'均匀互连的 Elmore 时间常数为 '+ps(dist)+'，线电容全部集中到末端时为 '+ps(lumped)}),
          readings:stat('全线电阻',fmt(1000*length*r)+' Ω')+stat('全线电容',fmt(1000*length*c)+' fF')+stat('分布 RC 延时',ps(dist)),
          note:'集中模型把每一份线电容都算在全部线电阻之后，结果高估 <b>'+ps(lumped-dist)+'</b>。均匀布线时平均只经过一半线电阻。线长翻倍后，两种模型的差值变为四倍。'
        }
      }
    },
    irdrop:{
      title:'线宽与 IR 压降',group:eda,question:'总电流相同，负载更靠近供电端会有什么变化？',
      cfg:[
        ['width','金属线宽',1,8,0.25,2,unit('μm')],
        ['sheet','方块电阻',20,100,5,60,unit('mΩ/□')],
        ['current','负载总电流',1,5,0.25,4,unit('mA')]
      ],
      chartTitle:'供电线沿途电压',legends:['末端集中取电','沿线均匀取电'],x:'距电源的距离 (μm)',y:'供电电压 (V)',
      formula:'R = R<sub>□</sub> L / W　　ΔV = IR',
      model:'长度 1 mm、等宽金属线，左端由理想 1 V 电源供电。比较末端恒流负载与沿线连续均匀取电。忽略回流路径、过孔、电感和温度变化。只考虑稳态压降。',
      preset:'观察窄线重载下的压降',
      apply:s=>{s.width=1;s.sheet=100;s.current=5},
      render:({width,sheet,current})=>{
        const squares=1000/width,r=sheet*squares/1000,mv=current*r
        return {
          plot:plot({xt:['0','250','500','750','1000'],yt:['1','0.9','0.8','0.7','0.6','0.5'],
            curves:[u=>1-mv*u/500,u=>1-mv*(u-u*u/2)/500],dots:[],
            label:'末端集中取电时的压降为 '+fmt(mv)+' mV，均匀取电时减半'}),
          readings:stat('方块数',fmt(squares))+stat('全线电阻',fmt(r)+' Ω')+stat('集中负载压降',fmt(mv)+' mV'),
          note:'集中取电时，全线都流过 '+fmt(current)+' mA。均匀取电时，沿线电流逐渐降至零，末端压降只有 <b>'+fmt(mv/2)+' mV</b>。把线宽加倍，两种压降都会减半。'
        }
      }
    }
  }
}
