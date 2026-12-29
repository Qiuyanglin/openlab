'use strict'
window.makeDigitalPlus=({hz,fmt,stat,plot})=>{
  const group='数字设计'
  const unit=u=>x=>fmt(x,3)+' '+u
  const bits=(a,n)=>a.toString(2).padStart(n,'0')
  const pct=x=>fmt(100*x,2)+'%'
  const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
  const idx=(u,n)=>Math.min(n-1,Math.floor(u*n))
  const count=xs=>xs.reduce((a,b)=>a+b,0)
  const ticks=(max,n=4)=>seq(n+1,i=>fmt(max*i/n,3))
  const frac=['100','75','50','25','0']
  const result=(g,stats,note)=>({plot:plot(g),readings:stats.map(s=>stat(...s)).join(''),note})
  // Three horizontal bands, one interval per discrete item, sampled at its left edge.
  const band=(n,labels,values,label)=>({
    xt:ticks(n),yt:['',...labels.flatMap(x=>[x+' 1',x+' 0']),''],
    curves:values.map((fn,i)=>u=>(5-2*i+fn(idx(u,n)))/7),label
  })
  const logicY='逻辑电平 · 各行独立'
  const mux=(s,a,b)=>s?b:a
  const inputs=v=>[(v>>2)&1,(v>>1)&1,v&1]
  // Literal truth table is independent of the faulty implementation.
  const truth=[0,0,1,1,0,1,0,1]
  const faults=['S 固定 0','S 固定 1','A 固定 0','A 固定 1','B 固定 0','B 固定 1','Y 固定 0','Y 固定 1']
  const faulty=(v,f)=>{
    if(f>=6)return f%2
    const pins=inputs(v)
    pins[f>>1]=f%2
    return mux(...pins)
  }
  const tau=2*Math.PI
  return {
    dgmux:{
      group,title:'四位并行选择器',question:'怎样只替换数据字的低两位？',
      cfg:[['a','数据 A',0,15,1,10,v=>bits(v,4)],['b','数据 B',0,15,1,5,v=>bits(v,4)],['s','选择掩码 S',0,15,1,6,v=>bits(v,4)]],
      chartTitle:'逐位选通',legends:['A 支路','B 支路','合并 Y'],
      x:'从左到右为第 3、2、1、0 位',y:logicY,
      formula:'Y = (A &amp; ~S) | (B &amp; S)',
      model:'四个独立的二选一模块并行工作，每一位的 S 为 0 时选 A，为 1 时选 B。图中上两行是选通后的值，横轴每格一位。',
      preset:'用 B 替换 A 的低两位',
      apply:s=>Object.assign(s,{a:10,b:5,s:3}),
      render:({a,b,s})=>{
        const left=a&~s,right=b&s,y=left|right,at=x=>i=>(x>>(3-i))&1
        const out=bits(y,4)
        return result(band(4,['A′','B′','Y'],[left,right,y].map(at),'两条掩码支路按位或，输出 '+out),
          [['选通 A',bits(left,4)],['选通 B',bits(right,4)],['输出 Y',out]],
          '选通的两条支路不会在同一位同时为 1。当前有 <b>'+count(seq(4,at(s)))+' 位</b>选择 B。把 S 分别调到 0000 和 1111，验证整字直通。')
      }
    },
    dgwidth:{
      group,title:'RTL 位宽与比较器',question:'为什么写入满占空比门限，输出却可能恒为低？',
      cfg:[['w','计数器位宽 W',2,5,1,4,unit('位')],['limit','期望门限 K',0,32,1,12,String],['extra','门限扩展位数',0,1,1,0,unit('位')]],
      chartTitle:'比较器的两种结果',legends:['计数值','期望输出','实际输出'],
      x:'一轮计数 · 按左端点取值',y:'计数值 / 2ᵂ 与逻辑电平',
      formula:'Y = (count &lt; K<sub>reg</sub>) ? 1 : 0',
      model:'无符号计数器从 0 数到 2ᵂ−1。门限先存入 W 位或 W+1 位寄存器，高位被截断。蓝线按总状态数归一化，两个比较结果取 0 或 1。',
      preset:'把 16 写进四位门限寄存器',
      apply:s=>Object.assign(s,{w:4,limit:16,extra:0}),
      render:({w,limit,extra})=>{
        const n=2**w,k=limit%(2**(w+extra)),ideal=Math.min(n,limit),actual=Math.min(n,k)
        const pulse=threshold=>u=>Number(idx(u,n)<threshold)
        return result({xt:ticks(n),yt:['1','0.75','0.5','0.25','0'],curves:[u=>idx(u,n)/n,pulse(limit),pulse(k)],
          label:'门限寄存器实际存入 '+k+'，占空比 '+pct(actual/n)},
          [['寄存器值',k],['期望占空比',pct(ideal/n)],['实际占空比',pct(actual/n)]],
          '当前门限有 '+(w+extra)+' 位，能存 0 至 '+(2**(w+extra)-1)+'。'+
          (k!==limit?'写入时高位丢失。':'写入值完整保留。')+'要覆盖从全低到全高的所有门限，至少要能表示 <b>'+n+'</b>。')
      }
    },
    dgfault:{
      group,title:'选择器故障注入',question:'哪一组输入能让卡住的选择端暴露出来？',
      cfg:[['fault','单点故障',0,7,1,0,v=>faults[v]],['first','起始向量 SAB',0,7,1,0,v=>bits(v,3)],['tests','执行向量数',1,8,1,8,unit('组')]],
      chartTitle:'真值表逐项比对',legends:['预期','实测','不符'],
      x:'已执行向量 · 每格一组',y:logicY,
      formula:'报错位 = Y<sub>实际</sub> ⊕ Y<sub>预期</sub>',
      model:'S、A、B 是一个三位数的高、中、低位，按数值递增，111 后回到 000。S = 0 选 A。仅将指定端口固定为 0 或 1，待信号稳定后与独立真值表比较。',
      preset:'只测 S = 0，漏掉选择端故障',
      apply:s=>Object.assign(s,{fault:0,first:0,tests:4}),
      render:({fault,first,tests})=>{
        const vector=i=>(first+i)%8,good=i=>truth[vector(i)],actual=i=>faulty(vector(i),fault)
        const fail=i=>good(i)^actual(i),errors=seq(tests,fail),pos=errors.indexOf(1)
        const v=pos<0?'未检出':bits(vector(pos),3)
        const g=band(tests,['应','实','错'],[good,actual,fail],'发现 '+count(errors)+' 组错误，首次失败向量 '+v)
        g.xt=ticks(tests,tests%2===0&&tests>4?tests/2:tests<=4?tests:1)
        return result(g,[['测试组数',tests],['报错组数',count(errors)],['首个失败 SAB',v]],
          pos<0?'当前测试集没有检出故障。增加向量数至 8，找出既能激活故障又能把错误传到 Y 的输入。':
          '首个失败向量为 <b>'+v+'</b>，预期输出 '+good(pos)+'，实际为 '+actual(pos)+'。尝试改变未选中的数据位，观察错误何时被掩盖。')
      }
    },
    dgcover:{
      group,title:'输入覆盖与故障覆盖',question:'为什么重复测试十六次，仍会漏掉一种故障？',
      cfg:[['start','首向量 SAB',0,7,1,0,v=>bits(v,3)],['step','向量步长',1,7,1,2,String],['n','测试次数',1,16,1,8,unit('次')]],
      chartTitle:'累计覆盖率',legends:['不同输入','检出故障'],
      x:'测试次数',y:'覆盖率 (%)',
      formula:'vᵢ = (v₀ + i × 步长) mod 8',
      model:'输入按 SAB 编码，S = 0 时选 A。故障集为三个输入和一个输出各自固定为 0 或 1，共八种单故障。两条曲线均按去重后的数量除以 8，标记对应已执行次数。',
      preset:'重复运行偶数向量',
      apply:s=>Object.assign(s,{start:0,step:2,n:16}),
      render:({start,step,n})=>{
        const seen=new Set(),detected=new Set(),iv=[0],fv=[0]
        let missing=''
        for(let i=0;i<16;i++){
          const v=(start+i*step)%8
          seen.add(v)
          faults.forEach((f,j)=>{if(faulty(v,j)!==truth[v])detected.add(f)})
          iv.push(seen.size/8);fv.push(detected.size/8)
          if(i+1===n)missing=faults.filter(f=>!detected.has(f)).join('、')
        }
        const line=arr=>u=>arr[Math.floor(u*16)]
        return result({xt:ticks(16),yt:frac,curves:[line(iv),line(fv)],dots:[[n/16,iv[n],'teal'],[n/16,fv[n],'orange']],
          label:'测试 '+n+' 次，输入覆盖 '+pct(iv[n])+'，故障覆盖 '+pct(fv[n])},
          [['不同输入',iv[n]*8+' / 8'],['检出故障',fv[n]*8+' / 8'],['重复次数',n-iv[n]*8]],
          '曲线预演 16 次测试。'+(missing?'截至当前还没检出 <b>'+missing+'</b>。调整步长或起点，观察重复测试是否带来新覆盖。':'已检出这八种单故障。故障覆盖率只针对当前模型，不能代替所有输入组合或时序检查。'))
      }
    },
    dgfsm:{
      group,title:'序列检测状态机',question:'输入 10101 时，末尾的 1 能否同时开始下一次匹配？',
      cfg:[['data','输入字节',0,255,1,170,v=>bits(v,8)],['overlap','重叠匹配',0,1,1,1,v=>v?'允许':'禁止'],['reset','清零时刻',0,8,1,0,v=>v?'第 '+v+' 拍前':'无']],
      chartTitle:'逐拍识别 101',legends:['输入','状态','命中'],
      x:'已处理拍数 · 每格对应新一拍',y:'状态为保留的前缀长度',
      formula:'状态 0 → 空　1 → 1　2 → 10',
      model:'最高位先输入。每拍先按需清零，再接收一位。若拼成 101 就输出一个命中脉冲，允许重叠时保留末尾的 1。中间一行显示本拍结束后的状态。',
      preset:'禁止重叠，比较命中次数',
      apply:s=>Object.assign(s,{data:170,overlap:0,reset:0}),
      render:({data,overlap,reset})=>{
        const input=Array.from(bits(data,8),Number),state=[],hits=[],where=[]
        let q=0
        input.forEach((b,i)=>{
          if(reset===i+1)q=0
          const hit=q===2&&b===1
          if(hit)where.push(i+1)
          q=hit?overlap:b?1:q===1?2:0
          state.push(q);hits.push(+hit)
        })
        return result({xt:ticks(8),yt:['入 1','入 0','','态 2','态 1','态 0','','中 1','中 0'],
          curves:[u=>(7+input[idx(u,8)])/8,u=>(3+state[idx(u,8)])/8,u=>hits[idx(u,8)]/8],label:'识别 101 共 '+where.length+' 次'},
          [['命中次数',where.length],['首次命中',where.length?'第 '+where[0]+' 拍':'无'],['最终状态',q]],
          (where.length?'第 <b>'+where.join('、')+'</b> 拍命中。':'当前没有命中。')+'观察每个命中后的状态。对照重叠开关，再在第三拍前清零，找出被打断的匹配。')
      }
    },
    dgdds:{
      group,title:'DDS 相位累加器',question:'调谐字越大，采样点对应的低频波形一定越快吗？',
      cfg:[['fs','采样时钟',16,128,8,64,unit('kHz')],['word','调谐字 K',1,15,1,3,String],['start','初始相位码',0,3,1,1,v=>fmt(22.5*v)+'°']],
      chartTitle:'相位步进与频率折叠',legends:['原频率','基带等效波'],
      x:'采样时钟周期数',y:'余弦幅度',
      formula:'φ[n] = (φ₀ + nK) mod 16',
      model:'4 位相位累加器驱动理想余弦查表。两条连续曲线只作对照，绿点才是离散输出。超过半采样率后，基带等效余弦使用相反的初相位。',
      preset:'用调谐字 13 复现低频采样点',
      apply:s=>Object.assign(s,{fs:64,word:13,start:0}),
      render:({fs,word,start})=>{
        const k=word>8?word-16:word
        const norm=phase=>(1+Math.cos(tau*phase/16))/2
        const value=n=>norm((start+word*n)%16)
        const line=delta=>u=>norm(start+8*u*delta)
        return result({xt:ticks(8),yt:['1','0.5','0','−0.5','−1'],curves:[line(word),line(k)],
          dots:seq(9,i=>[i/8,value(i),'teal']),label:'累加器基带等效频率为 '+hz(Math.abs(k)*fs*1000/16)},
          [['频率步进',unit('kHz')(fs/16)],['原频率',unit('kHz')(word*fs/16)],['折叠后',unit('kHz')(Math.abs(k)*fs/16)]],
          '每拍相位前进 <b>'+fmt(word*22.5)+'°</b>。'+(word>8?'把初相位置零，比较 K 和 '+(16-word)+'。两者沿相反方向绕相位圆行进，余弦样本相同。':word===8?'每拍前进半圈，样本在两个相反值之间交替。':'原频率处于第一奈奎斯特区，两条曲线重合。把调谐字调到 8 以上试试。'))
      }
    },
    dgdecim:{
      group,title:'抽取前的抗混叠滤波',question:'只保留每第四个样本时，哪些高频会混入基带？',
      cfg:[['m','抽取倍数 M',2,8,1,4,unit('倍')],['n','滑动平均长度',1,16,1,4,unit('点')],['fin','输入频率',0,32,0.25,12,unit('kHz')]],
      chartTitle:'抽取前的幅度响应',legends:['滑动平均','理想低通'],
      x:'输入频率 (kHz)',y:'幅度比',
      formula:'|H(f)| = |sin(Nπf/fₛ) / (N sin(πf/fₛ))|',
      model:'原采样率 64 kS/s。先将连续 N 个样本平均，再每 M 点保留一点。橙线是截止于新奈奎斯特频率的理想参考。折叠位置按频率计算，若幅度为零则没有对应谱线。',
      preset:'用四点平均消去 16 kHz 分量',
      apply:s=>Object.assign(s,{m:4,n:4,fin:16}),
      render:({m,n,fin})=>{
        const rate=64/m,alias=Math.abs(fin-Math.round(fin/rate)*rate)
        const gain=f=>f===0?1:Math.min(1,Math.abs(Math.sin(n*Math.PI*f/64)/(n*Math.sin(Math.PI*f/64))))
        const a=gain(fin)
        return result({xt:ticks(32),yt:['1','0.75','0.5','0.25','0'],curves:[u=>gain(32*u),u=>Number(32*u<=rate/2)],
          dots:[[fin/32,a,'teal']],label:'滤波后相对幅度 '+pct(a)+'，新奈奎斯特频率 '+unit('kHz')(rate/2)},
          [['输出采样率',fmt(rate,2)+' kS/s'],['折叠位置',fmt(alias,2)+' kHz'],['通过幅度',pct(a)]],
          '新奈奎斯特频率为 <b>'+fmt(rate/2,3)+' kHz</b>。'+(a<1e-10?'此频率正好落在滤波零点。移动输入频率，检查相邻频率是否也被完全抑制。':fin>rate/2?'输入高于新奈奎斯特频率，滑动平均仍有残留。改变平均长度，让零点靠近这条谱线。':'输入未超过新奈奎斯特频率。滑动平均也可能使带内幅度下降。'))
      }
    },
    dglink:{
      group,title:'数据眼图与采样窗口',question:'时钟采在比特正中间，接收电压就一定有效吗？',
      cfg:[['tau','通道时间常数',50,400,10,200,unit('ps')],['j','边沿不确定度 ±',0,300,10,100,unit('ps')],['when','采样时刻',0,1000,10,500,unit('ps')]],
      chartTitle:'最差高低电平包络',legends:['发送 1','发送 0','判决中点'],
      x:'相对理想位起点 (ps)',y:'接收电压 (V)',
      formula:'有效高 ≥ 0.7 V　有效低 ≤ 0.3 V',
      model:'码率 1 Gb/s，发送摆幅 0 至 1 V。取孤立比特的最迟开始、最早结束作为最差情况，通道是一阶 RC。窗口只计本位内满足电平要求的时间，不计接收器建立与保持。',
      preset:'让中心采样失效',
      apply:s=>Object.assign(s,{tau:300,j:200,when:500}),
      render:({tau,j,when})=>{
        const end=1000-j,peak=-Math.expm1(-(end-j)/tau)
        const high=t=>t<=j?0:t<=end?-Math.expm1(-(t-j)/tau):peak*Math.exp(-(t-end)/tau)
        const begin=j-tau*Math.log(0.3),last=Math.min(1000,end+tau*Math.log(peak/0.7))
        const size=Math.max(0,last-begin),h=high(when),ok=h>=0.7
        return result({xt:ticks(1000),yt:['1','0.75','0.5','0.25','0'],curves:[u=>high(1000*u),u=>1-high(1000*u),()=>0.5],
          dots:[h,1-h].map(v=>[when/1000,v,ok?'teal':'orange']),label:'最差情况下可用窗口宽度 '+unit('ps')(size)},
          [['高电平下限',fmt(h,3)+' V'],['低电平上限',fmt(1-h,3)+' V'],['有效窗口',fmt(size,1)+' ps']],
          (ok?'<b>采样满足要求。</b>':'<b>电平余量不足。</b>')+(size>0?'两种数据同时满足门限的区间约为 '+fmt(begin,1)+' 至 '+fmt(last,1)+' ps。移动采样点，检查边界。':'最差条件下不存在有宽度的可用窗口。减小通道时间常数或边沿不确定度。'))
      }
    },
    dgreuse:{
      group,title:'片上权重复用的能耗',question:'同一权重要用多少次，搬到片上才值得？',
      cfg:[['uses','使用次数',1,16,1,8,unit('次')],['off','片外读取能量',5,50,1,20,unit('pJ')],['on','片上读取能量',1,10,1,1,unit('pJ')]],
      chartTitle:'累计读取能量',legends:['每次片外读','一次搬入后复用'],
      x:'权重使用次数 · 整数点',y:'能量 (pJ)',
      formula:'E₁ = nE外　E₂ = E外 + nE内',
      model:'同一权重只搬入一次，每次使用都读一次片上存储器。两种方案的计算相同，忽略写入、泄漏、冲突和容量限制。连线仅用于比较趋势。',
      preset:'找到片上复用的盈亏平衡点',
      apply:s=>Object.assign(s,{uses:4,off:12,on:9}),
      render:({uses,off,on})=>{
        const plain=k=>off*k,reuse=k=>off+on*k
        const top=4*Math.ceil(Math.max(plain(16),reuse(16))/4)
        const diff=plain(uses)-reuse(uses)
        const min=off>on?Math.floor(off/(off-on))+1:null
        return result({xt:['1','6','11','16'],yt:ticks(top).reverse(),curves:[plain,reuse].map(fn=>u=>fn(1+15*u)/top),
          dots:[plain,reuse].map(fn=>[(uses-1)/15,fn(uses)/top,'teal']),label:'复用方案相对逐次读取节能 '+unit('pJ')(diff)},
          [['逐次片外读',unit('pJ')(plain(uses))],['片上复用',unit('pJ')(reuse(uses))],['节省能量',unit('pJ')(diff)]],
          (min?'严格节能需要至少 <b>'+min+' 次</b>使用。':'每次片上读的能量已不低于片外读，这种复用策略无法省电。')+
          (diff===0?'两种方案在当前使用次数下持平。':diff<0?'当前节省量为负，额外搬入的代价还没收回。':'当前读取能量下降 '+pct(diff/plain(uses))+'。'))
      }
    },
    dgroof:{
      group,title:'计算吞吐与访存带宽',question:'把乘加单元数量翻倍，推理吞吐率会翻倍吗？',
      cfg:[['peak','并行乘加单元',4,64,4,32,unit('个')],['bw','每拍供数',1,16,1,4,unit('B')],['intensity','每字节乘加次数',0.5,16,0.5,3,unit('次')]],
      chartTitle:'计算与带宽上限',legends:['可达上限','算力峰值'],
      x:'运算强度 (MAC/B)',y:'吞吐率 (MAC/拍)',
      formula:'吞吐上限 = min(峰值算力，带宽 × 运算强度)',
      model:'每个乘加单元每拍完成一次 MAC。带宽以每拍传输字节计，运算强度为每传输一字节完成的乘加次数。假定计算与访存完全重叠，忽略流水停顿。',
      preset:'让吞吐率卡在访存带宽',
      apply:s=>Object.assign(s,{peak:64,bw:4,intensity:2}),
      render:({peak,bw,intensity})=>{
        const rate=x=>Math.min(peak,x*bw),knee=peak/bw,now=rate(intensity)
        return result({xt:ticks(16),yt:ticks(64).reverse(),curves:[u=>rate(16*u)/64,()=>peak/64],
          dots:[[intensity/16,now/64,'teal']],label:'当前吞吐上限 '+now+' 次乘加每拍'},
          [['每拍乘加',now+' 次'],['峰值利用率',pct(now/peak)],['限制因素',intensity<knee?'访存带宽':intensity>knee?'算力':'交界点']],
          '达到算力峰值至少需要 <b>'+fmt(knee,2)+' MAC/B</b>。'+(intensity<knee?'先让同一数据参与更多乘加，或提高带宽。单独增加计算单元不会提高吞吐上限。':'已有足够的数据供应当前计算单元。再增加运算强度，吞吐上限保持不变。'))
      }
    }
  }
}

;
'use strict'
window.makeRFPlus=({hz,fmt,stat,plot})=>{
 const group='射频电路',pi=Math.PI,lin=x=>10**(x/10),db=p=>10*Math.log10(p)
 const unit=u=>x=>fmt(x,3)+' '+u,dB=unit('dB'),dBm=unit('dBm'),MHz=unit('MHz'),ohm=unit('Ω')
 const pct=x=>fmt(100*x,2)+'%',ticks=(a,b)=>Array.from({length:5},(_,i)=>fmt(a+(b-a)*i/4,2))
 const read=(...rows)=>rows.map(([k,v])=>stat(k,v)).join('')
 const set=v=>s=>Object.assign(s,v)
 return {
  rfchain:{
   group,title:'接收机逐级功率预算',question:'前置滤波器多抑制 10 dB 干扰，混频器还有多少输入余量？',
   cfg:[['block','天线端干扰',-60,-20,1,-25,dBm],['stop','额外带外抑制',0,50,1,6,dB],['gain','低噪放增益',5,30,1,25,dB]],
   chartTitle:'目标与阻塞信号的功率',legends:['目标','干扰'],x:'各级输出节点',y:'单音功率 (dBm)',
   formula:'Pₒᵤₜ = Pᵢₙ + G − L',
   model:'目标 −90 dBm。滤波器通带损耗 2 dB，混频器变频损耗 6 dB。两音分别按线性增益估算，连线仅引导读图。混频器输入单音上限设为 −10 dBm，越限时后续值只作外推。',
   preset:'将额外带外抑制设为 30 dB',apply:set({block:-25,stop:30,gain:25}),
   render:({block,stop,gain})=>{
    const power=(p,s)=>[p,p-2-s,p-2-s+gain,p-8-s+gain]
    const sig=power(-90,0),jam=power(block,stop),margin=-10-jam[2]
    const y=p=>(p+120)/140
    const trace=a=>u=>{const x=u*3,i=Math.min(2,Math.floor(x));return y(a[i]+(a[i+1]-a[i])*(x-i))}
    return {
     plot:plot({xt:['天线','滤波','低噪放','混频'],yt:ticks(20,-120),curves:[trace(sig),trace(jam)],
      dots:[[2/3,y(jam[2]),'orange'],[1,y(sig[3]),'teal']],label:'混频器输入端的干扰功率为 '+dBm(jam[2])}),
     readings:read(['目标中频',dBm(sig[3])],['干扰输入',dBm(jam[2])],['输入余量',dB(margin)]),
     note:(margin<0?'干扰超过上限 <b>'+dB(-margin)+'</b>，线性估计不再可靠。':'混频器输入未超限。')+'试着只调低噪放增益，两条曲线一起移动，目标与干扰的间距不变。'
    }
   }
  },
  rfvna:{
   group,title:'双端口反射与传输',question:'传输功率下降时，有多少被反射，又有多少被元件耗散？',
   cfg:[['r','串联损耗电阻',0,50,1,20,ohm],['f0','电路谐振频率',80,120,1,100,MHz],['f','测量频点',60,140,1,110,MHz]],
   chartTitle:'串联谐振支路的扫频结果',legends:['S₁₁','S₂₁'],x:'频率 (MHz)',y:'散射参数幅度 (dB)',
   formula:'S₁₁ = Z / (100 Ω + Z)<br>S₂₁ = 100 Ω / (100 Ω + Z)',
   model:'两端口参考阻抗均为 50 Ω，端口二匹配。中间串入 RLC 支路，L = 1 µH，以电容调谐。Z 是支路总阻抗。图中幅度下限 −50 dB，读数显示功率占比。',
   preset:'谐振点串入 25 Ω 损耗',apply:set({r:25,f0:100,f:100}),
   render:({r,f0,f})=>{
    const x2=v=>(2*pi*(v-f0*f0/v))**2
    const den=v=>(100+r)**2+x2(v),ref=v=>(r*r+x2(v))/den(v),trans=v=>10000/den(v)
    const y=p=>1+db(Math.max(1e-5,p))/50,x=(f-60)/80
    const loss=200*r/den(f)
    return {
     plot:plot({xt:ticks(60,140),yt:ticks(0,-50),curves:[ref,trans].map(fn=>u=>y(fn(60+u*80))),
      dots:[[x,y(ref(f)),'teal'],[x,y(trans(f)),'orange']],label:'测量点的传输功率占比 '+pct(trans(f))}),
     readings:read(['反射',pct(ref(f))],['传输',pct(trans(f))],['耗散',pct(loss)]),
     note:'入射功率分成反射、传输和电阻耗散三份。'+(r===0?'无损时，两条曲线换算成功率比再相加，结果为 1。':'将测量频点移到谐振点，支路电抗抵消，仍有串联损耗。')
    }
   }
  },
  rflnet:{
   group,title:'L 型网络的两步匹配',question:'负载高于 50 Ω 时，怎样用一只并联电容和一只串联电感完成匹配？',
   cfg:[['r','纯电阻负载',75,250,5,100,ohm],['b','电容电纳（100 MHz）',0,20,0.5,6,unit('mS')],['x','电感电抗（100 MHz）',0,130,1,70,ohm]],
   chartTitle:'负载获得的入射功率比例',legends:['L 型网络','直接连接'],x:'频率 (MHz)',y:'传入负载的功率 (%)',
   formula:'Zᵢₙ = jX + 1 / (1/R + jB)',
   model:'从 50 Ω 馈线看入，先经过串联电感，再接电容与电阻的并联支路。理想元件无损，电纳 B 与电抗 X 均随频率线性增长。读数取 100 MHz。',
   preset:'匹配 100 Ω 负载',apply:set({r:100,b:10,x:50}),
   render:({r,b,x})=>{
    const z=k=>{const q=r*b*k/1000,re=r/(1+q*q);return [re,k*x-q*re]}
    const eta=k=>{const [a,v]=z(k);return 200*a/((a+50)**2+v*v)}
    const [re,im]=z(1)
    return {
     plot:plot({xt:ticks(0,200),yt:ticks(100,0),curves:[u=>eta(u*2),()=>eta(0)],dots:[[0.5,eta(1),'teal']],label:'100 MHz 功率传输比例 '+pct(eta(1))}),
     readings:read(['输入电阻',ohm(re)],['输入电抗',ohm(im)],['传输占比',pct(eta(1))]),
     note:'先调并联电纳，使输入阻抗实部接近 50 Ω，再调串联电抗抵消虚部。当前电容为 <b>'+fmt(b*5/pi)+' pF</b>，电感为 <b>'+fmt(x*5/pi)+' nH</b>。'
    }
   }
  },
  rfyfactor:{
   group,title:'用冷热噪声测噪声系数',question:'把测量带宽增大十倍，冷热功率差会改变吗？',
   cfg:[['nf','待测级噪声系数',1,12,0.5,6,dB],['enr','噪声源超噪比',0,20,0.5,10,dB],['bw','等效噪声带宽',10,1000,10,100,unit('kHz')]],
   chartTitle:'冷热两态的输出噪声',legends:['热态','冷态'],x:'噪声源超噪比 (dB)',y:'输出噪声功率 (dBm)',
   formula:'Y = P热 / P冷　 F = ENR / (Y − 1)',
   model:'公式使用线性量。冷态 290 K，热态的额外温度为 290 K × ENR。待测级增益为 30 dB，各端口匹配，忽略测量仪器附加噪声。',
   preset:'让超噪比与 NF 都为 6 dB',apply:set({nf:6,enr:6,bw:100}),
   render:({nf,enr,bw})=>{
    const base=1.380649e-23*290*(bw*1000)*lin(30)*1000
    const F=lin(nf),cold=db(base*F),hot=e=>db(base*(F+lin(e))),ratio=1+lin(enr)/F
    const y=p=>(p+110)/60
    return {
     plot:plot({xt:ticks(0,20),yt:ticks(-50,-110),curves:[u=>y(hot(20*u)),()=>y(cold)],
      dots:[[enr/20,y(hot(enr)),'teal'],[enr/20,y(cold),'orange']],label:'热态与冷态的噪声功率比为 '+fmt(ratio,3)}),
     readings:read(['热态',fmt(hot(enr))+' dBm'],['冷态',fmt(cold)+' dBm'],['功率比 Y',String(fmt(ratio,3))]),
     note:'两态功率相差 <b>'+dB(db(ratio))+'</b>。用线性 Y 因子反推，噪声系数为 <b>'+dB(db(lin(enr)/(ratio-1)))+'</b>。带宽相同时，功率比会消除共同增益。'
    }
   }
  },
  rfspur:{
   group,title:'半中频杂散与通带',question:'干扰离本振只有半个中频，为什么也会落入目标通道？',
   cfg:[['delta','干扰高于本振',5,95,1,28,MHz],['mid','目标中频',20,80,2,60,MHz],['bw','中频全带宽',2,16,2,4,MHz]],
   chartTitle:'两条混频路径的频率落点',legends:['一次差频','2×2 杂散','中频中心'],x:'干扰相对本振的频偏 (MHz)',y:'输出频率 (MHz)',
   formula:'f₁ = |fᵦ − fₗₒ|　 f₂ = 2|fᵦ − fₗₒ|',
   model:'本振 900 MHz，干扰在高侧。仅考察两组频率组合和矩形中频通带，边界算入带内。实际杂散强度取决于混频器与输入功率。',
   preset:'让半中频干扰落在通带中心',apply:set({delta:30,mid:60,bw:4}),
   render:({delta,mid,bw})=>{
    const inBand=f=>Math.abs(f-mid)<=bw/2
    return {
     plot:plot({xt:ticks(0,100),yt:ticks(200,0),curves:[u=>u/2,u=>u,()=>mid/200],
      dots:[[delta/100,delta/200,'teal'],[delta/100,delta/100,'orange']],label:'二次差频位于 '+MHz(2*delta)}),
     readings:read(['一次差频',MHz(delta)],['2×2 杂散',MHz(2*delta)],['杂散位置',inBand(2*delta)?'带内':'带外']),
     note:'通带为 <b>'+(mid-bw/2)+'–'+(mid+bw/2)+' MHz</b>，一次差频在带'+(inBand(delta)?'内':'外')+'。干扰频偏在 '+(mid/2-bw/4)+'–'+(mid/2+bw/4)+' MHz 时，2×2 杂散落入通带。'
    }
   }
  },
  rfphase:{
   group,title:'从相位噪声积分到抖动',question:'同一条相位噪声曲线，积分下限改变后时间抖动会差多少？',
   cfg:[['a','10 kHz 处近端项',-110,-80,1,-95,unit('dBc/Hz')],['lo','积分下限',2,5,0.1,3,v=>hz(10**v)],['fc','本振频率',100,2000,50,1000,MHz]],
   chartTitle:'单边带相位噪声与积分起点',legends:['合成谱','白噪声底'],x:'离载波频偏 (Hz) · 对数刻度',y:'单边带相位噪声 (dBc/Hz)',
   formula:'σφ² = 2 ∫ L(f) df<br>σₜ = σφ / (2πf₀)',
   model:'线性单边带谱由 1/f² 项与 −145 dBc/Hz 白噪声底叠加，绿点至 1 MHz 为积分区间。小相位偏差，双边对称，忽略离散杂散。',
   preset:'把积分下限降到 100 Hz',apply:set({a:-95,lo:2,fc:1000}),
   render:({a,lo,fc})=>{
    const A=lin(a)*1e8,N=lin(-145),f=10**lo,end=1e6
    const rad=Math.sqrt(2*(A*(1/f-1/end)+N*(end-f))),ps=rad*1e6/(2*pi*fc)
    const y=v=>(160+db(A/(v*v)+N))/120
    return {
     plot:plot({xt:['100','1k','10k','100k','1M'],yt:ticks(-40,-160),curves:[u=>y(10**(2+4*u)),()=>15/120],
      dots:[[(lo-2)/4,y(f),'teal']],label:'积分下限为 '+hz(f)+'，时间抖动为 '+fmt(ps,4)+' ps'}),
     readings:read(['下限',hz(f)],['相位 RMS',fmt(rad*1000,3)+' mrad'],['抖动 RMS',fmt(ps,4)+' ps']),
     note:'先将分贝谱密度转为线性值再积分。仅改变载波频率时，相位谱保持不变，载波频率翻倍会使时间抖动减半。'
    }
   }
  },
  rfref:{
   group,title:'参考杂散与分辨率带宽',question:'收窄频谱仪的分辨率带宽，为什么噪声底降低而杂散峰几乎不动？',
   cfg:[['ref','鉴相频率',0.5,1.75,0.125,1,unit('MHz')],['line','一阶杂散',-85,-45,1,-65,unit('dBc')],['bw','分辨率带宽',20,200,10,160,unit('kHz')]],
   chartTitle:'参考杂散与仪器噪声底',legends:['扫频结果','带内噪声'],x:'相对载波频偏 (MHz)',y:'相对载波功率 (dBc)',
   formula:'Bₙ = RBW × √[π / (4 ln 2)]',
   model:'理想移去载波，保留正负一倍及二倍鉴相频率的杂散。二阶低 12 dB，白噪声为 −130 dBc/Hz。高斯功率响应的半功率全宽为 RBW，按平均功率求和。',
   preset:'用 20 kHz 带宽分辨杂散',apply:set({ref:1,line:-65,bw:20}),
   render:({ref,line,bw})=>{
    const noise=lin(-130)*bw*1000*Math.sqrt(pi/(4*Math.LN2)),width=bw/1000
    const gauss=f=>Math.exp(-4*Math.LN2*(f/width)**2)
    const pair=(x,f)=>gauss(x-f)+gauss(x+f)
    const p=f=>db(noise+lin(line)*(pair(f,ref)+lin(-12)*pair(f,2*ref)))
    const y=v=>(110+v)/70
    return {
     plot:plot({xt:ticks(-4,4),yt:ticks(-40,-110),curves:[u=>y(p(8*u-4)),()=>y(db(noise))],
      dots:[[0.5+ref/8,y(p(ref)),'teal']],label:'第一对参考杂散在正负 '+MHz(ref)}),
     readings:read(['首峰频偏',MHz(ref)],['首峰读数',fmt(p(ref),1)+' dBc'],['噪声底',fmt(db(noise),1)+' dBc']),
     note:'图中噪声底为等效噪声带宽内的总功率。带宽减半会降低约 3 dB，分辨开的单根谱线功率不变。弱杂散接近噪声底时，峰值读数也会随带宽改变。'
    }
   }
  },
  rffold:{
   group,title:'带通采样与频谱翻转',question:'带宽小于采样率的一半，就一定能把整个中频通带搬到基带吗？',
   cfg:[['fc','中频中心',40,200,1,127,MHz],['bw','信号全带宽',4,40,2,20,MHz],['fs','采样率',160,240,1,205,unit('MS/s')]],
   chartTitle:'整个中频通带的折叠映射',legends:['采样后频率','奈奎斯特边界'],x:'输入频率 (MHz)',y:'第一奈奎斯特区 (MHz)',
   formula:'fₐ = |f − fₛ × round(f / fₛ)|',
   model:'理想实数采样。绿点与橙点分别代表原通带的低端和高端。连续通带跨过折返点时会与自身重叠，恰好碰到边界时没有保护带。',
   preset:'让通带跨过半采样率',apply:set({fc:100,bw:20,fs:200}),
   render:({fc,bw,fs})=>{
    const fold=f=>Math.abs(f-fs*Math.round(f/fs)),l=fc-bw/2,h=fc+bw/2,L=fold(l),H=fold(h)
    const corner=(Math.floor(2*l/fs)+1)*fs/2,over=corner<h
    const edge=(2*l)%fs===0||(2*h)%fs===0
    const a=over?Math.min(L,H,fold(corner)):Math.min(L,H),b=over?Math.max(L,H,fold(corner)):Math.max(L,H)
    return {
     plot:plot({xt:ticks(0,240),yt:ticks(120,0),curves:[u=>fold(240*u)/120,()=>fs/240],
      dots:[[l/240,L/120,'teal'],[h/240,H/120,'orange']],label:'原通带 '+l+' 至 '+h+' MHz，采样后覆盖 '+a+' 至 '+b+' MHz'}),
     readings:read(['中心映射',MHz(fold(fc))],['折叠范围 MHz',a+'–'+b],['频谱状态',over?'自重叠':L>H?'反向':'正向']),
     note:over?'通带跨过 <b>'+MHz(corner)+'</b>，相邻两段落入相同频带，无法仅靠数字滤波分开。':'原始低端映射到 '+MHz(L)+'，高端映射到 '+MHz(H)+'。'+(edge?'通带贴着边界，实际滤波器需要留出过渡带。':'还要用模拟带通滤波器拦截落入相同频带的外部干扰。')
    }
   }
  },
  rfharm:{
   group,title:'三次谐波与功放效率',question:'在相同的最低漏极电压限制下，注入三次谐波能增加多少基波功率？',
   cfg:[['ratio','反相三次谐波比例',0,24,1,5,unit('%')],['knee','最低电压占电源比例',0,40,1,10,unit('%')],['vdd','电源电压',2,5,0.1,3.3,unit('V')]],
   chartTitle:'功放管一个周期的电压与电流',legends:['电压 / VDD','电流 / 峰值'],x:'基波相位 (°)',y:'归一化幅度',
   formula:'v = VDD − V₁(cos θ − b cos 3θ)<br>η = πV₁ / (4 VDD)',
   model:'理想调谐功放，漏极电流为峰值 1 A 的半波余弦，三次谐波电流为零。指定漏极电压的三次谐波比 b，按最低电压限制求最大基波摆幅。忽略驱动和匹配损耗。',
   preset:'对比 17% 三次谐波与理想 B 类',apply:set({ratio:17,knee:0,vdd:4}),
   render:({ratio,knee,vdd})=>{
    const b=ratio/100,base=1-knee/100
    // Peak of (1+3b)x - 4bx³ for x=cos(theta) in [0,1].
    const peak=b<=1/9?1:Math.sqrt((1+3*b)/(12*b)),scale=base/(peak*(1+3*b-4*b*peak*peak))
    const v=u=>1-scale*(Math.cos(2*pi*u)-b*Math.cos(6*pi*u))
    const current=u=>Math.max(0,Math.cos(2*pi*u)),out=vdd*scale/4,eff=pi*scale/4
    return {
     plot:plot({xt:ticks(0,360),yt:ticks(2,0),curves:[u=>v(u)/2,u=>current(u)/2],
      dots:[[Math.acos(peak)/(2*pi),knee/200,'teal']],label:'漏极效率 '+pct(eff)+'，基波功率 '+fmt(out,3)+' W'}),
     readings:read(['基波功率',fmt(out,3)+' W'],['管耗',fmt(vdd/pi-out,3)+' W'],['漏极效率',pct(eff)]),
     note:'同样最低电压限制下，不加三次谐波的效率为 <b>'+pct(pi*base/4)+'</b>。令三次谐波比例从零增至 24%，观察基波摆幅先增后减。'
    }
   }
  },
  rfarray:{
   group,title:'相控阵波束偏斜与栅瓣',question:'移相器的相位保持不变，发射频率改变后主波束还指向目标吗？',
   cfg:[['angle','设计指向',-60,60,1,40,unit('°')],['d','间距 / 设计波长',0.3,1,0.05,0.5,v=>fmt(v)+' λ₀'],['ratio','工作频率 / 设计频率',0.8,1.2,0.01,1.15,v=>fmt(v)+' 倍']],
   chartTitle:'八阵元线阵方向图',legends:['工作频率','设计频率'],x:'相对法线的角度 (°)',y:'归一化阵列功率 (%)',
   formula:'ψ = 2π(d/λ₀)[(f/f₀)sin θ − sin θ₀]',
   model:'八个等幅、等距、各向同性阵元，固定渐进相移，忽略互耦。方向图按相干峰值归一化。只计 −90° 至 90° 内与主峰等高的额外波束。',
   preset:'用一波长间距观察栅瓣',apply:set({angle:30,d:1,ratio:1}),
   render:({angle,d,ratio})=>{
    const s=Math.sin(pi*angle/180)
    const af=(r,u)=>{
     const x=pi*d*(r*Math.sin(pi*(u-0.5))-s),den=Math.sin(x)
     return Math.abs(den)<1e-10?1:(Math.sin(8*x)/(8*den))**2
    }
    const target=angle/180+0.5,z=s/ratio,valid=Math.abs(z)<=1
    const count=[-2,-1,1,2].filter(m=>Math.abs(s+m/d)<=ratio+1e-12).length
    const steer=valid?fmt(180*Math.asin(z)/pi,1)+'°':'区间外'
    return {
     plot:plot({xt:ticks(-90,90),yt:ticks(100,0),curves:[u=>af(ratio,u),u=>af(1,u)],
      dots:[[target,af(ratio,target),'teal']],label:'目标方向的功率占相干峰值的 '+pct(af(ratio,target))}),
     readings:read(['零阶波束',steer],['目标功率比',pct(af(ratio,target))],['可见栅瓣',count+' 个']),
     note:'绿点标出设计方向。'+(valid?'零阶峰满足 sin θ = sin θ₀ / (f/f₀)。':'零阶峰超出可见角度。')+'将间距调小，检查额外同相方向是否消失。'
    }
   }
  }
 }
}

;
'use strict'
// All dimensions and rates describe idealized teaching models, not process set points.
window.makeFabPlus=({fmt,stat,plot})=>{
  const group='微纳工艺', unit=u=>x=>fmt(x)+' '+u, nm=unit('nm'), um=unit('μm')
  const percent=x=>fmt(100*x)+'%', percentInput=x=>fmt(x)+'%'
  const along=['−500','−250','0','250','500'], pct=['100','75','50','25','0']
  const xpos=u=>Math.abs(1000*u-500)
  const blue='#1b59d4', amber='#d75b11', teal='#068279'
  // Add transparent cross-section fills behind the normal, thumbnail-compatible outlines.
  const polygon=(xy,color,opacity=.19)=>'<polygon points="'+xy.map(([x,y])=>fmt(720*x)+','+fmt(270*(1-y))).join(' ')+'" fill="'+color+'" opacity="'+opacity+'"/>'
  const box=(x0,x1,y0,y1,color,opacity)=>polygon([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],color,opacity)
  const beneath=(fn,color)=>polygon([[0,0],...Array.from({length:513},(_,i)=>[i/512,fn(i/512)]),[1,0]],color)
  function section(params,shapes,outlines=[]){
    const value=plot(params)
    if(typeof value!=='string')return value
    const names=['line','contrast','alt']
    // Swap only the art for discontinuous outlines; keep the chart's ticks and labels.
    let chart=value.replace('<path class="ld-grid"',shapes+'<path class="ld-grid"')
    outlines.forEach((lines,i)=>{
      if(!lines)return
      const points=Array.isArray(lines[0][0])?lines:[lines]
      const path=points.map(poly=>'M'+poly.map(([x,y])=>fmt(x*720)+','+fmt(270*(1-y))).join('L')).join(' ')
      chart=chart.replace(new RegExp('(<path class="ld-'+names[i]+'" d=")[^"]+'),(_,start)=>start+path)
    })
    return chart
  }
  const sq=x=>x*x
  // Probability mass between zero and z via Simpson integration (|z| <= 12).
  function cdf(z){
    const x=Math.min(Math.abs(z),12),n=128
    let a=1+Math.exp(-sq(x)/2)
    for(let i=1;i<n;i++)a+=(i%2?4:2)*Math.exp(-sq(x*i/n)/2)
    return Math.max(0,Math.min(1,0.5+Math.sign(z)*x*a/(3*n*Math.sqrt(2*Math.PI))))
  }
  return {
    resist:{
      group,title:'正胶与负胶开口',question:'同一透光窗口，显影后究竟哪一段还留着胶？',
      cfg:[['w','透光窗宽',200,600,20,400,nm],['dose','相对曝光量',0.6,2,0.05,1,v=>fmt(v)],['neg','光刻胶极性',0,1,1,0,v=>v?'负胶':'正胶']],
      chartTitle:'显影后胶层截面',legends:['剩余胶层','透光区域'],x:'横向位置 (nm)',y:'胶厚 (nm) · 虚线示意掩模',
      formula:'曝光边界处 D · I(x) = 0.5',
      model:'掩模中央透光，强度从每条边内侧 50 nm 到外侧 50 nm 线性降为零。正胶去掉达到阈值的部分，负胶保留该部分。胶厚 100 nm，忽略纵向吸收。',
      preset:'同一图形切换正负胶',apply:s=>{s.neg=1-s.neg},
      render:({w,dose,neg})=>{
        const border=w/2+50-50/dose, a=2*border
        const profile=u=>(xpos(u)<=border)===Boolean(neg)?2/3:0
        return {
          plot:section({xt:along,yt:['150','100','50','0'],curves:[profile,u=>xpos(u)<=w/2?0.93:0.83],
            label:'显影后的'+(neg?'负胶中央保留':'正胶中央开口')+'宽度为 '+nm(a)},beneath(profile,blue)+box(.5-w/2000,.5+w/2000,.83,.93,amber)),
          readings:stat('阈值区宽度',nm(a))+stat('中央状态',neg?'保留':'开口')+stat('相对窗宽偏差',nm(a-w)),
          note:'达到曝光阈值的中央区域宽 <b>'+nm(a)+'</b>。增大曝光量会把两侧边界推向外侧，正胶的开口变宽，负胶的保留条带也变宽。'
        }
      }
    },
    oxsplit:{
      group,title:'热氧化消耗多少硅',question:'测到同样厚的氧化层，硅表面的位置也相同吗？',
      cfg:[['d','氧化层总厚度',10,200,5,100,nm],['grow','热生长占比',0,100,5,100,percentInput],['si','初始硅层厚度',100,200,5,150,nm]],
      chartTitle:'氧化层上下界面',legends:['外表面','硅界面','硅层底面'],x:'氧化层总厚度 (nm)',y:'相对初始硅表面的高度 (nm)',
      formula:'消耗硅厚 ≈ 0.44 × 热生长膜厚',
      model:'按致密 SiO₂ 的近似体积比估算。硅层下界固定，先热氧化，再沉积剩余氧化物。沉积不消耗硅，忽略界面过渡层与体积应力。',
      preset:'改为全部沉积',apply:s=>{s.grow=0},
      render:({d,grow,si})=>{
        const k=.0044*grow, top=u=>.5+.5*u*(1-k),bottom=u=>.5-.5*u*k
        return {
          plot:section({xt:['0','50','100','150','200'],yt:['200','100','0','−100','−200'],
            curves:[top,bottom,()=>.5-si/400],dots:[[d/200,top(d/200),'teal'],[d/200,bottom(d/200)]],
            label:'膜顶高出初始表面 '+nm(d*(1-k))+'，消耗硅 '+nm(d*k)},polygon([[0,.5],[1,top(1)],[1,bottom(1)]],blue)),
          readings:stat('消耗硅厚',nm(d*k))+stat('表面抬升',nm(d*(1-k)))+stat('剩余硅厚',nm(si-d*k)),
          note:'总膜厚等于表面抬升量加上被消耗的硅厚。固定总厚度，改用更多沉积膜，观察<b>硅界面</b>怎样回到初始位置。'
        }
      }
    },
    etch:{
      group,title:'刻蚀侧蚀与残膜',question:'掩模宽度固定，清底后为什么金属线还会变窄？',
      cfg:[['w','保护条宽度',300,600,10,400,nm],['d','等效纵向刻深',0,140,5,80,nm],['ratio','横纵刻蚀速率比',0,1,0.05,0.5,v=>fmt(v)]],
      chartTitle:'刻蚀中的金属截面',legends:['金属表面','掩模顶面'],x:'横向位置 (nm)',y:'距停止层高度 (nm)',
      formula:'单侧侧蚀量 u = (vₓ / vᵧ) d',
      model:'100 nm 金属上方有 25 nm 掩模。按恒定速率的椭圆前沿刻蚀，d 可超过膜厚，底层完全停刻。图中保留中央条带，橙色块为掩模，横纵比例不同。',
      preset:'各向同性刻蚀并过刻 20%',apply:s=>{s.ratio=1;s.d=120;s.w=400},
      render:({w,d,ratio})=>{
        const a=ratio*d,b=w/2
        const profile=u=>{
          const shadow=Math.max(0,b-xpos(u))
          const depth=shadow===0?d:ratio===0?0:Math.sqrt(Math.max(0,d*d-sq(shadow/ratio)))
          return Math.max(0,100-depth)/150
        }
        const pad=box(.5-b/1000,.5+b/1000,100/150,125/150,amber,.32)
        return {
          plot:section({xt:along,yt:['150','100','50','0'],curves:[profile,u=>xpos(u)<=b?125/150:100/150],
            label:'中央金属顶宽 '+nm(w-2*a)+'，单侧侧蚀 '+nm(a)},beneath(profile,blue)+pad,[null,[[.5-b/1000,125/150],[.5+b/1000,125/150]]]),
          readings:stat('单侧侧蚀',nm(a))+stat('金属顶宽',d?nm(w-2*a):'整面膜')+stat('外侧残膜',nm(Math.max(0,100-d))),
          note:(d<100?'外侧仍有金属相连，尚未形成孤立条带。':'外侧已清底。继续过刻时，底层停止向下刻蚀，但侧向刻蚀仍可能继续。')+
          '把速率比调至零，比较直壁轮廓和<b>掩模下方的空隙</b>。'
        }
      }
    },
    liftoff:{
      group,title:'剥离窗口与侧壁遮蔽',question:'沉积方向变宽后，倒坡胶还能挡住侧壁镀膜吗？',
      cfg:[['h','胶厚 H',200,400,10,300,nm],['u','单侧底切 U',0,200,5,100,nm],['angle','入射半角 θ',0,25,1,10,v=>v+'°']],
      chartTitle:'沉积前后的可见区域',legends:['胶层轮廓','可达金属区','极限射线'],x:'横向位置 (nm)',y:'距基底高度 (nm)',
      formula:'横向射程 L = H tan θ',
      model:'胶顶开口 400 nm，底部每侧加宽 U。入射方向相对法线在 ±θ 内，沿直线传播。橙带仅标示金属可达区域，厚度示意。忽略散射、再沉积和膜厚演化。',
      preset:'缩小底切，让侧壁暴露',apply:s=>{s.h=300;s.u=50;s.angle=20},
      render:({h,u,angle})=>{
        const reach=h*Math.tan(angle*Math.PI/180),margin=u-reach
        const edge=200+u,land=200+Math.min(reach,u),z=h/500
        const side=v=>xpos(v)<200?0:xpos(v)>=edge?z:z*(1-(xpos(v)-200)/u)
        const metal=v=>xpos(v)<=land ? .06 : z+.06
        // For illumination beyond the critical angle, trace a ray that hits the wall halfway down.
        const entry=200-Math.max(0,reach-u)*.5,frac=reach>u ? .5 : 1
        const ray=v=>xpos(v)<=entry?z:xpos(v)>=entry+frac*reach?z*(1-frac):z*(1-(xpos(v)-entry)/reach)
        const edgeAt=sign=>.5+edge/1000*sign
        const rayAt=sign=>.5+(entry+frac*reach)/1000*sign
        let shapes=box(.5-land/1000,.5+land/1000,0,.06,amber,.42)
        for(const sign of [-1,1]){
          const x=.5+.2*sign,far=.5+.5*sign,b=.5+edge/1000*sign
          shapes+=polygon([[x,z],[far,z],[far,0],[b,0]],blue,.25)
          shapes+=box(Math.min(x,far),Math.max(x,far),z,z+.06,amber,.42)
        }
        return {
          plot:section({xt:along,yt:['500','375','250','125','0'],curves:[side,metal,ray],
            label:'底切相对最斜射线理论射程的余量 '+nm(margin)},shapes,[
            [[[0,z],[.3,z],[edgeAt(-1),0]],[[1,z],[.7,z],[edgeAt(1),0]]],
            [[[0,z+.06],[.3,z+.06]],[[1,z+.06],[.7,z+.06]],[[.5-land/1000,.06],[.5+land/1000,.06]]],
            [-1,1].map(sign=>[[.5+entry/1000*sign,z],[rayAt(sign),z*(1-frac)]])
          ]),
          readings:stat('横向射程',nm(reach))+stat('遮蔽余量',nm(margin))+stat('侧壁状态',margin>0?'被遮蔽':margin<0?'可直达':'临界'),
          note:'观察绿线所示的最斜射线。'+(margin>0?'底切比射程多出 <b>'+nm(margin)+'</b>，基底边缘留有遮蔽带。':'极限射线触及侧壁，顶部和底部金属可能连膜。增大底切或减小角度，观察余量变号。')+'几何可达性不能单独判定剥离成败。'
        }
      }
    },
    stepheight:{
      group,title:'台阶仪的倾斜校正',question:'同一片样品换两个取点，为什么读出的膜厚不同？',
      cfg:[['h','真实台阶',20,120,5,80,nm],['slope','基底斜率',-1,1,0.05,0.5,unit('nm/μm')],['gap','测点间距',10,80,5,60,um]],
      chartTitle:'轮廓测量与基线扣除',legends:['原始扫描','校正后','倾斜基线'],x:'横向位置 (μm)',y:'相对高度 (nm)',
      formula:'校正高度 = 两点读数差 − 斜率 × 间距',
      model:'台阶两侧是平行平面，测点在边缘两侧对称分布。将左侧裸基底拟合的直线外推到全区并扣除。忽略弯曲、粗糙度及探针卷积。',
      preset:'扩大间距，观察高估',apply:s=>{s.slope=1;s.gap=80;s.h=80},
      render:({h,slope,gap})=>{
        const base=u=>(50+100*slope*(u-.5))/240,raw=u=>base(u)+(u>=.5?h/240:0)
        return {
          plot:plot({xt:['−50','−25','0','25','50'],yt:['190','130','70','10','−50'],
            curves:[raw,u=>(50+(u>=.5?h:0))/240,base],dots:[.5-gap/200,.5+gap/200].map(x=>[x,raw(x),'teal']),
            label:'两点高差 '+nm(h+slope*gap)+'，去除基底斜率后 '+nm(h)}),
          readings:stat('原始高差',nm(h+slope*gap))+stat('倾斜贡献',nm(slope*gap))+stat('校正高度',nm(h)),
          note:'绿色测点的水平距离为 '+um(gap)+'。固定斜率，间距加倍会让<b>基底倾斜造成的误差</b>加倍。原始高差甚至可以为负，校正后的台阶仍为正。'
        }
      }
    },
    activate:{
      group,title:'退火活化与薄层方阻',question:'引入的杂质总量不变，为什么退火后方阻会下降？',
      cfg:[['dose','相对面剂量',1,5,0.1,2,v=>fmt(v)],['mu','迁移率',100,500,10,250,unit('cm²/Vs')],['t','归一化时间',0,5,0.1,1,v=>fmt(v)+' τ']],
      chartTitle:'电活化后的导电能力',legends:['当前活化过程','全部活化极限'],x:'退火时间 / τ',y:'方阻 (Ω/□) · 对数刻度',
      formula:'Rₛ = 1 / (q μ f Q)',
      model:'每份面剂量为 10¹³ cm⁻²，活化率 f 从 20% 按一阶动力学趋近 100%。仅计单一载流子，迁移率恒定，无补偿和杂质损失。τ 为示意时间尺度。',
      preset:'比较初始活化率 20%',apply:s=>{s.t=0},
      render:({dose,mu,t})=>{
        const f=x=>1-.8*Math.exp(-x),limit=1/(1.602176634e-19*mu*dose*1e13)
        const norm=v=>(Math.log10(v)-2)/3,rs=x=>limit/f(x)
        return {
          plot:plot({xt:['0','1','2','3','4','5'],yt:['100k','10k','1k','100'],
            curves:[u=>norm(rs(5*u)),()=>norm(limit)],dots:[[t/5,norm(rs(t)),'teal']],
            label:'活化率 '+percent(f(t))+'，方阻 '+fmt(rs(t))+' 欧每方'}),
          readings:stat('活化率',percent(f(t)))+stat('当前方阻',fmt(rs(t),1)+' Ω/□')+stat('极限方阻',fmt(limit,1)+' Ω/□'),
          note:'相同面剂量下，方阻还受<b>活化率和迁移率</b>共同影响。把迁移率加倍，观察整条曲线如何移动。单测方阻无法把这两个因素分开。'
        }
      }
    },
    overlay:{
      group,title:'堆叠焊盘与套刻误差',question:'横向偏差相同，为什么还要核对另一方向的偏差？',
      cfg:[['w','方形焊盘边长',2,6,0.5,4,um],['dx','水平偏移',-4,4,0.25,1,um],['dy','垂直偏移',-4,4,0.25,1,um]],
      chartTitle:'两层键合焊盘俯视图',legends:['下层','上层'],x:'水平位置 (μm)',y:'垂直位置 (μm)',
      formula:'A = max(0, W − |Δx|) × max(0, W − |Δy|)',
      model:'上下两层都是等大的正方形焊盘，忽略旋转与边缘形变。绿色为实际重叠区。若单位面积接触电导恒定，接触电阻与重叠面积成反比。',
      preset:'让两方向各错开半个边长',apply:s=>{s.dx=s.dy=s.w/2},
      render:({w,dx,dy})=>{
        const a=Math.max(0,w-Math.abs(dx))*Math.max(0,w-Math.abs(dy)),f=a/(w*w)
        const rect=(x,y)=>[(x-w/2+8)/16,(x+w/2+8)/16,(y-w/2+8)/16,(y+w/2+8)/16]
        const lo=rect(0,0),hi=rect(dx,dy)
        const outline=([l,r,b,t])=>u=>u<l||u>r?b:t
        const xt=['−8','−4','0','4','8']
        let shapes=box(...lo,blue)+box(...hi,amber)
        if(a>0)shapes+=box(Math.max(lo[0],hi[0]),Math.min(lo[1],hi[1]),Math.max(lo[2],hi[2]),Math.min(lo[3],hi[3]),teal,.68)
        const squarePath=([l,r,b,t])=>[[l,b],[l,t],[r,t],[r,b],[l,b]]
        return {
          plot:section({xt,yt:[...xt].reverse(),curves:[outline(lo),outline(hi)],label:'两层焊盘重叠率 '+percent(f)},shapes,[squarePath(lo),squarePath(hi)]),
          readings:stat('重叠面积',fmt(a,4)+' μm²')+stat('重叠率',percent(f))+stat('电阻倍率',f?fmt(1/f)+' 倍':'开路'),
          note:f?'横向与纵向有效边长分别是 <b>'+um(w-Math.abs(dx))+'</b> 和 <b>'+um(w-Math.abs(dy))+'</b>。两个方向的重叠比例相乘，才得到面积比例。':'两块焊盘的交集面积为零。减小任一方向超过或等于边长的偏移，再检查是否恢复接触。'
        }
      }
    },
    stackrc:{
      group,title:'跨层互连能省多少延时',question:'缩短平面走线后，新增键合电容会抵消收益吗？',
      cfg:[['l','原平面线长',0.2,3,0.1,1,unit('mm')],['b','键合寄生电容',0,300,5,150,unit('fF')],['keep','保留线长比例',20,90,5,50,percentInput]],
      chartTitle:'互连一阶矩对比',legends:['平面布线','跨层布线'],x:'原平面线长 (mm)',y:'Elmore 时间常数 (ps)',
      formula:'τ = Rₛ(C + Cₑ) + R(C/2 + Cₑ)',
      model:'驱动电阻 100 Ω，末端负载 50 fF。均匀线每毫米 100 Ω、200 fF，跨层后键合电容并入末端 Cₑ，忽略键合电阻。曲线比较一阶矩，未计门延时。',
      preset:'让短线的键合开销占主导',apply:s=>{s.l=.5;s.b=200;s.keep=50},
      render:({l,b,keep})=>{
        const delay=(len,cap)=>(100*(200*len+50+cap)+100*len*(100*len+50+cap))/1000
        const flat=x=>delay(x,0),via=x=>delay(x*keep/100,b)
        const a=flat(l),c=via(l),delta=a-c
        return {
          plot:plot({xt:['0','0.75','1.5','2.25','3'],yt:['300','225','150','75','0'],
            curves:[u=>flat(3*u)/300,u=>via(3*u)/300],dots:[[l/3,a/300,'teal'],[l/3,c/300]],
            label:'平面方案 '+fmt(a)+' ps，跨层方案 '+fmt(c)+' ps'}),
          readings:stat('平面布线',fmt(a)+' ps')+stat('跨层布线',fmt(c)+' ps')+stat('节省时间',fmt(delta)+' ps'),
          note:'当前跨层走线长 '+fmt(l*keep/100,3)+' mm。'+(delta<0?'<b>跨层方案更慢。</b>':'<b>跨层方案没有更慢。</b>')+'将键合电容调到零，只剩走线缩短带来的变化。只有线自身的 RC 项随线长平方变化。'
        }
      }
    },
    cdwindow:{
      group,title:'线宽分布与参数良率',question:'没有随机点缺陷，线宽超限仍会损失多少芯片？',
      cfg:[['mean','平均线宽',90,110,1,102,nm],['sigma','标准差 σ',1,8,0.5,3,nm],['tol','双侧容差 ±',2,10,1,5,nm]],
      chartTitle:'落在规格窗口内的概率',legends:['实际分布','均值对中'],x:'线宽 (nm)',y:'概率密度 (% / nm)',
      formula:'Y = Φ((上限 − μ)/σ) − Φ((下限 − μ)/σ)',
      model:'目标 100 nm，一颗芯片用一个关键线宽判定。假定线宽服从正态分布，绿色区为规格窗口，Φ 为标准正态累积分布函数。积分包含图外尾部。',
      preset:'对中并满足双侧三倍标准差',apply:s=>{s.mean=100;s.sigma=2;s.tol=6},
      render:({mean,sigma,tol})=>{
        const lo=cdf((100-tol-mean)/sigma),hi=cdf((mean-100-tol)/sigma),good=Math.max(0,1-lo-hi)
        const curve=m=>u=>Math.exp(-sq((70+60*u-m)/sigma)/2)/(sigma*Math.sqrt(2*Math.PI)*.4)
        const probability=v=>v<.00005?'＜0.01%':percent(v)
        return {
          plot:section({xt:['70','85','100','115','130'],yt:['40','30','20','10','0'],
            curves:[curve(mean),curve(100)],label:'规格内线宽占 '+percent(good)},box(.5-tol/60,.5+tol/60,0,1,teal,.14)),
          readings:stat('偏窄概率',probability(lo))+stat('合格概率',probability(good))+stat('偏宽概率',probability(hi)),
          note:'窗口为 <b>'+nm(100-tol)+' 至 '+nm(100+tol)+'</b>，窗口内的曲线下面积才是合格率。保持标准差不变，调整均值，比较两侧超限概率。'
        }
      }
    },
    bondyield:{
      group,title:'裸片筛选与堆叠良率',question:'相同数量的裸片，先测试再配对能多得到多少良品？',
      cfg:[['n','堆叠层数',2,8,1,4,v=>v+' 层'],['die','单层良率',60,100,1,90,percentInput],['bond','每界面良率',90,100,0.5,98,percentInput]],
      chartTitle:'每千组原料的成品数',legends:['不筛选','先筛良片'],x:'单层裸片良率 (%)',y:'预计良品数 (组)',
      formula:'随机配对 pᴺ bᴺ⁻¹　筛选配对 p bᴺ⁻¹',
      model:'每层均有 1000 颗，恰有相同比例 p 合格。随机配对时层间缺陷独立。理想筛选能把好片全部配对。相邻界面成功率 b 彼此独立，无返工。',
      preset:'提高层数，比较筛选收益',apply:s=>{s.n=6;s.die=85;s.bond=99},
      render:({n,die,bond})=>{
        const join=(bond/100)**(n-1),a=p=>p**n*join,c=p=>p*join,p=die/100
        return {
          plot:plot({xt:['60','70','80','90','100'],yt:['1000','750','500','250','0'],
            curves:[u=>a(.6+.4*u),u=>c(.6+.4*u)],dots:[[(die-60)/40,a(p),'teal'],[(die-60)/40,c(p)]],
            label:'随机配对和理想筛选每千组预计分别产出 '+fmt(1000*a(p),1)+' 和 '+fmt(1000*c(p),1)+' 组'}),
          readings:stat('不筛选',fmt(1000*a(p),1)+' 组')+stat('先筛良片',fmt(1000*c(p),1)+' 组')+stat('全部界面通过',percent(join)),
          note:n+' 层共有 <b>'+(n-1)+' 个键合界面</b>。筛选可以避免好片与坏片一起报废，却不能消除键合失效。把单层良率调至 100%，两条曲线在右端相交。'
        }
      }
    }
  }
}

;
'use strict'
// Each exercise returns its own transfer curve or measurement. All units below
// match the controls. The axis helper maps data to the existing SVG viewport.
window.makeApplied=({fmt,stat,plot})=>{
 const val=(x,u='',n=2)=>fmt(x,n)+(u?' '+u:'')
 const p=(key,label,min,max,step,v,u)=>[key,label,min,max,step,v,typeof u==='function'?u:x=>val(x,u,4)]
 const ticks=(a,b)=>Array.from({length:5},(_,i)=>fmt(a+(b-a)*i/4,3))
 const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
 const sin=x=>Math.sin(2*Math.PI*x)
 function draw(title,[l,r],[b,t],lines,stats,note,dots=[]){
   const y=a=>(a-b)/(t-b)
   return {plot:plot({label:title,xt:ticks(l,r),yt:ticks(t,b),
     curves:lines.map(f=>u=>y(f(l+(r-l)*u))),
     dots:dots.map(([a,v])=>[(a-l)/(r-l),y(v),'teal'])}),
     readings:stats.map(([k,v])=>stat(k,v)).join(''),note}
 }
 function lab(group,title,question,cfg,chartTitle,legends,x,y,formula,model,preset,values,calc){
   return {group,title,question,cfg,chartTitle,legends,x,y,formula,model,preset,
    apply:s=>Object.assign(s,values),render:s=>calc(s,(...args)=>draw(chartTitle,...args))}
 }
 const analog='模拟电路',board='工程测试',eda='EDA 与版图',devices='半导体器件',metrology='材料表征'
 return {
  tia:lab(analog,'光电流与跨阻读出','反馈电阻加倍后，还能测到多大的光电流？',
   [p('i','光电流',0,40,0.5,12,'µA'),p('r','反馈电阻',10,200,5,50,'kΩ'),p('dark','暗电流',0,2,.05,.2,'µA')],
   '单电源跨阻放大器',['实际输出','无暗电流'],'光电流 (µA)','输出电压 (V)',
   'Vout = 2.5 V − (I光 + I暗) Rf','电流流入反相端，同相端为 2.5 V。输出下限为 0.1 V。虚线为不计暗电流和限幅的理论值。',
   '让输出触及下限',{i:20,r:150,dark:1},({i,r,dark},g)=>{
    const f=x=>2.5-x*r/1000,h=x=>Math.max(.1,f(x+dark)),max=2400/r-dark
    return g([0,40],[0,3],[h,f],[['输出电压',val(h(i),'V',3)],['可测上限',val(max,'µA')],['零点偏移',val(r*dark,'mV')]],
     i>max?'输出已限幅。减小反馈电阻或降低入射光强，观察绿色工作点何时离开平台。':'暗电流与信号相加。遮光测量零点后可以扣除固定偏移，但无法从已削顶的波形还原信号。',[[i,h(i)]])
   }),
  psrr:lab(analog,'电源纹波与抑制比','多大的供电纹波会吃掉一个 ADC 码宽？',
   [p('r','电源纹波峰峰值',5,100,5,40,'mV'),p('a','电源抑制比',20,80,2,60,'dB'),p('n','ADC 位数',8,16,1,12,'bit')],
   '纹波耦合到转换器输入端',['纹波幅度','一个码宽'],'电源抑制比 (dB)','峰峰值 / LSB (dB)',
   'V耦合 = V纹波 × 10^(−PSRR/20)','满量程 2.048 V，以当前纹波频率下的等效电压抑制比计算。纵轴 0 dB 对应一个码宽。忽略采样混叠。',
   '提高分辨率至 16 位',{r:50,a:50,n:16},({r,a,n},g)=>{
    const lsb=2048/2**n,req=20*Math.log10(r/lsb),v=r*10**(-a/20)
    return g([20,80],[-96,64],[x=>req-x,()=>0],[['耦合纹波',val(1000*v,'µV')],['占用码宽',val(v/lsb,'LSB',3)],['所需抑制比',val(req,'dB')]],
     '绿点在零线以上时，纹波峰峰值超过一个码宽。位数每加一位，相同纹波预算要求抑制比再提高约 6 dB。',[[a,req-a]])
   }),
  ladder:lab(analog,'二进制 DAC 与主进位','为什么从 0111 到 1000 可能出现反向台阶？',
   [p('code','输入码',0,15,1,8,x=>x.toString(2).padStart(4,'0')),p('v','参考电压',1,4,.1,3.2,'V'),p('err','最高位权重误差',-25,10,1,-5,'%')],
   '四位 DAC 的传输台阶',['实际输出','理想输出'],'输入码 (十进制)','输出电压 (V)',
   'Vout = Vref × [D + 8 b₃ ε] / 16','把梯形网络的非理想性集中到最高位的等效权重误差 ε。其余三位理想，输出无负载。绿点标记当前码。',
   '让主进位出现回退',{code:8,v:3.2,err:-20},({code,v,err},g)=>{
    const q=v/16,f=x=>q*(Math.floor(x)+(x>=8 ? .08*err : 0)),d=1+.08*err
    return g([0,16],[0,v],[x=>f(Math.min(15,x)),x=>q*Math.min(15,Math.floor(x))],[['当前输出',val(f(code),'V',3)],['主进位步长',val(d,'LSB')],['主进位 DNL',val(d-1,'LSB')]],
     '从 7 到 8 时，最高位权重需要抵消低三位撤掉的 7 LSB。当前步长'+(d<0?'为负，输出失去单调性。':d===0?'为零，相邻两码输出相同。':'为正。继续减小最高位权重，观察台阶的方向。'),[[code,f(code)]])
   }),
  bridge:lab(board,'电桥的差模与共模','输入只有几毫伏，为什么输出仍会触顶？',
   [p('d','差模电压',-20,20,.5,10,'mV'),p('cm','共模电压',.5,2.5,.05,1.65,'V'),p('gain','差分增益',10,200,5,100,'倍')],
   '差分前端的量程',['实际输出','理想输出'],'差模电压 (mV)','输出电压 (V)',
   'VA,B = Vcm ± Vd / 2','输出参考 1.65 V，范围 0.1 至 3.2 V。以固定 60 dB 共模抑制比折算正向输入误差，假设共模电压在允许范围内。',
   '观察正向削顶',{d:10,cm:1.65,gain:160},({d,cm,gain},g)=>{
    const f=x=>1.65+gain*x/1000,out=x=>clamp(f(x+cm),.1,3.2)
    return g([-20,20],[0,3.4],[out,f],[['A 端',val(cm+d/2000,'V',4)],['B 端',val(cm-d/2000,'V',4)],['输出',val(out(d),'V',4)]],
    '将差模设为零。当前共模折算为 '+val(cm,'mV')+' 的输入误差，也会被差分增益放大。对比两条线，区分零点偏移与削顶。',[[d,out(d)]])
   }),
  muxsettle:lab(board,'多路采样的通道残留','切换通道后，第一笔读数要等多久才能使用？',
   [p('t','采样时刻',0,60,.5,10,'ns'),p('r','源电阻',200,2000,50,800,'Ω'),p('last','上个通道电压',0,2,.1,2,'V')],
   '上个通道留下的采样误差',['残留误差','半个码宽'],'切换后时间 (ns)','误差相对 1 LSB (dB)',
   'e(t) = |ΔV| exp(−t / RC)','12 位 ADC，满量程 2 V，当前通道为 0 V，电容 2 pF。纵轴按 20 log₁₀ 换算，低于 −80 dB 的值显示为下限。',
   '对比一次满量程切换',{last:2,t:5,r:1500},({t,r,last},g)=>{
    const tau=.002*r,e=x=>last*2048*Math.exp(-x/tau),log=x=>20*Math.log10(Math.max(.0001,e(x))),min=tau*Math.log(Math.max(1,last*4096))
    return g([0,60],[-80,80],[log,()=>20*Math.log10(.5)],[['时间常数',val(tau,'ns')],['残留',val(e(t),'LSB',3)],['所需时间',val(min,'ns')]],
    (t>=min?'已达到':'尚未达到')+'半个码宽的建立要求。缩小相邻通道电压差，观察最短等待时间如何改变。',[[t,log(t)]])
   }),
  eye:lab(board,'眼图与采样裕量','边沿展宽和时序抖动分别怎样压缩眼口？',
   [p('rise','完整边沿时长',.08,.8,.02,.28,'UI'),p('jitter','单侧抖动界限',0,.35,.01,.08,'UI'),p('phase','采样相位',0,1,.01,.5,'UI')],
   '最晚建立与最早离开的包络',['高电平下界','低电平上界','判决门限'],'单个码元内的相位 (UI)','归一化电压',
   'W眼 = max(0, 1 − 2J)','以一个码元周期为 1 UI。用线性边沿和有界抖动构造包络，按 50% 门限计算眼宽，不含衰减与电压噪声。',
   '观察采样点靠近边沿',{rise:.6,jitter:.24,phase:.2},({rise,jitter,phase},g)=>{
    const h=x=>clamp(.5+(Math.min(x,1-x)-jitter)/rise,0,1)
    return g([0,1],[0,1],[h,x=>1-h(x),()=>.5],[['水平眼宽',val(1-2*jitter,'UI')],['垂直眼高',val(Math.max(0,2*h(phase)-1))],['时间裕量',val(Math.min(phase,1-phase)-jitter,'UI')]],
     '两点标出选定相位的上下包络。时间裕量为负时，不同码型的电平范围重叠。把采样移回码元中心再比较。',[[phase,h(phase)],[phase,1-h(phase)]])
   }),
  repeat:lab(board,'重复测量与系统偏差','多测几次，能消除仪表的固定偏差吗？',
   [p('n','重复次数',1,65,1,8,'次'),p('bias','零点偏差',0,5,.1,1,'mV'),p('sd','单次标准差',.5,8,.5,4,'mV')],
   '均值的均方根误差',['总误差','随机分量','偏差下限'],'测量次数','均方根误差 (mV)',
   'RMSE = √(b² + σ² / N)','各次随机误差独立、零均值，仪表固定偏差为 b。曲线是统计模型给出的预期误差，横坐标取整数。',
   '观察 64 次平均的极限',{n:64,bias:3,sd:4},({n,bias,sd},g)=>{
    const se=x=>sd/Math.sqrt(Math.round(x)),f=x=>Math.hypot(bias,se(x))
    return g([1,65],[0,10],[f,se,()=>bias],[['标准误差',val(se(n),'mV')],['总误差',val(f(n),'mV')],['偏差占均方',val(100*(bias/f(n))**2,'%')]],
    '将重复次数增加到原来的四倍，均值的随机标准差减半。若要降低固定偏差，需引入已知参考值做校准。',[[n,f(n)]])
   }),
  vias:lab(eda,'反相器的漏接与错接','漏掉一个输出过孔，静态逻辑电平会怎样变化？',
   [p('fault','提取结果',0,3,1,0,i=>['连接完整','上拉开路','下拉开路','输出短到地'][i]),p('vin','输入电压',0,1.2,.01,.15,'V'),p('load','下拉负载',10,200,5,100,'kΩ')],
   '参考网表与提取网表',['提取结果','参考反相器'],'输入电压 (V)','输出电压 (V)',
   'Vout = 1.2 V × Gp / (Gp + Gn + GL)','上下拉用平滑开关等效，满导通电阻 1 kΩ。输出接下拉负载，短路用 10 Ω 示意。此实验用电平帮助定位连接差异，不能替代 LVS。',
   '断开下拉管的过孔',{fault:2,vin:1.2,load:100},({fault,vin,load},g)=>{
    const node=(v,k)=>{
     const n=1/(1+Math.exp((.6-v)*20)),gp=k===1?0:1-n,gn=k===2?0:n
     return 1.2*gp/(gp+gn+1/load+(k===3?100:0))
    },f=v=>node(v,fault),ref=v=>node(v,0)
    return g([0,1.2],[0,1.2],[f,ref],[['当前输出',val(f(vin),'V',3)],['低输入偏差',val(f(0)-ref(0),'V',3)],['高输入偏差',val(f(1.2)-ref(1.2),'V',3)]],
     '检查整个输入范围。下拉开路时，外部负载仍能把输出拉低，只测两个端点可能漏掉故障。',[[vin,f(vin)]])
   }),
  fitclip:lab(eda,'小信号模型的适用范围','幅频响应一致，阶跃波形就会一致吗？',
   [p('amp','输入阶跃',.05,.8,.05,.15,'V'),p('gain','模型增益',2,10,1,5,'倍'),p('sr','输出压摆率',.2,5,.1,2,'V/µs')],
   '线性模型与非线性限制',['受限输出','线性模型'],'时间 (µs)','输出电压 (V)',
   'dV/dt = min[(A Vin − V) / τ, SR]','时间常数 0.5 µs，最大输出 2 V。先按限速爬升，再进入指数建立区。未建模过载后的恢复。',
   '触发限速和限幅',{amp:.5,gain:6,sr:1},({amp,gain,sr},g)=>{
    const a=amp*gain,t=Math.max(0,a/sr-.5),f=x=>a*(1-Math.exp(-2*x))
    const y=x=>Math.min(2,x<t?sr*x:a-(a-t*sr)*Math.exp(-2*(x-t)))
    return g([0,5],[0,Math.max(2.4,a)],[y,f],[['目标电平',val(a,'V')],['5 µs 输出',val(y(5),'V',3)],['初始斜率',val(Math.min(2*a,sr),'V/µs')]],
     '降低输入幅度，直到两条曲线重合。保持增益不变，把限速和输出范围分别记为模型的边界。')
   }),
  drcgap:lab(eda,'版图间距与边界检查','两根线分别加宽后，哪一段会违反间距规则？',
   [p('gap','原始间距',80,240,5,150,'nm'),p('bulge','单边局部外扩',0,60,5,20,'nm'),p('rule','最小间距',60,160,5,100,'nm')],
   '沿两条平行金属线测距',['实际净距','规则下限'],'沿线位置 (µm)','两线边缘间距 (nm)',
   'S局部 = S原始 − 2Δ','在 2 至 5 µm 之间，两条金属线各向中间外扩 Δ。负间距代表发生重叠。参数仅用于理解几何规则。',
   '在中段触发间距违例',{gap:140,bulge:30,rule:100},({gap,bulge,rule},g)=>{
    const min=gap-2*bulge,len=gap<rule?8:min<rule?3:0
    return g([0,8],[-40,280],[x=>x>=2&&x<=5?min:gap,()=>rule],[['最窄间距',val(min,'nm')],['规则裕量',val(min-rule,'nm')],['违例长度',val(len,'µm')]],
     len?'先定位低于虚线的区间。若要保留线宽，至少把两根线的中心距增加 '+val(rule-min,'nm')+'。':'全段间距达标。再调大局部外扩量，找出恰好碰到阈值的位置。')
   }),
  pipeline:lab(eda,'流水线分割与吞吐率','在哪一级插入寄存器才能提高吞吐率？',
   [p('split','前级逻辑占比',10,90,5,30,'%'),p('reg','寄存器开销',20,200,10,100,'ps'),p('n','连续指令',1,32,1,8,'条')],
   '执行同一批指令的总时间',['两级流水线','单级基准'],'前级分到的逻辑延时 (%)','总时间 (ns)',
   'T两级 = (N + 1) × [max(t₁, t₂) + treg]','组合逻辑总延时 800 ps。每级计入相同的时钟到输出和建立时间。忽略相关、停顿和时钟偏差。',
   '对比均衡分级',{split:50,reg:80,n:32},({split,reg,n},g)=>{
    const cycle=x=>8*Math.max(x,100-x)+reg,time=x=>(n+1)*cycle(x)/1000,base=n*(800+reg)/1000
    return g([0,100],[0,Math.ceil((n+1)*(800+reg)/1000)],[time,()=>base],[['周期',val(cycle(split),'ps')],['最高频率',val(1000/cycle(split),'GHz')],['批次加速',val(base/time(split),'倍')]],
     '分割点越接近中间，最长一级就越短。只执行一条指令时，首条结果必须经历两个时钟周期。',[[split,time(split)]])
   }),
  stub:lab(eda,'传输线的往返反射','什么时候能在源端看到负载发回的台阶？',
   [p('len','走线长度',3,45,1,15,'cm'),p('load','终端电阻',0,200,5,100,'Ω'),p('tr','边沿时长',.1,10,.1,1,'ns')],
   '源端与负载端的电压',['源端','负载端'],'时间 (ns)','电压 (V)',
   'ΓL = (RL − Z₀) / (RL + Z₀)','1 V 阶跃经 50 Ω 源电阻驱动无损 50 Ω 线，传播速度 15 cm/ns。源端匹配，首次返回的波被吸收。',
   '观察短路负反射',{len:30,load:0,tr:.5},({len,load,tr},g)=>{
    const t=len/15,r=(load-50)/(load+50),step=x=>.5*clamp(x/tr,0,1)
    return g([0,16],[0,1],[x=>step(x)+r*step(x-2*t),x=>(1+r)*step(x-t)],[['往返时间',val(2*t,'ns')],['反射系数',fmt(r,3)],['最终电压',val(.5*(1+r),'V',3)]],
     '边沿持续时间与往返时间的比值为 '+fmt(tr/(2*t))+'。让终端回到 50 Ω，观察源端的第二个台阶如何消失。')
   }),
  solar:lab(devices,'光伏电池的最大功率点','短路电流最大时，负载拿到了多少功率？',
   [p('j','光生电流',1,30,1,20,'mA'),p('v','端电压',0,.8,.005,.4,'V'),p('n','理想因子',1,1.6,.05,1.2,'')],
   '端电压与对外供电功率',['负载功率','最大功率'],'端电压 (V)','输出功率 (mW)',
   'P = V [Iph − I₀ (exp(V / nVt) − 1)]','热电压 25.85 mV，反向饱和电流 1 nA，忽略并串联寄生。超过开路电压时，对外供电功率按零显示。',
   '对比短路状态',{v:0,j:25,n:1.2},({j,v,n},g)=>{
    const a=.02585*n,voc=a*Math.log1p(j*1e6),power=x=>x*Math.max(0,j-1e-6*Math.expm1(x/a))
    let l=0,h=voc
    for(let i=0;i<36;i++){const m=(l+h)/2;if((1+m/a)*Math.exp(m/a)>j*1e6+1)h=m;else l=m}
    return g([0,.8],[0,Math.ceil(power(l)*1.15)],[power,()=>power(l)],[['开路电压',val(voc,'V',3)],['最佳电压',val(l,'V',3)],['当前功率',val(power(v),'mW',3)]],
     '短路和开路时输出功率都为零。将绿点移到曲线与虚线相切的位置，当前光照下可得到约 '+val(power(l),'mW')+'。',[[v,power(v)]])
   }),
  pixel:lab(devices,'像素积分与满阱容量','相同的光，为什么小电容像素先饱和？',
   [p('i','光电流',.1,10,.1,2,'pA'),p('c','读出电容',2,30,1,10,'fF'),p('t','曝光时间',.1,20,.1,4,'ms')],
   '复位后的积分电压变化',['实际摆幅','未限幅积分'],'曝光时间 (ms)','电压变化 (V)',
   'ΔV = I光 t / C','恒定光电流，可用电压摆幅 1 V。以电容所能容纳的电荷估计满阱容量，忽略暗电流和复位噪声。',
   '让亮部饱和',{i:4,c:5,t:4},({i,c,t},g)=>{
    const f=x=>i*x/c,y=x=>Math.min(1,f(x))
    return g([0,20],[0,1.2],[y,f],[['电压变化',val(y(t),'V',3)],['饱和时间',val(c/i,'ms')],['满阱电子数',fmt(c/1.602176634*10)+' k']],
     '电容每增大一倍，单位光生电荷产生的摆幅减半。比较同一曝光时刻的绿点，并观察饱和时间。',[[t,y(t)]])
   }),
  moscv:lab(devices,'MOS 电容的高低频 C–V','反型层能否跟上交流测量？',
   [p('vg','栅极偏压',-2,2,.05,1.2,'V'),p('tox','氧化层厚度',2,20,1,8,'nm'),p('wd','最大耗尽宽度',40,300,10,100,'nm')],
   'p 型衬底的电容变化',['高频','准静态'],'栅极电压 (V)','电容密度 (fF/µm²)',
   '1 / Cmin = 1 / Cox + 1 / Cdep,max','示意模型固定平带电压 −0.5 V、反型起点 0.7 V。耗尽宽度按偏压平方根增长，准静态反型电容平滑恢复。忽略界面态与深耗尽。',
   '加厚氧化层',{vg:1.5,tox:18,wd:100},({vg,tox,wd},g)=>{
    const ox=34.53/tox,h=x=>1/(1/ox+wd*Math.sqrt(clamp((x+.5)/1.2,0,1))/103.59)
    const q=x=>h(x)+(ox-h(x))*(1-Math.exp(-Math.max(0,x-.7)*5))
    return g([-2,2],[0,Math.ceil(1.08*ox)],[h,q],[['偏置区',vg<-.5?'积累':vg<.7?'耗尽':'反型'],['高频 / Cox',fmt(h(vg)/ox,3)],['准静态 / Cox',fmt(q(vg)/ox,3)]],
    '在反型区，若少数载流子来不及响应小信号，测得的电容受耗尽层串联限制。减小耗尽宽度，比较两条曲线的间距。',[[vg,h(vg)],[vg,q(vg)]])
   }),
  mismatch:lab(devices,'晶体管面积与阈值失配','面积增至四倍，失配分布会缩窄多少？',
   [p('a','单管面积',.25,8,.25,1,'µm²'),p('av','失配系数',1,6,.5,3,'mV·µm'),p('lim','允许偏差',1,12,.5,4,'mV')],
   '匹配对的阈值电压差',['当前面积','1 µm² 基准'],'阈值差 (mV)','概率密度 (1/mV)',
   'σ(ΔVth) = Aᵥ / √(WL)','系数按器件对定义，局部随机失配服从零均值正态分布。横轴只显示中心区间。未考虑温度漂移、版图梯度等系统因素。',
   '把面积增加到四倍',{a:4,av:3,lim:4},({a,av,lim},g)=>{
    const sd=av/Math.sqrt(a),pdf=s=>x=>Math.exp(-.5*(x/s)**2)/(Math.sqrt(2*Math.PI)*s),f=pdf(sd)
    let prob=0
    for(let k=0;k<256;k++)prob+=f(lim*(k+.5)/256)*lim/128
    return g([-12,12],[0,Math.max(f(0),pdf(av)(0))*1.12],[f,pdf(av)],[['标准差',val(sd,'mV',3)],['允许范围',fmt(lim/sd)+' σ'],['范围内比例',val(Math.min(100,prob*100),'%')]],
     '两个绿点之间的曲线下面积给出达标比例。加大面积能改善随机失配，无法消除整片器件共同的偏移。',[[-lim,f(lim)],[lim,f(lim)]])
   }),
  pixelsize:lab(metrology,'扫描步距与线宽读数','台阶高度没变，为什么两次测得的宽度不同？',
   [p('w','凸台宽度',10,120,1,45,'nm'),p('dx','采样步距',2,20,1,10,'nm'),p('phase','网格平移',0,100,5,0,'%')],
   '采样网格上的台阶轮廓',['像素重建','真实轮廓'],'横向距离 (nm)','台阶高度 (nm)',
   'W估计 = 命中像素数 × 步距','矩形凸台高 10 nm。只按像素中心判断，左端点计入，右端点不计入。平移量按一步的百分比给出，暂不计入针尖形状。',
   '平移半个像素',{w:45,dx:10,phase:50},({w,dx,phase},g)=>{
    const a=dx*phase/100,b=x=>x>=0&&x<w?10:0
    const width=Math.max(0,Math.ceil((w-a)/dx)-Math.ceil(-a/dx))*dx
    return g([-20,140],[0,12],[x=>b(a+dx*Math.round((x-a)/dx)),b],[['测得宽度',val(width,'nm')],['横向偏差',val(width-w,'nm')],['相对偏差',val(100*(width/w-1),'%')]],
    '将网格平移一个步距，观察像素数跳变。若凸台比步距还窄，某些位置可能完全采不到。')
   }),
  gaintrade:lab(analog,'同带宽下的增益比较','两篇文章报告的带宽，是否在同一增益下测得？',
   [p('a','设计 A 的增益',1,50,1,10,'倍'),p('b','设计 B 的增益',1,50,1,5,'倍'),p('gb','B 的增益带宽积',5,50,1,15,'MHz')],
   '两条归一化幅频曲线',['设计 A','设计 B'],'频率 (MHz)','相对直流增益 (dB)',
   'f₋₃dB ≈ GBW / G','单极点电压反馈模型，A 的增益带宽积固定为 20 MHz。横轴随较大的截止频率调整，绿点为各自半功率点。',
   '统一两组闭环增益',{a:10,b:10,gb:15},({a,b,gb},g)=>{
    const fa=20/a,fb=gb/b,f=c=>x=>-10*Math.log10(1+(x/c)**2)
    return g([0,2*Math.max(fa,fb)],[-12,0],[f(fa),f(fb)],[['A 带宽',val(fa,'MHz')],['B 带宽',val(fb,'MHz')],['B / A',val(fb/fa,'倍')]],
     '先比较作者报告的原始带宽，再把两组增益调到相同。记录比较结论是否反转，并写出单极点假设。',[[fa,f(fa)(fa)],[fb,f(fb)(fb)]])
   }),
  drive:lab(analog,'反馈网络与负载能力','为什么示波器接 50 Ω 和高阻端得到不同的峰值？',
   [p('r','负载电阻',50,1000,10,200,'Ω'),p('gain','反相增益绝对值',1,10,1,6,'倍'),p('ilim','输出电流上限',5,30,1,10,'mA')],
   '负载限制下的反相输出',['实际波形','理想增益'],'时间 (ms)','输出 (V)',
   '|V峰值| ≤ min(3 V, Imax RL)','输入为 1 kHz、0.5 V 峰值的正弦。输出摆幅上限 ±3 V，忽略反馈电阻上的电流和动态带宽限制。',
   '换成 50 Ω 终端',{r:50,gain:6,ilim:10},({r,gain,ilim},g)=>{
    const cap=Math.min(3,ilim*r/1000),peak=gain/2,f=x=>-peak*sin(x)
    return g([0,2],[-5,5],[x=>clamp(f(x),-cap,cap),f],[['目标峰值',val(peak,'V')],['受限峰值',val(Math.min(peak,cap),'V')],['负载峰流',val(1000*Math.min(peak,cap)/r,'mA')]],
     peak<=cap?'当前条件下未削顶。试着减小负载电阻，记录在哪个阻值开始出现平顶。':cap<3?'输出电流先达到上限。仅用反馈电阻比推算幅度会高估负载上的摆幅。':'输出摆幅先达到上限。降低增益或减小输入幅度后再检查。')
   }),
  leakage:lab(analog,'频谱图的窗函数对照','同一段数据换窗，旁瓣下降会损失什么？',
   [p('off','偏离整周期',0,1,.05,.35,'格'),p('n','记录长度',64,256,64,64,'点'),p('bin','观察偏移',1,8,1,3,'格')],
   '同一正弦的局部频谱',['矩形窗','周期 Hann 窗'],'偏离参考频点的格数','归一化幅度 (dB)',
   'Δf = fs / N　·　δ = fin / Δf − k','采样率 64 kS/s，参考频点 10 kHz。用单边复指数隔离正频率分量，连续绘出归一化窗频响。整数横坐标对应实际频谱采样，底限 −90 dB。',
   '切换到相干采样',{off:0,n:64,bin:2},({off,n,bin},g)=>{
    const dir=x=>Math.abs(x)<1e-10?1:Math.sin(Math.PI*x)/(n*Math.tan(Math.PI*x/n))
    // Strip the common phase exp(-jπx). The rectangular sum also has imag = sin(πx)/N.
    const db=x=>20*Math.log10(Math.max(10**(-4.5),Math.abs(x)))
    const box=x=>db(Math.hypot(dir(x-off),Math.sin(Math.PI*(x-off))/n))
    const hann=x=>db(dir(x-off)+.5*(dir(x-off-1)+dir(x-off+1)))
    return g([-8,8],[-90,0],[box,hann],[['输入频率',val(10+off*64/n,'kHz',4)],['矩形窗',val(box(bin),'dB',1)],['Hann 窗',val(hann(bin),'dB',1)]],
    '比较同一偏移处的绿点。Hann 窗降低远端旁瓣，同时加宽主瓣。记录加窗和幅度归一化方式，再判断噪声变化。',[[bin,box(bin)],[bin,hann(bin)]])
   }),
  walden:lab(analog,'ADC 的单位转换能耗','采样率更高、功耗更大，单位转换能耗一定更差吗？',
   [p('fs','采样率',10,500,10,100,'MS/s'),p('p','总功耗',1,40,.5,10,'mW'),p('n','有效位数',6,14,.25,10,'bit')],
   '统一口径比较 Walden 指标',['待比较方案','100 fJ/步'],'有效位数 (bit)','能耗相对 1 fJ/步 (dB)',
   'FoM = P / (fs × 2ᴱᴺᴼᴮ)','按满奈奎斯特带宽口径计算。纵轴取能耗比的 10 log₁₀。比较实测论文时还应核实输入频率、有效带宽和功耗范围。',
   '只提高一位有效位数',{fs:100,p:10,n:11},({fs,p,n},g)=>{
    const e=x=>1e6*p/fs/2**x,y=x=>10*Math.log10(e(x))
    return g([6,14],[-12,52],[y,()=>20],[['每次转换',val(1000*p/fs,'pJ')],['每步能耗',val(e(n),'fJ',2)],['相对基准',val(e(n)/100,'倍',3)]],
     '两条线的交点对应相同的单位转换能耗。固定采样率与功耗，ENOB 每增加一位，每步能耗减半。',[[n,y(n)]])
   }),
  rare:lab(board,'零次错码与置信上限','连续采样均无错码，能保证错误率为零吗？',
   [p('n','样本数的十进制指数',2,9,1,5,x=>'10^'+x),p('conf','单侧置信水平',90,99,1,95,'%'),p('target','目标错误率指数',3,8,1,6,x=>'10^−'+x)],
   '零错码时的统计上界',['错误率上界','目标错误率'],'样本数的 log₁₀','错误率的 log₁₀',
   'p上界 = 1 − (1 − C)^(1/N)','假设样本独立且错码概率不变，观测到零次错误。上界由二项分布精确求得。突发或相关错码不适用。',
   '采集一千万个样本',{n:7,conf:95,target:6},({n,conf,target},g)=>{
    const a=Math.log1p(-conf/100),prob=x=>-Math.expm1(a/10**x),y=x=>Math.log10(prob(x)),need=Math.ceil(a/Math.log1p(-(10**(-target))))
    return g([2,10],[-10,-1],[y,()=>-target],[['错码率上界',prob(n).toExponential(2)],['最少样本数',String(need)],['达到目标',10**n>=need?'是':'否']],
     '零次错误只给出上限。提高置信水平后需要更多观测。写精读笔记时，同时报告测试时长、样本量和计错方式。',[[n,y(n)]])
   })
 }
}

;
// Self-contained, offline experiments. All physical quantities in the model use SI units.
(() => {
  'use strict';
  const tau = 2 * Math.PI;
  const fmt = (n, digits = 2) => String(+n.toFixed(digits));
  const hz = f => f >= 1e6 ? fmt(f/1e6, 3)+' MHz' : f >= 1000 ? fmt(f/1000, 3)+' kHz' : fmt(f)+' Hz';
  const db = (f, fc) => -10 * Math.log10(1 + (f/fc)**2);
  const fcOf = s => 1e6 / (tau * s.r * s.c); // R in kΩ, C in nF
  const defs = {
    rc: [
      ['r', '电阻 R', 1, 100, 1, 10, v => v+' kΩ'],
      ['c', '电容 C', 1, 100, 1, 10, v => v+' nF'],
      ['f', '输入频率 f', 0, 6, 0.001, 3, v => hz(10**v)]
    ],
    adc: [
      ['n', '量化位数 N', 2, 12, 1, 4, v => v+' bit'],
      ['fin', '信号频率 f', 500, 3000, 100, 1000, hz],
      ['fs', '采样率 fₛ', 500, 24000, 50, 8000, v => fmt(v/1000)+' kS/s']
    ]
  };
  const controls = cfg => cfg.map(([k,name,min,max,step,v]) =>
    `<label class="ld-control"><span>${name}</span><output data-value="${k}"></output>
    <input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-key="${k}" aria-label="${name}"></label>`
  ).join('');
  const schematic = `<svg class="ld-circuit" viewBox="0 0 276 106" role="img" aria-label="输入端串联电阻 R，输出节点经电容 C 接地，输出取电容两端电压">
    <g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      <path d="M22 35H70l5-8 9 16 9-16 9 16 9-16 9 16 5-8H254M178 35V60M162 60H194M162 67H194M178 67V84M166 84H190M171 90H185M175 96H181"/>
      <circle cx="18" cy="35" r="4"/><circle cx="258" cy="35" r="4"/><circle cx="178" cy="35" fill="currentColor" r="2.7"/>
    </g><g fill="currentColor" text-anchor="middle" font-size="15" font-weight="600">
      <text x="22" y="58">Vin</text><text x="97" y="18">R</text><text x="211" y="69">C</text><text x="252" y="58">Vout</text>
    </g></svg>`;
  // Keep the text out of the scaled SVG so small screens retain readable axes.
  const W = 720, H = 270;
  const pts = (x,y) => fmt(W*x)+','+fmt(H*y);
  const trace = (d,cls) => `<path class="${cls}" d="${d}" fill="none" vector-effect="non-scaling-stroke"/>`;
  const dot = (x,y,cls) => `<i class="ld-dot ${cls}" style="left:${100*x}%;top:${100*y}%"></i>`;
  function chart(xt, yt, lines, dots, label) {
    let grid = '', marks = '';
    const ticks = (names, x) => names.forEach((v,i) => {
      const r = i/(names.length - 1);
      grid += x ? 'M'+pts(r,0)+'V'+H : 'M'+pts(0,r)+'H'+W;
      marks += `<span class="ld-${x?'x':'y'}tick" style="${x?'left':'top'}:${r*100}%">${v}</span>`;
    });
    ticks(xt, true); ticks(yt, false);
    return `<div class="ld-plot" role="img" aria-label="${label}">
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
        ${trace(grid,'ld-grid')}${lines}
      </svg>${marks}${dots}</div>`;
  }
  const stat = (title, value) => `<div><span>${title}</span><strong>${value}</strong></div>`;
  function lowpass(s) {
    const fc = fcOf(s), f = 10**s.f, gain = db(f,fc);
    const depth = Math.max(40, Math.ceil(-db(1e6,fc)/20)*20);
    const x = s.f/6, xc = Math.log10(fc)/6, y = -gain/depth, yc = -db(fc,fc)/depth;
    let line = '';
    for (let i=0; i<=320; i++) {
      let r = i/320;
      line += (i?'L':'M') + pts(r, -db(10**(6*r),fc)/depth);
    }
    const bg = `<path d="${line}V${H}H0Z" fill="#1b59d4" fill-opacity=".06"/>`;
    const path = bg + trace(line,'ld-line') +
      trace('M'+pts(xc,1)+'V'+fmt(H*yc)+'H0','ld-cut') +
      trace('M'+pts(x,1)+'V'+fmt(H*y),'ld-guide');
    let readings = stat('截止频率 f<sub>c</sub>',hz(fc)) + stat('截止点增益','−3.01 dB') + stat('当前增益',gain.toFixed(2).replace('-0.00','0.00')+' dB');
    return {
      plot: chart(['1','10','100','1k','10k','100k','1M'],[0,1,2,3,4].map(i=>-depth*i/4),path,
        dot(xc,yc,'ld-teal')+dot(x,y,'ld-orange'),
        `频率从 1 Hz 到 1 MHz 的幅频响应。截止频率 ${hz(fc)}，当前增益 ${fmt(gain)} dB。`),
      readings,
      note: `在 ${hz(f)} 时，输出幅度是输入的 <b>${fmt(100 * 10**(gain/20), 2)}%</b>。`+
        (Math.abs(Math.log10(f/fc)) < 0.00055 ? '此时接近截止点，输出幅度约为输入的 1/√2。' :
        '把电阻或电容增大一倍，观察截止频率如何变化。')
    };
  }
  function quantize(s) {
    const levels = 2**s.n, step = 3.3/levels;
    const voltage = x => 1.65 + 1.4*Math.sin(2*tau*x + Math.PI/6);
    const samples = 2*s.fs/s.fin; // plot covers exactly two input cycles
    const alias = Math.abs(s.fin - Math.round(s.fin/s.fs)*s.fs);
    let sine = '', stairs = '', dots = '';
    for (let i=0; i<=360; i++) {
      let x = i/360;
      sine += (i?'L':'M') + pts(x, 1-voltage(x)/3.3);
    }
    for (let i=0; i<=Math.floor(samples); i++) {
      const x = i/samples;
      const code = Math.min(levels-1, Math.max(0, Math.floor(voltage(x)/step)));
      const y = 1 - (code+.5)/levels;
      stairs += (i?'V'+fmt(H*y):'M'+pts(x,y))+'H'+fmt(W*Math.min((i+1)/samples,1));
      dots += dot(x,y,'ld-orange ld-sample');
    }
    const xt = [0,1,2,3,4].map(i=>fmt(500*i/s.fin, 3));
    const note = s.fs < 2*s.fin ?
      `<b>发生混叠</b>　采样率低于信号频率的两倍。样本与${alias===0?'一个直流信号':hz(alias)+' 的低频信号'}相符，原频率无法唯一确定。` :
      s.fs === 2*s.fin ? '<b>处于临界采样点</b>　每周期只有两个样本，采样相位会影响观察到的幅度。' :
      '采样率高于当前正弦频率的两倍。保持采样率不变，每增加 1 位，<b>量化步长就减半</b>。';
    return {
      plot: chart(xt,['3.30','2.75','2.20','1.65','1.10','0.55','0'],trace(sine,'ld-line')+trace(stairs,'ld-stairs'),dots,
        `输入正弦波与量化保持值，显示两个周期。每周期平均采样 ${fmt(samples/2)} 次。`),
      readings: stat('量化级数',levels+' 级') + stat('量化步长',fmt(step*1000,3)+' mV') + stat('每周期采样',fmt(samples/2)+' 次'),
      note
    };
  }

  const schemes={
    invert:`<svg class="ld-circuit" viewBox="0 0 292 160" role="img" aria-label="输入电阻连接运放反相端，输出经反馈电阻返回反相端，同相端接地">
     <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M16 72H34l4-7 7 14 7-14 7 14 7-14 4 7H127M127 48V126L205 87ZM136 72H148M136 102H148M142 96V108M205 87H276M100 72V27H141l4-7 7 14 7-14 7 14 7-14 4 7H233V87M127 102H100V130M87 130H113M91 136H109M96 142H104"/>
      <circle cx="12" cy="72" r="4"/><circle cx="280" cy="87" r="4"/></g>
     <g fill="currentColor"><circle cx="100" cy="72" r="3.3"/><circle cx="233" cy="87" r="3.3"/></g>
     <g text-anchor="middle" font-size="15"><text x="16" y="95">Vin</text><text x="52" y="51">Rin</text><text x="159" y="15">Rf</text><text x="269" y="110">Vout</text></g></svg>`,
    charging:schematic,
    highpass:`<svg class="ld-circuit" viewBox="0 0 276 116" role="img" aria-label="输入串联电容后经电阻接地。高通输出取电阻两端。">
      <g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 30H98M98 14V46M105 14V46M105 30H254M178 30V42l-7 4 14 8-14 8 14 8-14 8 7 4V95M166 95H190M171 101H185M175 107H181"/><circle cx="18" cy="30" r="4"/><circle cx="258" cy="30" r="4"/><circle cx="178" cy="30" fill="currentColor" r="2.7"/></g>
      <g text-anchor="middle" font-size="15"><text x="22" y="55">Vin</text><text x="101" y="65">C</text><text x="203" y="68">R</text><text x="252" y="55">Vout</text></g></svg>`,
    sallen:`<svg class="ld-circuit" viewBox="0 0 286 158" role="img" aria-label="输入串联两只相同电阻至跟随器同相端。电阻中点经 C1 接输出，同相端经 C2 接地。反相端直连输出。">
      <g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
        <path d="M14 68H26l4-7 7 14 7-14 7 14 7-14 4 7H96l4-7 7 14 7-14 7 14 7-14 4 7H171M171 49V111L224 80ZM178 68H188M183 63V73M178 92H188M224 80H272M171 92H161V125H236V80M78 68V24H142M142 12V36M150 12V36M150 24H250V80M145 68V91M132 91H158M132 99H158M145 99V131M133 131H157M137 137H153M141 143H149"/>
        <circle cx="10" cy="68" r="4"/><circle cx="276" cy="80" r="4"/>
      </g>
      <g fill="currentColor"><circle cx="78" cy="68" r="3"/><circle cx="145" cy="68" r="3"/><circle cx="236" cy="80" r="3"/><circle cx="250" cy="80" r="3"/></g>
      <g text-anchor="middle" font-size="15"><text x="14" y="91">Vin</text><text x="44" y="49">R</text><text x="114" y="49">R</text><text x="166" y="16">C₁</text><text x="118" y="103">C₂</text><text x="265" y="104">Vout</text></g>
    </svg>`
  }
  function plot({xt,yt,curves,dots=[],label}) {
    const lines=curves.map((fn,i)=>{
      let path=''
      for(let j=0;j<=1024;j++){
        const u=j/1024, y=fn(u)
        path+=(j?'L':'M')+pts(u,Math.min(3,Math.max(-2,1-y)))
      }
      return trace(path,['ld-line','ld-contrast','ld-alt'][i])
    }).join('')
    const circles=dots.filter(([x,y])=>x>=0&&x<=1&&y>=0&&y<=1).map(([x,y,c])=>dot(x,1-y,c==='teal'?'ld-teal':'ld-orange')).join('')
    return chart(xt,yt,lines,circles,label)
  }
  const api={hz,fmt,stat,plot}
  const demos={
    rc:{group:'滤波器设计',title:'RC 低通滤波器',question:'电阻加倍后，截止频率会怎样变化？',cfg:defs.rc,render:lowpass,
      chartTitle:'幅频响应',legends:['增益曲线','截止点','输入频率'],x:'频率 (Hz) · 对数刻度',y:'增益 (dB)',
      preset:'把输入频率调至截止点',apply:s=>{s.f=Math.log10(fcOf(s))},formula:schematic+'f<sub>c</sub> = 1 / (2πRC)'},
    ...window.makeFilters(api),
    adc:{group:'采样与转换',title:'ADC 采样与量化',question:'怎样区分采样率不足和量化误差？',cfg:defs.adc,render:quantize,
      chartTitle:'采样与量化波形',legends:['模拟输入','量化保持值'],x:'时间 (ms) · 两个信号周期',y:'电压 (V)',
      preset:'观察混叠',apply:s=>{s.fs=s.fin*(s.fs<=2*s.fin?8:1.5)},formula:'Δ = 3.3 V / 2<sup>N</sup>',
      model:'输入范围 0–3.3 V。正弦信号的中心电压为 1.65 V，峰值幅度为 1.4 V。阶梯线取各量化区间的中点，保持至下一次采样。'},
    ...window.makeSampling(api),...window.makeElectronics(api),...window.makePhysics(api),...window.makeDigital(api),...window.makeProcess(api),...window.makeBench(api),
    ...window.makeDigitalPlus(api),...window.makeRFPlus(api),...window.makeFabPlus(api),...window.makeApplied(api)
  }
  const defaults=d=>Object.fromEntries(d.cfg.map(([k,,,,,v])=>[k,v]))
  const preview=new Map()
  // Generate each card's thumbnail from the same model as its interactive chart.
  function thumb(id){
    if(!preview.has(id)){
      const d=demos[id],match=d.render(defaults(d)).plot.match(/<path class="ld-(line|contrast|stairs|alt)" d="([^"]+)"/g)||[]
      const paths=match.map((v,i)=>{
        const pts=v.split('d="')[1].slice(0,-1).split('L').filter((s,n,a)=>n%Math.max(1,Math.floor(a.length/110))===0||n===a.length-1)
        return trace(pts.join('L'),['mini-main','mini-alt','mini-third'][i])
      }).join('')
      preview.set(id,`<svg class="mini-chart" viewBox="-4 -7 728 284" preserveAspectRatio="none" aria-hidden="true"><path d="M0 67H720M0 135H720M0 203H720M180 0V270M360 0V270M540 0V270" stroke="currentColor" opacity=".14" fill="none" vector-effect="non-scaling-stroke"/>${paths}</svg>`)
    }
    return preview.get(id)
  }
  function open(el,id){
    const d=demos[id],state=defaults(d),cfg=d.cfg
    el.classList.add('labdemo')
    el.innerHTML=`<section class="ld-shell">
      <div class="ld-graph">
        <div class="ld-head"><h3>${d.chartTitle}</h3>
        <div class="ld-key">${d.legends.map((s,i)=>`<span class="${(id==='rc'?['','ld-teal','ld-orange']:['','contrast','alternate'])[i]}">${s}</span>`).join('')}</div></div>
        <div class="ld-unit">${d.y}</div><div class="ld-chart"></div>
        <div class="ld-abscissa">${d.x}</div><div class="ld-readings"></div>
        <section class="ld-saved" hidden><div class="ld-before"></div><div class="ld-settings"></div></section>
        <div class="ld-actions"><button type="button" class="ld-keep">记录读数</button><button type="button" class="ld-load" hidden>恢复参数</button><button type="button" class="ld-clear" hidden>清除记录</button></div>
      </div>
      <aside class="ld-options" aria-label="实验参数">
        <div class="ld-head"><h3>实验参数</h3><button type="button" class="ld-reset">重置</button></div>
        ${controls(cfg)}<button type="button" class="ld-preset">${d.preset}</button>
        <div class="ld-model">${schemes[id]||''}<div>${d.formula}</div>${d.model?`<p>${d.model}</p>`:''}</div>
      </aside>
      <div class="ld-note" aria-live="polite"></div></section>`
    const $=sel=>el.querySelector(sel)
    function render(){
      cfg.forEach(([k,,min,max,,,display])=>{
        const input=$('[data-key="'+k+'"]'),value=display(state[k])
        input.value=state[k]
        input.style.setProperty('--ld-progress',(state[k]-min)/(max-min)*100+'%')
        input.setAttribute('aria-valuetext',value)
        $('[data-value="'+k+'"]').textContent=value
      })
      const result=d.render(state)
      $('.ld-chart').innerHTML=result.plot
      $('.ld-readings').innerHTML=result.readings
      $('.ld-note').innerHTML=result.note
      if(id==='adc')$('.ld-preset').textContent=state.fs<=2*state.fin?'提高采样率':'观察混叠'
    }
    $('.ld-options').addEventListener('input',e=>{
      const k=e.target.dataset.key
      if(Object.hasOwn(state,k)){state[k]=Number(e.target.value);render()}
    })
    let snapshot
    const saved=$('.ld-saved'),keep=$('.ld-keep'),recall=$('.ld-load'),clear=$('.ld-clear')
    keep.onclick=()=>{
      snapshot={...state}
      $('.ld-before').innerHTML=$('.ld-readings').innerHTML
      $('.ld-settings').textContent='记录时 · '+cfg.map(([k,label,,,,,format])=>label+' '+format(snapshot[k])).join('　')
      saved.hidden=recall.hidden=clear.hidden=false
      keep.textContent='更新记录'
    }
    recall.onclick=()=>{Object.assign(state,snapshot);render()}
    clear.onclick=()=>{
      saved.hidden=recall.hidden=clear.hidden=true
      snapshot=null
      keep.textContent='记录读数'
      keep.focus()
    }
    $('.ld-reset').onclick=()=>{Object.assign(state,defaults(d));render()}
    $('.ld-preset').onclick=()=>{d.apply(state);render()}
    const switcher=document.getElementById('lab-switch')
    if(switcher)switcher.onchange=e=>{location.hash='#lab/'+e.target.value}
    render()
  }
  window.labBench={...window.makeWorkshop({demos,thumb}),open,name:id=>demos[id].title}

})();
