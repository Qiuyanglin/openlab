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
'use strict'
// Optoelectronics teaching models. Calculations are shared by the graph and the illustration.
window.makeOptics=({fmt,stat,plot})=>{
 const model=(title,group,question,cfg,chartTitle,legends,x,y,formula,model,preset,values,calc)=>({
  title,group,question,cfg,chartTitle,legends,x,y,formula,model,preset,apply:s=>Object.assign(s,values),
  render:s=>{
   const [xt,yt,curves,values,note,dots=[]]=calc(s)
   return {plot:plot({xt,yt,curves,dots,label:chartTitle}),readings:values.map(([k,v])=>stat(k,v)).join(''),note}
  }
 })
 const control=(k,label,a,b,step,v,u)=>[k,label,a,b,step,v,x=>fmt(x,3)+' '+u]
 const pct=key=>control(key,({r:'红光',g:'绿光',b:'蓝光'})[key]+'占空比',0,100,1,{r:100,g:40,b:10}[key],'%')
 const i=(v,r)=>1000*Math.max(0,5-v)/r
 const board='工程测试'
 return {
 leddrive:model('双支路 LED 限流','半导体器件','正向压降偏低的那一颗，怎样选电阻才能让电流相同？',
  [control('vf','B 的正向压降',2.2,3.4,.05,2.7,'V'),control('ra','A 的限流电阻',100,470,10,200,'Ω'),control('rb','B 的限流电阻',100,470,10,200,'Ω')],
  '两条独立限流支路',['支路 A','支路 B'],'电源电压 (V)','电流 (mA)',
  'I = max(0, V电源 − Vf) / R','两条并联支路各用一只电阻，A 的压降固定为 3 V。以恒压降模型算电流，不代表实际发光效率或器件选型。',
  '让两支路同为 10 mA',{vf:2.7,ra:200,rb:230},({vf,ra,rb})=>{
    const a=i(3,ra),b=i(vf,rb)
    return [[0,1.5,3,4.5,6],[40,30,20,10,0],[u=>25*Math.max(0,6*u-3)/ra,u=>25*Math.max(0,6*u-vf)/rb],
     [['A 支路',fmt(a)+' mA'],['B 支路',fmt(b)+' mA'],['电流差',fmt(Math.abs(a-b))+' mA']],
     '在 5 V 供电下，若要与 A 电流相同，B 的理论阻值为 '+fmt(1000*(5-vf)/a)+' Ω。两颗 LED 电流相同也可能有亮度差异。',[[5/6,a/40,'teal'],[5/6,b/40,'teal']]]
  }),
 ledmix:model('RGB 三路 PWM 混色','数字设计','三路脉冲同频，为什么改变占空比能改变颜色？',
  [pct('r'),pct('g'),pct('b')],'三路同相脉宽调制',['红通道','绿通道','蓝通道'],'每周期进度 (%)','独立通道 · 高低电平',
  '平均光输出 ∝ 占空比 × 导通光输出','理想三路开关，周期起点同时置高，各通道归一化效率相同。混色预览将线性 RGB 编码为 sRGB，不模拟具体 LED 的光谱和温漂。',
  '等占空比混成中性灰',{r:45,g:45,b:45},({r,g,b})=>{
   const v=[r,g,b]
   return [[0,25,50,75,100],['','R 1','R 0','G 1','G 0','B 1','B 0',''],v.map((d,k)=>u=>(5-2*k+Number((u%1)*100<d))/7),v.map((x,k)=>[['红光','绿光','蓝光'][k],x+'%']),
    '把三路按同一比例调低，混色比例保持不变。单独调低一路，观察平均颜色怎样偏向另外两路。']
  }),
 proximity:model('接近检测与串扰抵消',board,'没有目标物，为什么也会触发接近告警？',
  [control('signal','目标回波',0,120,1,25,'计数'),control('cross','固定串扰',0,80,1,50,'计数'),control('offset','校准扣除',0,80,1,0,'计数')],
  '回波强度与校准后读数',['测量值','触发门限'],'目标回波 (计数)','校准后读数 (计数)',
  '读数 = max(0, 回波 + 串扰 − 校准值)','简化的计数模型，读数达到 40 触发。假设环境光已扣除，未计入饱和、迟滞或随机波动。回波不直接表示物距。',
  '遮住目标并校准零点',{signal:0,cross:50,offset:50},({signal,cross,offset})=>{
    const f=s=>Math.max(0,s+cross-offset)
    return [[0,30,60,90,120],[200,150,100,50,0],[u=>f(u*120)/200,()=>.2],[['未校准',signal+cross],['校准后',f(signal)],['无目标',f(0)>=40?'误触发':'未触发']],
     '先把目标回波降到零，再调校准值。当前最少需要 '+Math.max(0,40-cross+offset)+' 个回波计数触发。',[[signal/120,f(signal)/200,'teal']]]
  }),
 ledheat:model('LED 热阻与结温',board,'同样的电功率，封装和板级散热怎样改变结温？',
  [control('p','电输入功率',.1,3,.1,1,'W'),control('eta','光功率占比',10,60,1,30,'%'),control('board','焊点至环境热阻',5,50,1,25,'K/W')],
  '固定环境温度下的稳态升温',['结温','焊点温度'],'输入电功率 (W)','温度 (°C)',
  'Tj = Ta + (P电 − P光) × (Rjs + Rsa)','假设环境温度 25 °C、结到焊点热阻 8 K/W，所有热量经同一串联热路传导。稳态模型仅说明关系，不能作为实际工作限值。',
  '改善板级散热',{p:1,eta:30,board:8},({p,eta,board})=>{
   const heat=p*(1-eta/100),f=(x,R)=>25+x*(1-eta/100)*R
   return [[0,.75,1.5,2.25,3],[200,150,100,50,0],[u=>f(3*u,8+board)/200,u=>f(3*u,board)/200],[['发热功率',fmt(heat,3)+' W'],['焊点温度',fmt(f(p,board))+' °C'],['结温',fmt(f(p,8+board))+' °C']],
    '热阻串联时，结到焊点的温差为 '+fmt(8*heat)+' K。改变板级热阻只改变后半段温差。',[[p/3,f(p,8+board)/200,'teal'],[p/3,f(p,board)/200,'teal']]]
  }),
 padfit:model('贴装吸嘴与透镜避让','微纳工艺','吸嘴外沿还在封装内，内沿就一定能避开透镜吗？',
  [control('lens','透镜直径',1,3,.05,2,'mm'),control('hole','吸嘴内径',1.2,3.4,.05,2.5,'mm'),control('dx','中心偏移',0,.6,.01,.3,'mm')],
  '装配偏移与几何余量',['透镜避让','外缘支承'],'中心偏移 (mm)','剩余间隙 (mm)',
  '内侧余量 = (D内 − D透镜) / 2 − |Δx|','圆环吸嘴外径 3.6 mm，方形封装边长 4.4 mm。只考虑沿一条轴的刚性平移。未计入公差、表面曲率和接触压力。',
  '让吸嘴回到正中',{lens:2,hole:2.5,dx:0},({lens,hole,dx})=>{
   const a=(hole-lens)/2,b=.4
   return [[0,.15,.3,.45,.6],[1.5,.75,0,-.75,-1.5],[a,b].map(k=>u=>.5+(k-.6*u)/3),[['内侧余量',fmt(a-dx,3)+' mm'],['外侧余量',fmt(b-dx,3)+' mm'],['几何检查',Math.min(a,b)<dx-1e-8?'越界':'未越界']],
    '要同时检查透镜和封装边界。'+(a<0?'即使同心，吸嘴也会覆盖部分透镜。':'本例允许的中心偏移最多为 '+fmt(Math.min(a,b),3)+' mm。'),[[dx/.6,.5+(a-dx)/3,'teal']]]
  })
 }
}
window.sceneOptics=({scene,fmt,clamp,seq,line,rect,dot,label,box,arrow,flow,place,ground,resistor,cap,sw,op,gauge,blue,teal,ink,muted,white,orange,grey,mint,sand,soft})=>{
 scene('leddrive','限流电路',({vf,ra,rb},t)=>{
   const branch=(x,v,r,col)=>{
    const ma=1000*(5-v)/r
    return resistor(x,42,70,90)+line('M'+x+' 112v24m0 32v44')+dot(x,42)+dot(x,212)+
     dot(x,152,19+ma/3,'none',col)+place(x,152,'<path d="M-12 -14H12L0 14Z" fill="'+col+'"/>'+line('M-13 14h26',ink,3))+
     arrow(x+28,140,x+46,125,col)+arrow(x+33,150,x+51,135,col)+label(x+25,88,r+' Ω',ink,18,'start')+
     label(x-34,157,v+' V',muted,17,'end')+flow('M'+x+' 172v38',t,col,4)+label(x,242,fmt(ma)+' mA',col)
   }
   return [line('M62 42H368M62 212H368')+ground(62,212)+label(60,29,'5 V',blue)+branch(150,3,ra,teal)+branch(368,vf,rb,orange)+label(150,26,'A')+label(368,26,'B'),
    '两支路独立限流，光圈大小随电流变化。改变 B 的正向压降，检查 A 的电流是否也会改变。']
 },'电流方向')
 scene('ledmix','三色混光',({r,g,b},t)=>{
   const levels=[r,g,b],col=['#d63643','#008960','#1d63ef']
   const rgb=levels.map(v=>Math.round(255*(v<=.31308 ? .1292*v:1.055*(v/100)**(1/2.4)-.055)))
   return [seq(3,i=>{
     const y=52+73*i,on=(t%1)*100<levels[i]
     return label(24,y+6,'RGB'[i],col[i])+rect(52,y-12,170,24,grey,'none',4)+rect(52,y-12,levels[i]*1.7,24,col[i],'none',4)+
      line('M'+(52+(t%1)*170)+' '+(y-19)+'v38',ink,2.2)+dot(264,y,16,on?col[i]:white,col[i])+line('M285 '+y+'L353 125',on?col[i]:grey,on?4:2)
   })+dot(408,125,66,'rgb('+rgb.join(',')+')',ink)+label(409,32,'周期平均色')+label(409,226,rgb.join(' · '),muted,18),
    '竖线标出当前相位，三个小灯显示瞬时开关，大圆显示整个周期的平均颜色。']
 },'PWM 相位')
 scene('proximity','发射与接收',({signal,cross,offset},t)=>{
   const y=Math.max(0,signal+cross-offset)
   return [rect(34,158,452,23,soft,blue,4)+label(260,176,'盖板',ink,16)+box(53,198,100,39,'发射',mint,teal)+box(367,198,100,39,'接收')+
    (signal?rect(170,31,180,22,grey,muted,4)+line('M103 198L260 53L417 198',teal,1+signal/25)+flow('M103 198L260 53L417 198',t,teal,6):'')+
    (cross?line('M103 198L260 158L417 198',orange,1+cross/16)+flow('M103 198L260 158L417 198',t,orange,6):'')+
    label(260,111,'回波 '+signal,teal,17)+label(260,219,'串扰 '+cross,orange,18)+label(445,40,y>=40?'已触发':'未触发',y>=40?orange:muted),
    '绿线表示目标反射，橙线表示盖板串扰。校准只对接收计数作扣除，不改变物理光路。']
 },'光路方向')
 scene('ledheat','热传导截面',({p,eta,board},t)=>{
   const q=p*(1-eta/100)
   return [rect(47,145,250,42,mint,teal)+rect(86,125,172,20,'#df9f56',orange)+rect(112,89,120,36,sand,orange)+label(172,113,'LED 芯片')+
    seq(3,i=>arrow(132+i*40,81,118+i*54,25,blue,1+eta*p/36)+arrow(129+i*42,139,129+i*42,219,orange,1+q*2))+
    flow('M172 125V214',t,orange,5)+label(172,244,'环境 25 °C',muted,17)+
    label(316,65,'结温 '+fmt(25+q*(8+board))+' °C',orange,18,'start')+label(316,133,'焊点 '+fmt(25+q*board)+' °C',ink,18,'start')+label(316,185,'板级 '+board+' K/W',teal,18,'start'),
    '蓝色表示向外发光，橙色表示通过焊点和电路板散热。箭头表示能量流向，温度为稳态值。']
 },'能量流向')
 scene('padfit','贴装俯视图',({lens,hole,dx})=>{
   const x=171+46*dx,ok=(hole-lens)/2>=dx-1e-8&&dx<=.4
   return [rect(70,26,202.4,202.4,soft,blue,4)+dot(171,127,23*lens,mint,teal)+
    dot(x,127,23*(3.6+hole)/2,'none').replace('stroke="none" stroke-width="2"','stroke="'+(ok?blue:orange)+'" stroke-opacity=".53" stroke-width="'+23*(3.6-hole)+'"')+
    line('M157 127h28M171 113v28',teal,2)+dot(x,127,4,ok?blue:orange)+
    label(325,55,'封装 4.4 mm',blue,18,'start')+label(325,96,'透镜 '+lens+' mm',teal,18,'start')+
    label(325,137,'偏移 '+dx+' mm',ink,18,'start')+box(328,171,154,42,ok?'未越界':'出现干涉',ok?mint:sand,ok?teal:orange),
    '绿色圆盘是透镜，圆环是吸嘴接触区。圆环碰到透镜或越出外框时，剩余间隙会变成负值。']
 },'')
}

;
'use strict'
// A deliberately small machine. Its parameters are pedagogical, not specifications
// for any particular manufacturer. Reuse the same arithmetic for diagrams and plots.
const lineUse=(stride,offset,count=16)=>{
 const ids=Array.from({length:count},(_,i)=>Math.floor((offset+i*stride)/16))
 return {ids,lines:new Set(ids).size}
}
const residency=(size,r,blocks)=>{
 const threads=Math.floor(2048/size),regs=Math.floor(65536/(size*r))
 return Math.min(threads,regs,blocks,16)
}
const extraCycles=(freq,penalty,mpki)=>freq*penalty/100+mpki*40/1000
window.makeComputer=({fmt,stat,plot})=>{
 const control=(k,label,a,b,step,v,u)=>[k,label,a,b,step,v,x=>fmt(x)+' '+u]
 return {
 cacheline:{
   group:'数字设计',title:'访存步长与缓存行',question:'读相同数量的元素，为什么总线流量会翻几倍？',
   cfg:[control('stride','步长',1,32,1,1,'个元素'),control('offset','起始偏移',0,15,1,0,'个元素'),control('count','读取次数',4,16,1,16,'次')],
   chartTitle:'访问请求与整行搬运量',legends:['搬运字节','有效字节'],x:'步长 (个元素)',y:'字节',
   formula:'效率 = 4N / (64 × 不同缓存行数)',
   model:'每个元素 4 B，每条缓存行 64 B。假定冷缓存、无预取和无替换，每条触及的缓存行只搬入一次。忽略页表及其他访问。',
   preset:'从行尾跨到下一行',apply:s=>Object.assign(s,{stride:1,offset:15,count:16}),
   render:({stride,offset,count})=>{
    const {lines}=lineUse(stride,offset,count)
    return {plot:plot({xt:[1,8.75,16.5,24.25,32],yt:[1024,768,512,256,0],curves:[u=>lineUse(Math.round(1+u*31),offset,count).lines/16,()=>count/256],dots:[[(stride-1)/31,lines/16,'teal']],label:'步长增大使访问分散到更多缓存行'}),
     readings:stat('触及行数',lines+' 行')+stat('搬运量',lines*64+' B')+stat('有效占比',fmt(count/lines/16*100)+'%'),
     note:'只用到 '+4*count+' B。先保持连续访问并改变首地址，再增大步长，区分对齐损失和空间局部性损失。'}
   }
 },
 occupancy:{
   group:'数字设计',title:'寄存器预算与线程驻留',question:'增加每线程寄存器用量，能同时留在核心上的线程组会怎样变化？',
   cfg:[control('size','每组线程',64,512,64,256,'个'),control('regs','每线程寄存器',8,128,4,32,'个'),control('blocks','待调度组数',1,32,1,16,'组')],
   chartTitle:'驻留组数的离散台阶',legends:['实际可驻留','不计寄存器限制'],x:'每线程寄存器数',y:'驻留组数',
   formula:'N驻留 = min(N供给, 16, ⌊2048/T⌋, ⌊65536/(T R)⌋)',
   model:'虚构的单个计算单元。上限 2048 个线程、16 组、65536 个寄存器，整组分配。忽略分配粒度、共享内存与其他约束。占用率仅表示线程槽使用率。',
   preset:'使寄存器成为瓶颈',apply:s=>Object.assign(s,{size:256,regs:64,blocks:16}),
   render:({size,regs,blocks})=>{
    const n=residency(size,regs,blocks),x=(regs-8)/120
    return {plot:plot({xt:[8,38,68,98,128],yt:[16,12,8,4,0],curves:[u=>residency(size,Math.round(8+120*u),blocks)/16,()=>residency(size,1,blocks)/16],dots:[[x,n/16,'teal']],label:'寄存器和线程槽限制并发线程组'}),
     readings:stat('驻留组数',n+' 组')+stat('寄存器用量',String(n*size*regs))+stat('线程占用率',fmt(100*n*size/2048)+'%'),
     note:'驻留线程可帮助隐藏等待，实际吞吐还取决于指令依赖和存储带宽。减少寄存器也可能带来额外访存。'}
   }
 },
 cpistall:{
   group:'数字设计',title:'流水线停顿与每指令周期',question:'先优化分支预测还是先减少访存失效？',
   cfg:[control('freq','每百条误预测',0,10,1,4,'次'),control('penalty','每次误预测损失',2,20,1,10,'周期'),control('mpki','每千条缓存失效',0,50,1,10,'次')],
   chartTitle:'误预测频率与执行周期',legends:['总 CPI','无缓存失效'],x:'每百条指令的误预测次数',y:'平均周期 / 指令',
   formula:'CPI = 1 + f误预测 × 损失 + 40 × MPKI / 1000',
   model:'单发射顺序执行，基准 CPI 为 1，每次缓存失效额外花 40 周期。假设惩罚时间完全串行，无重叠，时钟频率固定。',
   preset:'消除分支误预测',apply:s=>{s.freq=0},
   render:({freq,penalty,mpki})=>{
    const cpi=1+extraCycles(freq,penalty,mpki)
    return {plot:plot({xt:[0,2.5,5,7.5,10],yt:[5,4,3,2,1],curves:[u=>extraCycles(10*u,penalty,mpki)/4,u=>u*penalty/40],dots:[[freq/10,(cpi-1)/4,'teal']],label:'误预测和缓存失效对 CPI 的贡献'}),
     readings:stat('总 CPI',fmt(cpi,3))+stat('IPC',fmt(1/cpi,3))+stat('停顿占比',fmt(100*(1-1/cpi))+'%'),
     note:'每千条指令的分支损失为 '+freq*10*penalty+' 周期，缓存损失为 '+mpki*40+' 周期。对比真实处理器时需检查两类损失是否重叠。'}
   }
 }
 }
}
window.sceneComputer=({scene,fmt,seq,rect,dot,label,box,arrow,gauge,blue,teal,ink,muted,white,orange,grey,mint,sand,soft})=>{
 scene('cacheline','缓存映射',({stride,offset,count},t)=>{
   const n=Math.min(count,1+Math.floor(count*t)),{ids,lines}=lineUse(stride,offset,n)
   const touched=new Set(ids)
   const selected=ids[n-1]
   return [label(260,30,'已访问 '+n+' / '+count+' 个元素',blue)+
    seq(32,i=>{
      const x=38+56*(i%8),y=55+40*Math.floor(i/8),on=touched.has(i)
      return rect(x,y,48,32,i===selected?blue:on?mint:grey,'none',4)+label(x+24,y+22,i,i===selected?white:on?teal:muted,17)
    })+label(260,237,'行号 '+selected+'    ·    已搬入 '+lines*64+' B',ink),
    '每格代表一条缓存行。蓝色是当前行，浅绿是之前访问过的行。增大步长，观察跳过了哪些行。']
 },'访问次序')
 scene('occupancy','资源分配',({size,regs,blocks})=>{
   const n=residency(size,regs,blocks)
   return [label(260,31,'线程组槽位',ink)+seq(16,i=>box(36+57*(i%8),49+42*Math.floor(i/8),49,34,i<n?String(i+1):'·',i<n?mint:grey,i<n?teal:muted,17))+
    label(35,166,'线程',blue,18,'start')+gauge(98,155,264,n*size/2048,blue)+label(486,166,fmt(100*n*size/2048)+'%',blue,18,'end')+
    label(35,214,'寄存器',orange,18,'start')+gauge(98,203,264,n*size*regs/65536,orange)+label(486,214,fmt(100*n*size*regs/65536)+'%',orange,18,'end'),
    '绿格是已驻留的线程组。比较剩余的线程和寄存器能否容纳完整的下一组。']
 },'')
 scene('cpistall','周期分配',({freq,penalty,mpki},t)=>{
   const costs=[1000,freq*10*penalty,40*mpki],total=costs.reduce((a,b)=>a+b),colors=[blue,orange,teal]
   let pos=31
   const bar=costs.map((v,i)=>{const a=pos;pos+=458*v/total;return rect(a,68,pos-a,51,colors[i])}).join('')
   return [label(260,33,'每千条指令共 '+total+' 周期')+bar+arrow(31+t*458,46,31+t*458,64,ink)+
    seq(3,i=>label(95+165*i,171,['基础执行','分支损失','缓存失效'][i],colors[i])+label(95+165*i,210,costs[i]+' 周期',colors[i],18)),
    '按来源合并周期，段长表示总时间占比。各段顺序不代表实际指令轨迹。']
 },'周期占比')
}

;
'use strict'
// Abstract 2.5D package. One independently wired 1024-bit interface per HBM stack.
window.makePackaging=({fmt,stat,plot})=>({
 tsvreveal:{
   group:'微纳工艺',title:'晶圆减薄与硅通孔露出',question:'背磨后还要去掉多少硅，才能看见埋在里面的硅通孔？',
   cfg:[['depth','硅通孔深度',40,80,1,60,v=>v+' μm'],['cover','背磨后剩余盖硅',2,16,1,8,v=>v+' μm'],['etch','选择性去硅量',0,24,1,12,v=>v+' μm']],
   chartTitle:'去硅量与通孔端部位置',legends:['剩余盖硅','通孔露出'],x:'选择性去硅量 (μm)',y:'厚度 (μm)',
   formula:'最终硅厚 = 通孔深度 + 盖硅厚度 − 去硅量',
   model:'从厚度 110 μm 的局部截面开始。背磨停在孔端上方，再均匀刻蚀硅。忽略衬层消耗与面内偏差。露出的是带绝缘层的通孔端部，尚未打开电接触。',
   preset:'去硅至孔端齐平',apply:s=>{s.etch=s.cover},
   render:({depth,cover,etch})=>{
     const h=etch-cover
     return {plot:plot({xt:[0,6,12,18,24],yt:[24,18,12,6,0],curves:[u=>Math.max(0,cover/24-u),u=>Math.max(0,u-cover/24)],dots:[[etch/24,Math.abs(h)/24,'teal']],label:'先移除孔端上方的硅，随后通孔端部开始凸出'}),
       readings:stat('最终硅厚',depth-h+' μm')+stat('剩余盖硅',Math.max(0,-h)+' μm')+stat('通孔露出',Math.max(0,h)+' μm'),
       note:(h>0?'硅表面已低于孔端。':h<0?'孔端仍被硅覆盖。':'硅表面与孔端齐平。')+'保持去硅量不变，增加背磨后留下的硅，观察孔端什么时候重新被覆盖。'}
   }
 },
 bgastrain:{
   group:'微纳工艺',title:'焊点距中心越远，错位越大吗',question:'同一次温度变化，为什么封装角部的焊点比中心焊点更容易变形？',
   cfg:[['span','最远焊点距中性点',2,16,1,10,v=>v+' mm'],['delta','热膨胀系数差',2,20,1,12,v=>v+' ppm/K'],['temp','温升',10,150,5,100,v=>v+' K'],['height','焊点高度',150,600,25,300,v=>v+' μm']],
   chartTitle:'焊点位置与几何剪切应变',legends:['当前高度','两倍高度'],x:'距中性点 (mm)',y:'剪切应变 (%)',
   formula:'Δu = Δα × ΔT × L　　γ ≈ Δu / h',
   model:'基板比上层封装膨胀得快。取中心为零相对位移点，用两侧自由膨胀差估算几何剪切应变。忽略翘曲、塑性、蠕变与底部填充，不能据此预测寿命。',
   preset:'比较 300 与 600 μm 焊点',apply:s=>Object.assign(s,{span:10,delta:12,temp:100,height:600}),
   render:({span,delta,temp,height})=>{
     const offset=span*delta*temp/1000,strain=100*offset/height,top=Math.max(1,Math.ceil(strain*1.25))
     return {plot:plot({xt:[0,span/4,span/2,span*.75,span],yt:[top,top*.75,top*.5,top*.25,0],curves:[u=>u*strain/top,u=>u*strain/top/2],dots:[[1,strain/top,'teal']],label:'沿中性点向外，相对位移和几何剪切应变随距离线性增加'}),
       readings:stat('边缘错位',fmt(offset,3)+' μm')+stat('边缘剪切应变',fmt(strain,3)+'%')+stat('中心错位','0 μm'),
       note:'相同热膨胀失配下，把焊点高度翻倍，边缘相对位移不变，估计剪切应变减半。再试试把封装中心到角点的距离减半。'}
   }
 },
 interposer:{
   group:'微纳工艺',title:'中介层上的 HBM 与计算芯片',question:'多放一组 HBM，能给计算芯片多送多少数据？',
   cfg:[['stacks','HBM 堆栈数',1,4,1,2,x=>x+' 组'],['rate','每引脚速率',1,8,.5,4,x=>fmt(x)+' Gb/s'],['util','有效传输比例',20,100,5,75,x=>x+'%']],
   chartTitle:'引脚速率与聚合带宽',legends:['理论峰值','有效带宽'],x:'单引脚速率 (Gb/s)',y:'带宽 (GB/s)',
   formula:'B = 堆栈数 × 1024 × 引脚速率 × 有效比例 / 8',
   model:'每个堆栈有独立的 1024 位数据接口，引脚速率已计入双沿传输。按十进制 GB/s 计。忽略主控瓶颈和堆栈间负载不均，截面与速率仅作教学示意。',
   preset:'四组堆栈，只有一半带宽有效',apply:s=>Object.assign(s,{stacks:4,rate:4,util:50}),
   render:({stacks,rate,util})=>{
    const peak=128*stacks*rate,use=peak*util/100,limit=1024*stacks
    return {plot:plot({xt:[1,2.75,4.5,6.25,8],yt:[limit,.75*limit,limit/2,.25*limit,0],curves:[u=>(1+7*u)/8,u=>(1+7*u)*util/800],dots:[[(rate-1)/7,use/limit,'teal']],label:'固定引脚速率时，理想聚合带宽随独立堆栈数增加'}),
     readings:stat('总数据位宽',1024*stacks+' 位')+stat('理论峰值',peak+' GB/s')+stat('有效带宽',fmt(use)+' GB/s'),
     note:'每组峰值为 '+128*rate+' GB/s。把堆栈数翻倍，同时将有效比例减半，比较实际送达的字节数。增加单个堆栈内的存储层数，并不等于增加对外接口数。'}
   }
 }
})
window.scenePackaging=({scene,fmt,seq,rect,dot,label,line,blue,teal,ink,muted,white,orange,mint,soft,gauge,arrow,sand})=>{
 scene('tsvreveal','减薄截面',({depth,cover,etch},t)=>{
   const stop=depth+cover,h=110-(110-stop)*Math.min(1,2*t)-etch*Math.max(0,2*t-1)
   const top=197-h*1.26,end=197-depth*1.26
   const status=t<.5?'背面减薄':h>depth?'选择性去硅':h<depth?'孔端露出':'端面齐平'
   return [label(161,30,status,blue)+rect(25,top,272,197-top,'#b3cbe3',ink)+
     seq(3,i=>rect(67+77*i,end,32,197-end,mint,teal,3)+rect(72+77*i,end+5,22,192-end,'#f3a04d',orange))+
     rect(25,197,272,16,ink)+label(161,239,'正面互连',ink,17)+
     seq(4,i=>arrow(43+78*i,top-18,43+78*i,top-3,blue,2))+
     label(405,36,'当前硅厚',muted,17)+label(405,61,fmt(h,1)+' μm',blue)+
     label(405,99,h>depth?'盖硅厚度':'露出高度',muted,17)+label(405,124,fmt(Math.abs(h-depth),1)+' μm',teal)+
     seq(3,i=>rect(340,151+30*i,18,16,['#b3cbe3','#f3a04d',mint][i],[ink,orange,teal][i],2)+label(370,165+30*i,['硅','铜填充','绝缘衬层'][i],ink,16,'start')),
     '上方为晶圆背面。先背磨，再选择性去硅。动画显示当前截面，下方读数对应工艺结束时。']
 },'减薄进度',8)
 scene('bgastrain','焊点截面',({span,delta,temp,height},t)=>{
    const phase=(1-Math.cos(2*Math.PI*t))/2,offset=span*delta*temp*phase/1000
    const stretch=offset*.8,top=97-height*.04,bottom=107+height*.065
    const joints=seq(7,i=>{
       const k=i-3,x=260+55*k,dx=stretch*k/3,m=(top+bottom)/2,c=k===0?teal:Math.abs(k)===3?orange:blue
       return '<path d="M'+(x-12)+' '+top+' Q'+(x-21+dx/2)+' '+m+' '+(x-12+dx)+' '+bottom+
         'h24 Q'+(x+21+dx/2)+' '+m+' '+(x+12)+' '+top+'Z" fill="'+(k===0?mint:Math.abs(k)===3?sand:soft)+'" stroke="'+c+'" stroke-width="2"/>'+
         line('M'+x+' '+top+'l'+dx+' '+(bottom-top),c,1.8)
    })
    return [label(260,25,'温升 '+fmt(temp*phase,1)+' K   ·   边缘错位 '+fmt(offset,2)+' μm',blue,18)+
      rect(53,top-31,414,31,ink,ink,4)+label(260,top-10,'封装体',white,16)+
      rect(53-stretch,bottom,414+2*stretch,31,mint,teal,4)+label(260,bottom+21,'基板',teal,16)+joints+
      line('M260 '+(bottom+36)+'V215',teal,2)+label(260,239,'中性点',teal,17)+
      line('M95 '+(bottom+36)+'V215M425 '+(bottom+36)+'V215',orange,2)+
      label(95,239,'−'+span+' mm',orange,17)+label(425,239,'+'+span+' mm',orange,17),
      '以上层封装为参照，横向错位已放大。升温时基板向外伸展，冷却后回到零位。下方读数对应最高温升。']
 },'升温与冷却',7)
 scene('interposer','封装截面',({stacks,rate,util},t)=>{
   const centers=[128,392,49,471]
   const bumps=x=>seq(5,i=>dot(x+11*i-22,109,3.8,orange))
   const tsv=x=>seq(2,i=>line('M'+(x+32*i-16)+' 57V103',teal,3))
   let drawing=rect(12,114,496,50,soft,blue,3)+rect(12,179,496,32,'#d7e3ef',muted,3)+
     seq(15,i=>dot(36+i*32,171.5,6,orange))+label(260,201,'封装基板',ink,17)+
     rect(183,54,154,50,ink,ink,4)+label(260,85,'计算芯片',white)+bumps(214)+bumps(306)+
     seq(2,i=>line('M'+(206+i*108)+' 115V163',muted,3))+
     label(260,157,'中介层',blue,16)
   drawing+=seq(stacks,i=>{
     const x=centers[i],y=i<2?123:134,port=[225,295,236,284][i],d=port-x
     let s=label(x,39,'HBM '+(i+1),teal,16)+bumps(x)+seq(4,j=>rect(x-34,51+11*j,68,9,mint,teal,2))+
       rect(x-34,95,68,9,teal)+tsv(x)+line('M'+x+' 105V'+y+'H'+port+'V105',teal,2)
     const distance=Math.abs(d)+2*(y-105)
     const count=3+Math.floor(rate/2)
     return s+seq(count,j=>{
       const a=((t*rate/2+j/count)%1)*distance
       const px=a<y-105?x:a<distance-y+105?x+Math.sign(d)*(a-y+105):port
       return dot(px,Math.min(105+a,y,105+distance-a),3.7,orange)
     })
   })
   drawing+=label(19,240,'有效带宽',ink,16,'start')+gauge(100,228,228,util/100)+label(501,240,fmt(stacks*128*rate*util/100)+' GB/s',teal,18,'end')
   return [drawing,'绿色叠层为 HBM。橙色光点沿中介层移向计算芯片，移动速度随引脚速率变化。下方色条表示有效带宽占峰值的比例。']
 },'数据传输',6)
}

;
'use strict'
// SVG drawings share the active lab parameters. The playback cursor is a normalized
// phase (or a process fraction), never a wall-clock frequency for an actual chip.
window.makeScenes=({fmt,hz})=>{
 const blue='#195bd0',ink='#193556',teal='#008577',orange='#c45319',muted='#54708c',soft='#e6effe',mint='#d8f3ec',sand='#ffead4',grey='#e3ebf3',white='#ffffff',violet='#7457c2'
 const pi=Math.PI,sin=t=>Math.sin(2*pi*t),cos=t=>Math.cos(2*pi*t)
 const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(n,hi))
 const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const line=(d,c=ink,w=2.6,attr='')=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${attr}/>`
 const rect=(x,y,w,h,fill=soft,stroke='none',r=0,attr='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.8" ${attr}/>`
 const dot=(x,y,r=4,c=ink,stroke='none')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}" stroke-width="2"/>`
 const label=(x,y,str,c=ink,size=19,anchor='middle')=>`<text x="${x}" y="${y}" fill="${c}" text-anchor="${anchor}" font-size="${size}" font-weight="550">${str}</text>`
 const box=(x,y,w,h,name,bg=soft,c=blue,size=18)=>rect(x,y,w,h,bg,c,7)+label(x+w/2,y+h/2+6,name,c,size)
 const arrow=(x,y,a,b,c=blue,w=2.4)=>{
   const t=Math.atan2(b-y,a-x),dx=Math.cos(t),dy=Math.sin(t)
   return line('M'+x+' '+y+'L'+a+' '+b+'m'+(-9*dx+5*dy)+' '+(-9*dy-5*dx)+'L'+a+' '+b+'l'+(-9*dx-5*dy)+' '+(-9*dy+5*dx),c,w)
 }
 const flow=(d,t,c=teal,w=5)=>line(d,c,w,'stroke-dasharray="3 24" stroke-dashoffset="'+(-108*t)+'"')
 const place=(x,y,content,deg=0)=>`<g transform="translate(${x} ${y}) rotate(${deg})">${content}</g>`
 const ground=(x,y)=>place(x,y,line('M0 0v7m-13 0h26m-21 6h16m-11 6h6'))
 const resistor=(x,y,len,deg=0,c=ink)=>place(x,y,line('M0 0h'+(len-54)/2+'l4.5-9 9 18 9-18 9 18 9-18 9 18 4.5-9H'+len,c),deg)
 const cap=(x,y,len,deg=90,c=ink)=>place(x,y,line('M0 0H'+(len/2-5)+'m0 -17v34m10 -34v34m0 -17H'+len,c),deg)
 const sw=(x,y,len,closed)=>line('M'+x+' '+y+'l'+(closed?len:len-6)+' '+(closed?0:-22),closed?teal:muted,3.8)+dot(x,y,4,white,ink)+dot(x+len,y,4,white,ink)
 const op=(x,y,plusTop=false)=>place(x,y,line('M0 -60V60L108 0Z')+label(15,-17,plusTop?'＋':'−',ink,22)+label(15,32,plusTop?'−':'＋',ink,22))
 const gauge=(x,y,w,v,c=teal)=>rect(x,y,w,12,grey,'none',6)+rect(x,y,w*clamp(v),12,c,'none',6)
 const frames={}
 const scene=(ids,title,render,time='播放进度',seconds=6.4)=>{
  for(const id of ids.split(' '))frames[id]={title,time,seconds,draw:(state,t)=>render(state,t,id)}
 }
 const kit={scene,fmt,hz,blue,ink,teal,orange,muted,soft,mint,sand,grey,white,violet,pi,sin,cos,clamp,seq,line,rect,dot,label,box,arrow,flow,place,ground,resistor,cap,sw,op,gauge}
 for(const make of [window.sceneCircuits,window.sceneMaterials,window.sceneLogic,window.sceneRadio,window.sceneDevices,window.sceneLayout,window.sceneAnalog,window.sceneTest,window.sceneOptics,window.sceneComputer,window.scenePackaging])make(kit)
 function svg(id,s,t,mini=false){
   const f=frames[id], [drawing,hint]=f.draw(s,t)
   return [`<svg viewBox="0 0 520 254" ${mini?'class="mini-chart mini-scene" aria-hidden="true"':'role="img" aria-label="'+f.title+'，'+hint.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'"'}>${drawing}</svg>`,hint]
 }
 function attach(el,id,state){
   const frame=frames[id]
   if(!frame)return
   const root=el.querySelector('.ld-graph')
   root.classList.add('ld-visual')
   const plotView=document.createElement('div')
   plotView.className='ld-plotview'
   plotView.append(...[...root.children].slice(0,4))
   root.prepend(plotView)
   plotView.hidden=true
   root.insertAdjacentHTML('afterbegin',`<div class="ld-views" role="group" aria-label="实验视图">
    <button type="button" aria-pressed="true" data-view="scene">${frame.title}</button><button type="button" aria-pressed="false" data-view="plot">查看曲线</button>
    </div><div class="ld-scene"><div class="ld-drawing"></div>
      <div class="ld-player"${frame.time?'':' hidden'}><button type="button" class="ld-run">播放</button>
       <label>${frame.time}<input type="range" min="0" max="1000" value="0" aria-label="${frame.time}"></label>
       <button type="button" class="ld-step">单步</button></div>
      <p class="ld-caption"></p></div>`)
   const $=sel=>root.querySelector(sel),screen=$('.ld-scene'),drawing=$('.ld-drawing'),hint=$('.ld-caption')
   const scrub=$('.ld-player input'),run=$('.ld-run')
   let t=frame.time ? 0 : .5,playing=false,raf=0,prev=0,stopped=false,visible=true
   function paint(){
     if(screen.hidden)return
     const [picture,caption]=svg(id,state,t)
     drawing.innerHTML=picture
     if(hint.textContent!==caption)hint.textContent=caption
     scrub.value=Math.round(t*1000)
     scrub.setAttribute('aria-valuetext',frame.time+' '+Math.round(t*100)+'%')
   }
   function tick(now){
     if(!el.isConnected||!screen.isConnected){dispose();return}
     if(!playing||screen.hidden||!visible||stopped)return
     if(!prev)prev=now
     if(now-prev>=50){
       t=(t+Math.min(120,now-prev)/(1000*frame.seconds))%1
       prev=now;paint()
     }
     raf=requestAnimationFrame(tick)
   }
   function schedule(){
     cancelAnimationFrame(raf);prev=0
     if(visible&&playing&&!screen.hidden&&!stopped)raf=requestAnimationFrame(tick)
   }
   function play(on){
     playing=on
     run.textContent=on?'暂停':'播放'
     run.setAttribute('aria-label',run.textContent+'演示')
     schedule()
   }
   run.onclick=()=>play(!playing)
   scrub.oninput=()=>{play(false);t=Number(scrub.value)/1000;paint()}
   $('.ld-step').onclick=()=>{play(false);t=t>.999?0:Math.min(1,Math.round(t*20+1)/20);paint()}
   for(const btn of root.querySelectorAll('[data-view]'))btn.onclick=()=>{
     for(const b of root.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(btn===b))
     screen.hidden=btn.dataset.view!=='scene'
     plotView.hidden=!screen.hidden
     schedule();paint()
   }
   let observer
   if(frame.time&&window.IntersectionObserver){
     observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()})
     observer.observe(screen)
   }
   function dispose(){stopped=true;observer?.disconnect();cancelAnimationFrame(raf)}
   function reset(){t=frame.time ? 0 : .5;paint()}
   play(Boolean(frame.time)&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
   return {paint,reset,dispose}
 }
 return {frames,attach,thumb:(id,s)=>svg(id,s,.35,true)[0]}
}

;
'use strict'
window.sceneCircuits=({scene,fmt,hz,blue,ink,teal,orange,muted,soft,mint,sand,grey,white,violet,pi,sin,cos,clamp,seq,line,rect,dot,label,box,arrow,flow,place,ground,resistor,cap,sw,op,gauge})=>{
 const terminal=(x,y)=>dot(x,y,5,white,blue)
 const value=(n,unit='V',digits=2)=>fmt(n,digits)+' '+unit
 const capacitorFill=(x,y,f)=>rect(x,y,38,86,white,blue,6)+rect(x+4,y+82-78*clamp(f),30,78*clamp(f),mint,'none',3)+line('M'+(x+6)+' '+(y+82-78*clamp(f))+'h26',teal,3)
 scene('rc highpass charging','RC 电路',(s,t,id)=>{
   const hp=id==='highpass',step=id==='charging',f=10**s.f,wt=2*pi*f*s.r*s.c*1e-6
   const vi=step?1:sin(t),vc=step?1-Math.exp(-s.t*t):(sin(t)-wt*cos(t))/(1+wt*wt)
   const vo=hp?vi-vc:vc,current=(vi-vc)/s.r
   const path='M65 107H296V195'
   const draw=line('M65 107H105M223 107H458M296 107V128')+
    (hp?cap(105,107,118,0):resistor(105,107,118))+
    (hp?resistor(296,128,67,90):cap(296,128,67))+dot(296,107)+ground(296,195)+
    (Math.abs(current)>.00001?flow(path,(current>0?1:-1)*t,teal,3):'')+terminal(65,107)+terminal(458,107)+
    label(72,49,'输入',muted)+label(72,76,value(vi),blue)+label(169,80,hp?s.c+' nF':s.r+' kΩ')+
    label(413,49,'输出',muted)+label(413,76,value(vo),teal)+label(268,168,hp?s.r+' kΩ':s.c+' nF',ink,18,'end')+
    label(25,160,'电流',muted,18,'start')+label(25,189,value(1000*current,'µA',1),blue,18,'start')+
    label(425,146,'电容电压',muted)+label(425,174,value(vc),teal)+gauge(370,191,110,(vc+1)/2)+line('M425 187v20',ink,1.8)
   return [draw,step?'从 0 V 开始充电，当前时刻 '+value(t*s.t*s.r*s.c,'µs')+'。播放至末端可与下方读数对照。':
    '以 1 V 峰值慢放一个周期。'+(hp?'输出取电阻两端。':'输出取电容两端。')+'截止频率 '+hz(1e6/(2*pi*s.r*s.c))+'。']
 },'归一化时间')
 scene('invert drive','反相放大器',(s,t,id)=>{
   const basic=id==='invert',vi=(basic?s.a:.5)*sin(t),gain=basic?s.rf/10:s.gain,rail=basic?s.rail:Math.min(3,s.ilim*s.r/1000)
   const vo=clamp(-vi*gain,-rail,rail),clip=Math.abs(vi*gain)>rail,feedback=basic?s.rf+' kΩ':gain+' × R入'
   const draw=line('M42 126H83M161 126H245M197 126V48H259M355 48H393V150M353 150H464M245 174H203V199')+
    resistor(83,126,78)+resistor(259,48,96)+op(245,150)+ground(203,199)+dot(197,126)+dot(393,150)+
    label(122,100,basic?'10 kΩ':'R入')+label(307,28,feedback)+terminal(42,126)+terminal(464,150)+
    label(66,162,value(vi),blue)+label(443,116,value(vo),clip?orange:teal)+
    (basic?box(367,188,126,39,clip?'输出削顶':'线性区',clip?sand:mint,clip?orange:teal):
     dot(441,150)+resistor(441,150,62,90)+ground(441,212)+label(421,191,s.r+' Ω',ink,17,'end'))+
    gauge(26,201,125,(vi/(basic?s.a:.5)+1)/2)+line('M88 197v20',ink,1.5)
   return [draw,'输入与输出反相。当前理想输出 '+value(-vi*gain)+'，'+(clip?'已达到'+(basic?'电压':'负载或电压')+'限制。':'仍在允许的摆幅内。')]
 },'信号相位')
 scene('gbw','同相放大器',({gbw,gain,f},t)=>{
   const k=10**f*gain/(gbw*1e6),a=gain/Math.hypot(1,k),vi=.01*sin(t),vo=.01*a*sin(t-Math.atan(k)/(2*pi))
   return [op(220,143)+line('M55 167H220M220 119H176V38H244M330 38H382V143M328 143H468')+
    (gain>1?resistor(244,38,86)+resistor(176,119,76,90)+ground(176,195)+dot(176,119)+label(287,21,(gain-1)+' kΩ')+label(142,168,'1 kΩ',ink,18,'end'):line('M244 38h86'))+
    terminal(55,167)+terminal(468,143)+dot(382,143)+label(70,132,value(vi*1000,'mV'),blue)+label(439,111,value(vo*1000,'mV',1),teal)+
    label(356,222,'相位滞后 '+fmt(Math.atan(k)*180/pi,1)+'°',teal),
    '输入峰值 10 mV。'+(gain===1?'直接负反馈构成跟随器。':'用 1 kΩ 对地电阻设定低频增益。')+'增益与相位按单极点模型计算。']
 },'信号相位')
 scene('tia','光电读出',({i,r,dark},t)=>{
   const v=2.5-(i+dark)*r/1000
   return [op(243,145)+line('M84 121H243M191 121V40H245M341 40H390V145M351 145H467M243 169H182M84 121V139M84 193V208')+
     ground(84,208)+dot(191,121)+dot(390,145)+resistor(245,40,96)+terminal(467,145)+terminal(182,169)+
     dot(84,166,27,white,ink)+arrow(84,181,84,151,teal,3)+label(293,22,r+' kΩ')+
     label(424,114,value(Math.max(.1,v)),v<=.1?orange:teal)+label(179,197,'2.5 V',blue)+label(38,94,fmt(i+dark)+' µA',teal,19,'start')+
     seq(3,j=>arrow(12+14*j,132,34+14*j,153,i?orange:grey,2+i/24))+
     (i+dark?flow('M84 139V121H191V40H390V145',t,teal,3):'')+
     box(284,186,208,42,v<=.1?'触及输出下限':'未限幅',v<=.1?sand:mint,v<=.1?orange:teal),
    '光电二极管用等效电流源表示。光电流与暗电流一起流过反馈电阻，电流增大，输出降低。']
 },'电流方向')
 scene('sallen','有源滤波器',({r,cf,cg})=>{
   const q=.5*Math.sqrt(cf/cg)
   return [op(338,130,true)+line('M20 106H46M126 106H170M170 106H196M276 106H338M149 106V38H241M319 38H461V130M446 130H495M338 154H321V201H461V130M297 106V120')+
    resistor(46,106,80)+resistor(196,106,80)+cap(241,38,78,0)+cap(297,120,67)+ground(297,187)+terminal(20,106)+terminal(495,130)+dot(149,106)+dot(297,106)+dot(461,130)+
    label(86,82,r+' kΩ')+label(236,82,r+' kΩ')+label(280,20,'C₁ '+cf+' nF',blue,18)+label(265,161,'C₂ '+cg+' nF',teal,18,'end')+
    box(25,186,151,42,'Q = '+fmt(q,3),q>1?sand:mint,q>1?orange:teal),
    '上方电容把输出接回两个电阻的中点。增大 C₁ / C₂ 会提高 Q，理想跟随器不改变直流增益。']
 },'')
 scene('rlc rfvna','谐振回路',(s,t,id)=>{
   const vna=id==='rfvna',l=vna?1:s.l,c=vna?1e6/(4*pi*pi*s.f0*s.f0):s.c
   const current=sin(t),r=s.r
   return [terminal(30,124)+terminal(490,124)+line('M35 124H72M164 124H203M299 124H341M421 124H485')+
    resistor(72,124,92)+line('M203 124'+('a12 15 0 0 1 24 0').repeat(4))+cap(341,124,80,0)+
    label(118,84,r+' Ω')+label(251,84,l+' µH')+label(382,84,fmt(c,2)+(vna?' pF':' nF'))+
    label(27,160,vna?'端口 1':'输入',blue,17,'start')+label(494,160,vna?'端口 2':'输出',teal,17,'end')+
    label(260,35,'串联谐振  '+(vna?s.f0+' MHz':hz(1e6/(2*pi*Math.sqrt(l*s.c*.001)))),blue,20)+
    arrow(260-86*current,194,260+86*current,194,teal,3)+label(260,230,'交流电流方向',muted,17),
    vna?'两端口均以 50 Ω 为参考。改变谐振频率时按 1 µH 反算电容，当前测量频率 '+s.f+' MHz。':'按谐振点慢放一周期，箭头只表示交流方向。谐振时电感与电容的电抗互相抵消。']
 },'信号相位')
 scene('probe pullup','节点负载',(s,t,id)=>{
   const pull=id==='pullup',c=pull?s.c:s.c+s.p,tau=s.r*c,volt=pull?s.v:1
   const v=volt*(1-Math.exp(-5*t))
   return [line('M47 97H86M185 97H445M252 97V118')+resistor(86,97,99)+cap(252,118,68)+ground(252,186)+dot(252,97)+terminal(47,97)+terminal(445,97)+
     label(135,67,s.r+' kΩ')+label(222,159,s.c+' pF',ink,18,'end')+label(45,133,volt+' V',blue)+
     label(419,65,value(v,'V',3),teal)+
     (pull?dot(364,97)+line('M364 97v27M364 181v7')+place(364,124,sw(0,0,57,false),90)+ground(364,188)+label(451,158,'已释放',muted,18):
      dot(381,97)+line('M381 97V118')+cap(381,118,68,90,orange)+ground(381,186)+label(406,159,s.p+' pF',orange,18,'start')+label(381,237,'探头',orange))+
     label(113,233,'t = '+fmt(5*t*tau)+' ns',muted,17)+gauge(228,24,235,v/volt),
    pull?'开漏管断开后，上拉电阻给总线电容充电。慢放窗口为 5 RC。':'以 1 V 阶跃为例。探头电容与原节点并联，时间常数增至 '+tau.toFixed(1)+' ns。']
 },'充电过程')
 scene('track muxsettle ktc','采样开关',(s,t,id)=>{
   const noise=id==='ktc',mux=id==='muxsettle',c=noise?10**s.logc/1000:2,r=s.r||1,end=mux?s.t:s.time
   const phase=clamp(t/.7),on=t<.7,v=noise?0:Math.exp(-phase*end/(r*.002))
   const text=noise?value(Math.sqrt(1.380649e-23*s.temp/(c*1e-12))*1e6,'µV'):mux?value(v*s.last,'V',4):fmt((1-v)*100,3)+'%'
   return [line('M39 102H68M153 102H202M261 102H454M323 102V120')+resistor(68,102,85)+sw(202,102,59,on)+dot(323,102)+terminal(39,102)+terminal(454,102)+
     cap(323,120,70)+ground(323,190)+label(110,69,noise?'开关电阻':s.r+' Ω')+label(232,55,on?'跟踪':'保持',on?teal:orange)+
     label(295,163,fmt(c,2)+' pF',ink,19,'end')+label(416,71,text,blue)+label(49,144,mux?'0 V':noise?'热噪声':'满量程',muted)+
     capacitorFill(408,137,noise?clamp(Math.log10(1+c)/2):mux?v*s.last/2:1-v)+
     label(23,229,noise?'充分建立  ·  '+s.temp+' K':'t = '+fmt(phase*end)+' ns',muted,18,'start'),
    noise?'上方读数为保持电容上的均方根噪声，色条表示电容相对大小。':mux?'从上个通道切到零输入，断开后保持残留电压。':'前 70% 的演示时间用于跟踪，断开后电容保持电压。上方为满量程百分比。']
 },'采样过程')
 scene('sc','开关电容',({cs,fs},t)=>{
   const charge=t<.48,share=t>=.52&&t<.98,vo=cs/(cs+10)
   return [line('M39 86H115M175 86H291M351 86H479M230 86V119M399 86V119')+sw(115,86,60,charge)+sw(291,86,60,share)+dot(230,86)+dot(399,86)+terminal(39,86)+terminal(479,86)+
    cap(230,119,64)+cap(399,119,64)+ground(230,183)+ground(399,183)+label(145,42,'φ₁',charge?teal:muted)+label(321,42,'φ₂',share?teal:muted)+
    label(40,123,'1 V',blue)+label(198,159,cs+' pF',ink,18,'end')+label(368,159,'10 pF',ink,18,'end')+label(444,53,value(t<.52?0:vo,'V',3),teal)+
    (charge?arrow(135,116,200,116,teal):share?arrow(258,116,360,116,teal):'')+
    label(260,236,(charge?'充电':share?'电荷共享':'两相断开')+'   ·   周期 '+fmt(1000/fs)+' ns',blue),
    '慢放首个周期。两开关分时导通，右侧 10 pF 电容从 0 V 开始，箭头表示电荷转移方向。']
 },'时钟相位')
 scene('shunt','电流采样',({r,i,off},t)=>{
   const v=r*i
   return [line('M44 145H195M321 145H476M167 145V60H235M347 145V60H285')+resistor(195,145,126)+terminal(44,145)+terminal(476,145)+dot(167,145)+dot(347,145)+
    dot(260,60,25,white,teal)+label(260,67,'V',teal,21)+label(211,49,'+',teal)+label(305,49,'−',teal)+
    label(260,115,r+' mΩ')+label(414,66,value(v+off/1000,'mV',3),teal)+label(92,117,i+' A',blue)+
    arrow(52,174,134,174,blue)+flow('M53 145H167M347 145H467',t,blue,3)+gauge(149,199,222,Math.sqrt(i*i*r/1250),orange)+
    label(260,239,'电阻耗散 '+value(i*i*r,'mW'),orange),
    '独立引出两根检测线。电压表包含 '+off+' µV 输入失调，橙色条随分流器发热增加。']
 },'电流方向')
 scene('buck','开关电源',({c,r,f},t)=>{
   const on=t<.5,current=.5-2*Math.abs(t-.5),q=t%.5
   const vc=(on?1:-1)*1e6*(q*q-.5*q)/(f*c),v=vc+current*r
   const d=line('M34 79H84M144 79H219M315 79H471M179 79V112M179 173V207M351 79V94M351 198V207M450 79V110M450 178V207M51 207H465')+
    terminal(34,79)+sw(84,79,60,on)+place(179,112,sw(0,0,61,!on),90)+dot(179,79)+dot(351,79)+dot(450,79)+ground(268,207)+
    line('M219 79'+('a12 14 0 0 1 24 0').repeat(4))+resistor(351,94,57,90)+cap(351,151,47)+resistor(450,110,68,90)+
    label(35,51,'Vin',blue)+label(114,37,'上管',on?teal:muted)+label(122,147,'下管',!on?teal:muted)+label(267,39,'电感 L')+
    label(328,121,r+' mΩ',ink,17,'end')+label(328,181,c+' µF',ink,17,'end')+label(451,238,'负载')+label(424,51,value(v,'mV'),teal)+
    flow((on?'M34 79H179':'M179 207V79')+'H219'+('a12 14 0 0 1 24 0').repeat(4)+'H450V207H179',t,teal,4)+
    (Math.abs(current)>.005?arrow(395,current>0?112:186,395,current>0?186:112,orange):'')+
    label(22,239,'t = '+fmt(t*1000/f,3)+' µs',blue,17,'start')
   return [d,(on?'上管导通，电感电流上升。':'下管续流，电感电流下降。')+'橙色箭头表示电容支路电流 '+value(current,'A')+'，输出只标交流纹波。']
 },'开关周期',7.5)
}

;
'use strict'
window.sceneDevices=({scene,fmt,hz,blue,ink,teal,orange,muted,soft,mint,sand,grey,white,violet,pi,sin,cos,clamp,seq,line,rect,dot,label,box,arrow,flow,place,ground,resistor,cap,sw,op,gauge})=>{
 scene('mos gm','沟道截面',(s,t,id)=>{
   const u=+(s.vg-s.vt).toFixed(3),v=id==='mos'?s.vd:1.5,b=s.beta||1,sat=u>0&&v>=u
   const i=u<=0?0:1000*b*(sat?u*u/2:v*(u-.5*v)),th=clamp(25*u,0,36)
   const end=sat?372-25*clamp((v-u)/1.4):372
   const region=u<=0?'截止区':v===u?'饱和边界':sat?'饱和区':'线性区'
   const draw=rect(26,121,468,94,'#e1e9fa',blue,3)+rect(55,121,93,49,'#98d7e8',teal,5)+rect(372,121,93,49,'#98d7e8',teal,5)+
    rect(132,106,256,15,sand,orange)+rect(132,79,256,27,'#bdd6ff',blue)+
    line('M100 121V63M418 121V63M260 79V44')+
    label(102,40,'S · 0 V',ink)+label(414,40,'D · '+v+' V',ink)+label(260,28,'G · '+s.vg+' V',blue)+
    label(102,154,'n⁺')+label(418,154,'n⁺')+label(260,201,'p 型衬底',muted)+
    (u>0?'<path d="M148 121H'+end+'v'+(th*clamp(1-v/u))+'L148 '+(121+th)+'Z" fill="'+teal+'" opacity=".65"/>':'')+
    (i>0?seq(6,j=>dot(132+254*((j/6+t)%1),124+th*.35*(1-((j/6+t)%1)),3.6,blue)):'')+
    label(260,241,region+'   ·   漏电流 '+fmt(i,2)+' µA',teal)
   return [draw,u<=0?'栅压未超过阈值，平方律模型中没有反型沟道。':v===0?'已有反型沟道，但源漏等电位，净电流为零。':(sat?'漏端发生夹断，电流仍可流过。':'提高漏压，漏端反型电荷减少。')+'蓝点示意电子从源端向漏端运动，截面未按比例。']
 },'载流子运动')
 scene('junction','PN 结截面',({n,vr,a})=>{
   const nd=10**n,na=1e17,vt=1.380649e-23*300/1.602176634e-19
   const w=1e4*Math.sqrt(2*11.7*8.8541878128e-14/1.602176634e-19*(1/na+1/nd)*(vt*Math.log(na*nd/1e20)+vr))
   const half=30+80*clamp(w/2.75),left=260-2*half*nd/(na+nd),right=260+2*half*na/(nd+na),height=60+60*Math.sqrt(a/1000)
   return [rect(24,70,236,height,sand,orange)+rect(260,70,236,height,soft,blue)+
    rect(left,70,right-left,height,white,muted,0,'stroke-dasharray="4 4"')+line('M260 70v'+height,muted,1,'stroke-dasharray="4 5"')+
    label(79,48,'P  ·  −',orange)+label(441,48,'N  ·  ＋',blue)+label(260,30,'反偏 '+vr+' V')+
    seq(3,i=>(260-left>=14?label((left+260)/2,70+height*(i+.65)/3,'−',orange,16):'')+label((right+260)/2,70+height*(i+.65)/3,'＋',blue,16))+
    arrow(right,58,left,58,teal)+label(260,229,'耗尽宽度 '+fmt(w,3)+' µm',teal),
    '箭头是内建电场方向。反偏增大时耗尽层变宽，低掺杂侧占比更大。宽度采用压缩比例，正负号为固定离子。']
 },'')
 scene('diode','载流子注入',({v,n,is},t)=>{
   const current=is*Math.expm1(v/(.025852*n)),density=3+Math.floor(Math.log10(1+current))
   const draw=rect(34,75,226,113,sand,orange,5)+rect(260,75,226,113,soft,blue,5)+rect(245,75,30,113,white,muted)+
    label(96,56,'P 端 ＋',orange)+label(424,56,'N 端 −',blue)+label(260,32,v+' V')+
    seq(density,j=>{
     const x=75+370*((t+j/density)%1)
     return dot(x,105,6,white,orange)+dot(520-x,155,5,blue)
    })+
    arrow(178,124,342,124,orange)+arrow(342,141,178,141,blue)+label(130,223,'空穴 →',orange)+label(390,223,'← 电子',blue)
   return [draw,'正偏注入示意。点数按对数压缩，表示电流强弱，不表示真实浓度或速度。正向电流约 '+current.toExponential(2)+' pA。']
 },'载流子运动')
 scene('moscv','MOS 电容截面',({vg,tox,wd})=>{
   const mode=vg<-.5?'积累':vg<.7?'耗尽':'反型',depth=wd*Math.sqrt(clamp((vg+.5)/1.2)),h=tox*1.65
   return [rect(45,99,308,130,soft,blue)+rect(45,99-h,308,h,sand,orange)+rect(45,73-h,308,26,'#b3cbee',blue)+line('M199 18V'+(73-h))+
    label(216,25,vg+' V',ink,18,'start')+label(199,93-h,'金属栅',ink,17)+
    (depth?rect(46,100,306,depth*.29,'#e8defc')+seq(10,i=>label(66+29*i,109+depth*.21,'−',violet,18)):'')+
    (mode==='积累'?seq(14,i=>dot(62+i*21,114,5,white,orange)):mode==='反型'?seq(16,i=>dot(59+i*18.6,105,4,blue)):'')+
    label(196,216,'p 型硅',ink)+label(430,79,'氧化层',orange)+label(430,103,tox+' nm',orange)+label(428,164,'耗尽深度',muted,17)+label(428,190,fmt(depth,1)+' nm',violet),
    mode+'区。空心圆表示空穴，蓝点表示反型电子，紫色表示耗尽区。氧化层厚度已放大。']
 },'')
 scene('swing','弱反型导电',({drop,temp,n},t)=>{
   const s=n*temp*8.617333262e-5*1000*Math.log(10),dec=drop/s,ratio=10**(-dec)
   return [rect(29,109,462,94,soft,blue)+rect(49,109,80,54,mint,teal)+rect(391,109,80,54,mint,teal)+
    rect(124,92,272,17,sand,orange)+rect(124,62,272,30,grey,ink)+label(260,84,'栅压降低 '+drop+' mV')+
    label(90,143,'源')+label(431,143,'漏')+label(260,189,'温度 '+temp+' K',muted)+
    seq(Math.ceil(24*Math.sqrt(ratio)),i=>dot(133+254*((i*.618+t)%1),119+(i%3)*8,3,blue))+
    label(260,30,'亚阈值摆幅 '+fmt(s,1)+' mV/dec',teal)+label(260,235,'电流降低约 '+fmt(dec,2)+' 个数量级',blue),
    '稀疏蓝点表示弱反型下的电子扩散。粒子数量只示意变化趋势，绝对漏电取决于参考电流。']
 },'扩散方向')
 scene('pixel','像素曝光',({i,c,t},fraction)=>{
   const v=clamp(i*t*fraction/c),electrons=c*v/1.602176634*1e4
   return [rect(56,158,292,55,soft,blue)+rect(117,158,172,32,'#87cfed',teal)+
     line('M100 69Q200 3 300 69H100',blue,3)+seq(3,j=>arrow(126+74*j,18,126+74*j,49,orange)+arrow(126+74*j,76,165+35*j,150,orange,2))+
     seq(Math.floor(25*v),i=>dot(130+i%13*12,166+Math.floor(i/13)*14,4,blue))+
     label(200,240,'光敏区',muted)+rect(388,46,74,144,white,teal,8)+rect(394,184-132*v,62,132*v,v===1?sand:mint)+
     label(425,27,v===1?'已饱和':'电压摆幅',v===1?orange:teal)+label(425,223,fmt(v,3)+' V',teal),
     '曝光 '+fmt(t*fraction,2)+' ms。累计约 '+Math.round(electrons)+' 个电子。电压达到 1 V 后读出饱和。']
 },'曝光进度')
 scene('solar','光伏转换',({v,j,n},t)=>{
   const net=j-1e-6*Math.expm1(v/(.02585*n)),i=Math.max(0,net)
   return [rect(55,126,230,31,mint,teal)+rect(55,157,230,44,soft,blue)+label(168,149,'n 型层',teal,17)+label(168,187,'p 型层',blue,17)+
    seq(5,k=>arrow(98+42*k,35,76+42*k,104,orange,j/10+1))+
    line('M280 126V76H414V101M414 177V221H168V201')+line('M414 101v11M414 166v11')+dot(414,139,27,white,ink)+label(414,135,'−',ink,18)+label(414,158,'＋',ink,18)+
    (i?flow('M168 201V221H414V177M414 101V76H280V126',t,teal,4):'')+
    label(426,44,net<0?'无对外供电':fmt(i,2)+' mA',teal)+label(374,149,v+' V',ink,18,'end')+label(168,24,'光生电流 '+j+' mA',orange,17),
    net<0?'设定电压超过开路电压，需外部偏置，此时电池吸收电流，输出功率按零显示。':'光伏端口在设定电压下输出 '+fmt(i*v,3)+' mW。绿点表示对外供电的常规电流方向。']
 },'输出电流')
 scene('mismatch','匹配对版图',({a,av,lim})=>{
   const w=Math.sqrt(a/8)*130,sd=av/Math.sqrt(a)
   return [seq(2,i=>{
     const x=140+240*i
     return rect(x-w*.69,116-w/2,w*1.38,w,mint,teal)+rect(x-w*.39,105-w/2,w*.78,w+22,sand,orange)+
       dot(x-w*.54,116,3,teal)+dot(x+w*.54,116,3,teal)+label(x,32,'M'+(i+1)+' · '+a+' µm²')
    })+label(260,233,'配对标准差 '+fmt(sd,2)+' mV   ·   容差 ±'+lim+' mV',blue),
    '两管等比例放大。橙色代表栅，绿色代表有源区，图中尺寸只说明面积变化，不对应具体工艺规则。']
 },'')
 scene('afm','探针扫描',({r,w,h},t)=>{
   const scale=1.85,R=r*scale,H=h*scale,W=w*scale,x=110+300*t
   const span=Math.max(0,Math.abs(x-260)-W/2),top=span>R?0:Math.max(0,H+Math.sqrt(R*R-span*span)-R)
   const y=216-top-R
   return [rect(18,216,484,20,grey,muted)+rect(260-W/2,216-H,W,H,mint,teal)+
    line('M'+x+' 0V'+y,muted,4)+dot(x,y,R,'#e6f0ff',blue)+dot(x,y,4,blue)+line('M'+x+' '+y+'v'+R,blue,1.8,'stroke-dasharray="5 4"')+
    dot(x,216-top,3.8,orange)+label(x>260?24:496,44,'R = '+r+' nm',ink,19,x>260?'start':'end'),
    '针尖最低点的读数为 '+fmt(top/scale,2)+' nm。球面先接触凸台侧缘，读数会早于实际边缘抬升。']
 },'探针位置',8)
 scene('fourprobe','四探针接线',({rs,i,offset},t)=>{
   const sign=t<.5?1:-1,v=sign*i*rs*Math.log(2)/pi+offset
   return [rect(26,175,468,30,'#ebc792',orange)+rect(26,205,468,26,grey,muted)+
    seq(4,k=>{const x=80+k*120;return line('M'+x+' 115v44l-6-4 6 19 6-19-6 4',ink,3)+dot(x,175,4,teal)})+
    line('M80 115V34H236M284 34H440V115M200 115V96H236M284 96H320V115')+dot(260,34,24,white,blue)+dot(260,96,24,white,teal)+label(260,103,'V',teal)+
    arrow(260+14*sign,34,260-14*sign,34,blue)+flow('M80 190H440',sign*t,teal,4)+
    label(99,95,sign===1?'正向':'反向',blue,18,'start')+label(260,150,fmt(v,3)+' mV',teal),
    '外针通入 '+i+' mA，内针测电压。换向时膜上压降反号，'+offset+' mV 仪器偏置保留。']
 },'换向周期')
 scene('bragg','晶面衍射',({d,lambda,width},t)=>{
   const angle=Math.asin(lambda/(2*d)),gap=d*180,dy=184*Math.tan(angle)
   const ray=k=>{const y=144+k*gap
     return line('M76 '+(y-dy)+'L260 '+y+'L444 '+(y-dy),k?teal:blue,2.4)+
     seq(4,j=>{const x=76+368*((t+j/4)%1);return dot(x,y-Math.abs(x-260)*Math.tan(angle),4,k?teal:blue)})}
   return [seq(2,k=>seq(16,j=>dot(35+30*j,144+k*gap,5,grey,muted)))+ray(0)+ray(1)+
     label(260,36,'θ = '+fmt(angle*180/pi)+'°',blue)+label(260,237,'d = '+d+' nm    ·    峰宽 '+width+'°',ink,18),
    '按一阶布拉格条件画出两束平行射线，路程差为 '+lambda+' nm。峰宽改变衍射线形，不改变中心角。']
 },'传播方向')
 scene('film','薄膜干涉',({n,thick,lambda},t)=>{
   const h=thick*.244,phase=2*n*thick/lambda
   return [rect(44,100,432,h,'#a2dddf',teal)+rect(44,100+h,432,32,grey,muted)+
    arrow(136,16,136,99,blue,3)+arrow(166,99,166,19,orange)+line('M194 100V'+(100+h)+'H222V100',teal,2.8)+arrow(222,100,222,19,teal)+
    label(374,122+h,'衬底',muted,17)+label(336,56,'往返光程',ink,18)+label(336,84,fmt(2*n*thick,1)+' nm',blue)+
    dot(166,94-70*t,5,orange)+dot(222,94-70*((t-phase%1+1)%1),5,teal),
    '法向入射，反射光路横向错开绘制。两束主要反射光的传播相位差为 '+fmt(phase,2)+' 周期，数值计算包含多次反射。']
 },'光波相位')
 scene('pixelsize','采样网格',({w,dx,phase})=>{
   const x0=80,scale=3,a=dx*phase/100
   return [rect(20,162,480,48,grey,muted)+rect(x0,105,w*scale,57,mint,teal)+label(260,35,'凸台宽度 '+w+' nm')+
    seq(1+Math.ceil(160/dx),j=>{const x=(j-Math.ceil(20/dx))*dx+a
      if(x< -20||x>140)return ''
      const hit=x>=0&&x<w,X=x0+x*scale
      return line('M'+X+' 67V'+(hit?105:162),hit?blue:muted,1.1,'stroke-dasharray="3 5"')+dot(X,hit?105:162,3,hit?blue:orange)
    })+label(260,239,'步距 '+dx+' nm    ·    平移 '+fmt(a,2)+' nm',blue),
    '蓝点落在凸台顶面，橙点落在基底。网格平移后，两端是否跨过采样点会改变估计宽度。']
 },'')
}

;
'use strict'
window.sceneTest=({scene,fmt,clamp,seq,line,rect,dot,label,box,arrow,flow,place,ground,resistor,cap,sw,op,gauge,blue,teal,ink,muted,white,orange,grey,mint,sand,soft})=>{
 scene('bridge','差分读出',({d,cm,gain})=>{
   const a=cm+d/2000,b=cm-d/2000,v=1.65+gain*(d+cm)/1000,vo=clamp(v,.1,3.2)
   return [label(89,52,'电桥两输出端',muted,19)+
    line('M54 102H220M54 168H220M358 135H469M289 185V212')+
    dot(54,102,5,white,teal)+dot(54,168,5,white,orange)+dot(469,135,5,white,blue)+
    rect(220,82,138,103,soft,blue,8)+label(237,110,'＋',teal,21)+label(237,175,'−',orange,21)+label(291,140,'G = '+gain,blue)+label(289,237,'基准 1.65 V')+
    label(112,91,fmt(a,4)+' V',teal)+label(112,196,fmt(b,4)+' V',orange)+label(428,114,fmt(vo,4)+' V',blue)+
    box(379,162,112,38,v===vo?'未限幅':'输出限幅',v===vo?mint:sand,v===vo?teal:orange),
    'A、B 两端一起移动会改变共模电压。此处按 60 dB 共模抑制比估计，输出范围为 0.1 至 3.2 V。']
 },'')
 scene('rise','示波器读数',({bw,tr},t)=>{
   const inst=340/bw,both=Math.hypot(inst,tr),width=380*both/28
   const x=70+380*t
   const lane=(time,y,col,title)=>rect(70,y,380,25,grey,'none',4)+rect(260-190*time/28,y,380*time/28,25,col,'none',4)+
    label(70,y-10,title,ink,18,'start')+label(450,y-10,fmt(time,2)+' ns',col,18,'end')
   return [lane(tr,51,blue,'真实边沿')+lane(inst,123,orange,'仪器响应')+lane(both,195,teal,'显示边沿')+
    line('M'+x+' 41V225',ink,2,'stroke-dasharray="4 5"')+dot(x,208,4,Math.abs(x-260)<width/2?white:ink),
    '三条色带按相同比例标出 10% 至 90% 上升时间。游标相对中点 '+fmt(28*(t-.5),1)+' ns。']
 },'时间游标')
 scene('eye','判决窗口',({rise,jitter,phase})=>{
   const x=52+416*phase,h=clamp(.5+(Math.min(phase,1-phase)-jitter)/rise)
   const edge=u=>150-112*clamp((Math.min(u,1-u)-jitter)/rise,0,.5)
   const y=150-112*(h-.5)
   const window=seq(209,k=>{const a=edge(k/208);return a<150?rect(52+2*k,a,2.1,300-2*a,mint):''})
   return [rect(52,80,418,140,grey,muted)+window+line('M52 150H470',muted,1.8,'stroke-dasharray="5 6"')+line('M'+x+' 68V225',blue,2)+
    dot(x,y,5,teal)+dot(x,300-y,5,orange)+label(260,34,h>.5?'采样电平可分辨':'包络重叠',h>.5?teal:orange,21)+
    label(260,60,'采样位置 '+fmt(phase)+' UI',muted,18)+label(52,244,'0')+label(463,244,'1 UI'),
    '浅绿色为两种电平之间的开放区域，蓝线为采样时刻。竖直方向到中线的距离表示判决余量。']
 },'')
 scene('repeat','误差分解',({n,bias,sd},t)=>{
   const k=Math.min(n,1+Math.floor(n*t)),e=sd/Math.sqrt(k),rmse=Math.hypot(e,bias)
   return [label(260,30,'已平均 '+k+' / '+n+' 次',blue)+rect(49,60,182,154,white,muted,8)+
    seq(n,j=>dot(63+j%9*19.4,74+Math.floor(j/9)*18,6,j<k?blue:grey))+
    seq(3,j=>label(263,75+j*58,['随机','固定','合计'][j]+'  '+fmt([e,bias,rmse][j])+' mV',ink,18,'start')+gauge(263,87+58*j,208,[e,bias,rmse][j]/10,[teal,orange,blue][j])),
    '每个圆点代表一次采样。随机标准误差随次数增加而减小，固定偏差仍然存在。下方读数按选定的总次数计算。']
 },'平均进度')
 scene('rare','统计检验',({n,conf,target})=>{
   const threshold=Math.log1p(-conf/100)/Math.log1p(-(10**(-target))),r=Math.log10(threshold),x=z=>50+(z-2)*52
   return [label(260,40,'零错码时的最少样本数',ink,20)+label(260,77,Math.ceil(threshold),blue,28)+
    rect(50,130,416,16,grey,'none',5)+rect(50,130,x(n)-50,16,teal,'none',5)+dot(x(n),138,7,teal,white)+
    line('M'+x(r)+' 110v48',orange,3)+seq(5,j=>label(x(2+2*j),181,'10^'+(2+2*j),muted,17))+
    label(260,226,n>=r?'样本数已达到要求':'当前样本不足',n>=r?teal:orange,19),
    '横向每增加一格，样本数增加两个数量级。绿色标记当前样本量，橙线是给定置信水平下的门槛。']
 },'')
}

;
'use strict'
window.sceneLogic=({scene,fmt,hz,blue,ink,teal,orange,muted,soft,mint,sand,grey,white,violet,pi,sin,cos,clamp,seq,line,rect,dot,label,box,arrow,flow,place,ground,resistor,cap,sw,op,gauge})=>{
 const bits=(a,n)=>a.toString(2).padStart(n,'0')
 const at=(t,n)=>Math.min(n-1,Math.floor(t*n))
 const color=b=>b?teal:muted
 const lamp=(x,y,b)=>dot(x,y,16,b?teal:white,color(b))+label(x,y+7,b,b?white:ink,20)
 const pin=(x,y,name,b)=>label(x-25,y+6,name,ink,20,'end')+lamp(x,y,b)
 const strip=(n,draw)=>seq(n,i=>draw(20+i*480/n,480/n,i))
 const cell=(x,y,w,b,sel=false,txt=b)=>rect(x+2,y,w-4,32,b?mint:grey,sel?orange:'none',5)+label(x+w/2,y+22,txt,b?teal:ink,18)
 const mod=(a,m)=>(a%m+m)%m
 scene('logic','逻辑门与延时',({gate,shift,delay},t)=>{
   const now=t*16,A=x=>+(mod(x-1,8)<4),B=x=>A(x-shift),a=A(now),b=B(now)
   const f=(a,b)=>[a&b,a|b,a^b,1-(a&b)][gate],raw=f(a,b),out=f(A(now-delay),B(now-delay))
   const curved=gate===1||gate===2
   const body=curved?'M146 42Q226 42 264 100Q226 158 146 158Q190 100 146 42Z':'M146 42H206A58 58 0 0 1 206 158H146Z'
   const end=curved?163.6:146
   let d=line('M84 74H'+end,color(a),4)+line('M84 126H'+end,color(b),4)+pin(68,74,'A',a)+pin(68,126,'B',b)
   d+=line(body,ink,3)+(gate===2?line('M132 42Q176 100 132 158'):gate===3?dot(272,100,8,white,ink):'')
   d+=label(207,106,['AND','OR','XOR','AND'][gate])+line('M'+(gate===3?280:264)+' 100H323',color(raw),4)+box(323,77,93,46,fmt(delay)+' ns')+line('M416 100H458',color(out),4)+lamp(474,100,out)+label(474,66,'Y')
   d+=label(260,189,'真值表  AB → F',muted,18)+strip(4,(x,w,i)=>cell(x,202,w,f(i>>1,i&1),i===2*a+b,bits(i,2)+' → '+f(i>>1,i&1)))
   return [d,'在 '+fmt(now)+' ns，当前门值 F = '+raw+'。经传输延时，输出 Y = '+out+'。']
 },'时间慢放')
 scene('dgmux','四路逐位选通',({a,b,s})=>{
   const y=(a&~s)|(b&s)
   const d=strip(4,(x,w,i)=>{
     const bit=v=>(v>>(3-i))&1,k=bit(s),c=k?teal:blue
     return place(x+60,0,label(0,23,'第 '+(3-i)+' 位',muted,18)+label(-25,51,'A',blue)+label(25,51,'B',teal)
       +line('M-25 91V105M25 91V105')+lamp(-25,75,bit(a))+lamp(25,75,bit(b))
       +line('M-43 105H43L24 148H-24Z')+line('M'+(k?25:-25)+' 105L0 148V177',c,4)
       +line('M-33 127H-49V157',muted,2)+label(-43,176,'S'+k,c,17)+lamp(0,193,bit(y)))
   })+label(260,240,'S = 0 选 A，S = 1 选 B',muted)
   return [d,'四个选择位独立作用，输出 Y = '+bits(y,4)+'。']
 },'')
 scene('dgwidth','寄存器截断',({w,limit,extra},t)=>{
   const width=w+extra,n=2**w,k=limit%2**width,c=at(t,n),good=+(c<limit),real=+(c<k)
   let d=label(75,41,'写入 K')+label(75,117,'寄存器')
   d+=seq(6,i=>{
     const x=150+59*i,keep=i>=6-width,b=(limit>>(5-i))&1
     return cell(x,19,55,b,!keep&&!!b)+(keep?arrow(x+27,54,x+27,89,teal):label(x+27,77,'×',b?orange:muted,22))
       +(keep?cell(x,95,55,b):label(x+27,117,'—',muted))
   })
   d+=box(24,152,125,49,'计数 '+c)+arrow(149,176,183,176)+box(183,152,145,49,'小于 '+k+' ？',mint,teal)+arrow(328,176,376,176)+lamp(393,176,real)+label(453,182,'实际')
   d+=label(260,235,'期望 '+good+'　实际 '+real+'　'+(real===good?'一致':'不一致'),real===good?teal:orange)
   return [d,'门限寄存器保留低 '+width+' 位，写入 '+limit+'，读回 '+k+'。计数范围为 0 至 '+(n-1)+'。']
 },'计数慢放',8)
 scene('pwm','脉冲驱动 RC',({on,freq,tau},t)=>{
   const phase=t%1,D=on/16,r=1000/(freq*tau),hi=Math.expm1(-D*r)/Math.expm1(-r),lo=hi*Math.exp(-(1-D)*r)
   const high=phase<D,v=high?1-(1-lo)*Math.exp(-phase*r):hi*Math.exp(-(phase-D)*r)
   let d=strip(16,(x,w,i)=>cell(x,18,w,+(i<on),i===at(phase,16)))+label(260,78,'一周期 '+fmt(1000/freq)+' μs · 每格一个计数值',muted,18)
   d+=box(20,112,91,46,high?'3.3 V':'0 V',high?mint:grey,color(high))+resistor(111,135,138)+dot(249,135)+cap(249,135,72)+ground(249,207)
   d+=line('M249 135H320')+label(180,113,'R')+label(218,180,'C')+label(402,120,'输出电压')+gauge(320,130,164,v)+label(402,173,fmt(3.3*v,3)+' V',teal,21)+label(102,212,'τ = '+tau+' μs')
   return [d,'橙框为当前计数格。'+(on===0||on===16?'输入恒定，电容电压保持不变。':high?'高电平，电容充电。':'低电平，电容放电。')]
 },'周期慢放',5)
 const truth=[0,0,1,1,0,1,0,1]
 const faulty=(v,f)=>{
   if(f>=6)return f%2
   const a=[v>>2,v>>1&1,v&1]
   a[f>>1]=f%2
   return a[0]?a[2]:a[1]
 }
 scene('dgfault','并行比对输出',({fault,first,tests},t)=>{
   const i=at(t,tests),vec=j=>(first+j)%8,v=vec(i),a=truth[v],b=faulty(v,fault),bad=a!==b
   const p='SABY'[fault>>1]+' 固定 '+fault%2
   let d=box(19,81,104,48,'SAB '+bits(v,3))+line('M123 105H145V54H178M145 105V156H178')+dot(145,105)
   d+=box(178,32,115,44,'真值表')+box(178,134,115,44,p,sand,orange)
   d+=line('M293 54H393V83M293 156H393V127')+lamp(339,54,a)+lamp(339,156,b)+box(356,83,74,44,'XOR')+arrow(430,105,451,105)
   d+=label(477,112,bad?'错':'同',bad?orange:teal,24)+strip(tests,(x,w,j)=>cell(x,202,w,+(truth[vec(j)]===faulty(vec(j),fault)),i===j,bits(vec(j),3)))
   return [d,'第 '+(i+1)+' 组，预期 '+a+'，实测 '+b+'。下排为全部向量，绿色表示输出一致。']
 },'向量回放')
 scene('dgcover','输入与故障记分板',({start,step,n},t)=>{
   const count=at(t,n)+1,seen=new Set(),detected=new Set()
   let v
   for(let j=0;j<count;j++){
     v=(start+j*step)%8;seen.add(v)
     for(let f=0;f<8;f++)if(faulty(v,f)!==truth[v])detected.add(f)
   }
   const d=label(260,29,'已测输入  SAB　'+seen.size+' / 8')+strip(8,(x,w,i)=>cell(x,44,w,+seen.has(i),v===i,bits(i,3)))
    +gauge(22,87,476,seen.size/8)+label(260,139,'已检出故障　'+detected.size+' / 8')
    +strip(8,(x,w,i)=>cell(x,154,w,+detected.has(i),false,'SABY'[i>>1]+'='+i%2))
    +gauge(22,197,476,detected.size/8)+label(260,239,'第 '+count+' / '+n+' 次 · 当前输入 '+bits(v,3),blue)
   return [d,'已重复 '+(count-seen.size)+' 次。下排每格表示一个端口固定为 0 或 1，绿色表示已检出。']
 },'测试回放',8)
 scene('dff','时钟沿采样',({start,width,cq},t)=>{
   const now=t*16,rises=[1,5,9,13],D=x=>+(x>=start&&x<start+width),clk=+(mod(now-1,4)<2)
   const sample=Math.floor((now-1)/4),visible=Math.floor((now-1-cq)/4),q=visible<0?0:D(rises[visible])
   let d=pin(86,61,'D',D(now))+pin(86,124,'CLK',clk)+line('M102 61H180',color(D(now)),4)+line('M102 124H180',color(clk),4)
   d+=rect(180,28,149,128,soft,blue,3)+line('M180 110L201 124L180 138',blue)+label(202,67,'D')+label(308,67,'Q')+label(260,111,'↑ 采样',blue,18)
   d+=line('M329 61H417',color(q),4)+lamp(433,61,q)+label(416,124,'延时 '+fmt(cq,3)+' ns',muted,17)
   d+=strip(4,(x,w,i)=>label(x+w/2,189,'↑ '+rises[i]+' ns',muted,18)+cell(x,200,w,i<=sample?D(rises[i]):0,sample===i,i<=sample?D(rises[i]):'·'))
   return [d,fmt(now)+' ns，'+(sample<0?'尚未采样。':sample>visible?'已采样，仍在等待时钟到 Q 延时。':'输出保持最近一次采到的值。')]
 },'时间慢放',8)
 scene('counter','四位同步计数',({speed,n,initial},t)=>{
   const f=2**speed,c=4*f*t,k=Math.floor(c+.75),word=(initial+k)%16,clk=+(mod(c-.25,1)<.5)
   let d=label(260,27,'已计 '+k+' 个上升沿 · 计数值 '+word)+rect(18,42,484,114,white,grey,8)
   d+=strip(4,(x,w,i)=>{
     const j=3-i,b=word>>j&1,u=x+w/2
     return rect(u-42,50,84,95,j===n?sand:soft,j===n?orange:blue,7)+label(u,77,'Q'+j)+lamp(u,105,b)
      +line('M'+(u-11)+' 145l11-12 11 12')+line('M'+u+' 145V177',color(clk))+dot(u,177,4,color(clk))
   })
   d+=line('M22 177H440',color(clk),3)+label(23,207,'CLK　'+f+' MHz',ink,18,'start')+label(490,207,'共用上升沿',muted,18,'end')
   d+=label(260,239,'Q'+n+'　'+hz(f*1e6/2**(n+1))+'　·　'+2**(n+1)+' 分频',orange)
   return [d,'初值 '+bits(initial,4)+'，经过 '+fmt(4*t)+' μs，四个寄存器同步更新到 '+bits(word,4)+'。']
 },'时钟慢放',10)
 scene('dgfsm','逐拍识别 101',({data,overlap,reset},t)=>{
   const i=at(t,8),input=bits(data,8),prefix=['空','1','10']
   let before=0,q=0,hits=0,hit=false
   for(let j=0;j<=i;j++){
     before=reset===j+1?0:q
     const b=+input[j]
     hit=before===2&&!!b
     hits+=+hit
     q=hit?overlap:b?1:before===1?2:0
   }
   let d=strip(8,(x,w,j)=>cell(x,17,w,+input[j],j===i,input[j]))
   d+=label(260,82,'第 '+(i+1)+' 拍'+(reset===i+1?' · 先清零':'')+'　输入 '+input[i],orange)
   d+=dot(85,148,42,soft,blue)+label(85,155,prefix[before],blue,23)+arrow(127,148,210,148)
   d+=box(210,123,100,50,hit?'命中':'更新',hit?mint:grey,hit?teal:muted)+arrow(310,148,393,148,teal)
   d+=dot(435,148,42,mint,teal)+label(435,155,prefix[q],teal,23)+label(85,225,'原前缀')+label(435,225,'新前缀')+label(260,211,'已命中 '+hits+' 次',teal)
   return [d,'状态 '+before+' → '+q+'。'+(hit?overlap?'保留末尾的 1，允许下一次重叠。':'命中后不保留末位。':'只保留能作为 101 开头的最长后缀。')]
 },'逐拍回放')
 scene('dgdds','相位圆与余弦查表',({fs,word,start},t)=>{
   const i=at(t,9),code=j=>(start+word*j)%16,p=code(i)/16,x=128+86*cos(p),y=125-86*sin(p),k=word>8?word-16:word
   let d=dot(128,125,86,white,grey)+line('M42 125H214M128 39V211',grey,2)
   d+=seq(16,j=>dot(128+86*cos(j/16),125-86*sin(j/16),3.7,muted))
   d+=arrow(128,125,x,y,blue,3)+line('M'+x+' '+y+'V125',teal,2.4,'stroke-dasharray="4 4"')+dot(x,y,6,blue)+dot(x,125,5,teal)
   d+=label(128,26,'4')+label(232,131,'0')+label(23,131,'8')+label(128,239,'12')
   d+=label(383,34,'相位码 '+code(i)+' / 16',blue)+label(383,67,'余弦 '+fmt(cos(p),3),teal)+line('M269 146H499',grey)
   d+=seq(9,j=>{
     const x=276+j*27,y=146-50*cos(code(j)/16),c=j===i?orange:teal
     return line('M'+x+' 146V'+y,c,3)+dot(x,y,j===i?6:4,c)
   })+label(383,234,'等效 '+fmt(Math.abs(k)*fs/16)+' kHz',ink,18)
   return [d,'样本 n = '+i+'。相位码每次加 '+word+' 并对 16 取余，横轴投影给出余弦样本。']
 },'采样慢放',7.2)
 scene('dgdecim','滑动平均与抽取',({m,n,fin},t)=>{
   const i=at(t,5),j=i*m,rate=64/m,alias=Math.abs(fin-Math.round(fin/rate)*rate)
   const x=k=>cos(fin*k/64),avg=k=>Array.from({length:n},(_,a)=>x(k-a)).reduce((u,v)=>u+v,0)/n
   const gain=fin===0?1:Math.abs(Math.sin(n*pi*fin/64)/(n*Math.sin(pi*fin/64)))
   let d=label(260,26,'截至样本 '+j+' 的 '+n+' 点窗口 · 余弦示例')
   d+=line('M20 88H500',grey)+strip(n,(l,w,k)=>{
     const u=l+w/2,v=x(j-n+1+k)
     return line('M'+u+' 88v'+(-39*v),blue,4)+dot(u,88-39*v,4,blue)
   })
   d+=box(19,155,130,48,'均值 '+fmt(avg(j),2))+arrow(149,179,187,179)+box(187,155,74,48,'↓ '+m,mint,teal)
   d+=arrow(261,179,298,179)+line('M300 179H504',grey)+seq(5,k=>{
     const u=318+42*k,v=avg(k*m),c=i===k?orange:teal
     return line('M'+u+' 179v'+(-32*v),c,3)+dot(u,179-32*v,5,c)
   })+label(260,242,'保留样本 0、'+m+'、'+2*m+'、'+3*m+'、'+4*m,muted,18)
   return [d,'每 '+m+' 个均值保留一个。'+(gain<1e-10?'该频率落在零点，没有残留谱线。':'折叠位置 '+fmt(alias)+' kHz。')+'按稳态延伸输入。']
 },'抽取慢放')
 scene('dglink','接收端与采样窗口',({tau,j,when})=>{
   const end=1000-j,peak=-Math.expm1(-(end-j)/tau)
   const v=when<=j?0:when<=end?-Math.expm1(-(when-j)/tau):peak*Math.exp(-(when-end)/tau)
   const a=j-tau*Math.log(.3),b=Math.min(1000,end+tau*Math.log(peak/.7)),ok=v>=.7
   let d=box(19,37,75,47,'发送')+resistor(94,60.5,138)+line('M232 60.5H325')+dot(232,60.5)
   d+=cap(232,60.5,66)+ground(232,126.5)+label(161,36,'R')+label(199,99,'C')+label(107,128,'τ = '+tau+' ps')
   d+=box(325,37,172,47,ok?'电平满足':'余量不足',ok?mint:sand,ok?teal:orange)
   d+=label(409,112,'高 ≥ '+fmt(v,3)+' V',ink,18)+label(409,139,'低 ≤ '+fmt(1-v,3)+' V',ink,18)
   d+=rect(30,178,460,24,grey)+(b>a?rect(30+.46*a,178,.46*(b-a),24,mint,teal):'')+arrow(30+when*.46,158,30+when*.46,190,ok?teal:orange,3)
   d+=label(30,232,'0',muted,18)+label(260,232,'采样 '+when+' ps',ok?teal:orange)+label(490,232,'1000 ps',muted,18,'end')
   return [d,b>a?'绿色为有效区间 '+fmt(a,1)+' 至 '+fmt(b,1)+' ps，箭头指示当前采样点。':'最差边沿组合下，没有非零宽度的有效窗口。']
 },'')
 scene('power','CMOS 开关与负载',({v,f,alpha},t)=>{
   // The two drawings are ideal end states, not an assumed RC transient.
   const up=t<.5,e=v*v,p=e*f*alpha
   let d=label(134,25,'VDD = '+fmt(v)+' V')+line('M113 38H155M134 38V54M134 101V145M134 192V215')
   d+=place(134,54,sw(0,0,47,up),90)+place(134,145,sw(0,0,47,!up),90)+ground(134,215)
   d+=label(65,84,'上拉',up?teal:muted)+label(65,175,'下拉',up?muted:teal)
   d+=dot(134,123)+line('M134 123H220',color(up),3)+cap(220,123,72)+ground(220,195)+label(220,107,up?fmt(v)+' V':'0 V',color(up))+label(246,242,'1 pF',muted,18)
   d+=label(396,38,up?'充电后':'放电后',up?teal:blue,21)+label(396,80,'单次电源供能',muted,18)+label(396,109,fmt(e,4)+' pJ',blue,21)
   d+=label(396,155,'平均动态功耗',muted,18)+gauge(302,170,188,p/980)+label(396,218,fmt(p,3)+' μW',teal,21)
   return [d,'每微秒平均 '+fmt(alpha*f)+' 次上升。仅切换充放电终态，播放节奏与实际时钟无关。']
 },'两态示意',4)
 scene('dgreuse','权重的两条读取路径',({uses,off,on},t)=>{
   const i=at(t,uses),u=t*uses-i,plain=(i+1)*off,reused=off+(i+1)*on,max=Math.max(plain,reused)
   let d=label(260,25,'第 '+(i+1)+' / '+uses+' 次使用 · 读取能量累计值')
   d+=box(20,44,90,43,'片外')+arrow(110,65,387,65)+dot(120+252*u,65,6,blue)+box(388,44,109,43,'乘加器')
   d+=gauge(22,105,327,plain/max,blue)+label(497,118,plain+' pJ',blue,19,'end')
   d+=box(20,145,90,43,'片外')+arrow(110,166,209,166,i===0?blue:grey)+box(210,145,90,43,'片上',mint,teal)
   d+=arrow(300,166,387,166,teal)+box(388,145,109,43,'乘加器')+gauge(22,210,327,reused/max)+label(497,223,reused+' pJ',teal,19,'end')
   d+=i===0&&u<.5?dot(119+145*u,166,6,blue):dot(309+67*(i?u:2*u-1),166,6,teal)
   return [d,'上路每次片外读，下路只搬入一次。计至本次完成，复用方案'+(plain===reused?'持平。':(plain>reused?'节省 ':'多用 ')+Math.abs(plain-reused)+' pJ。')]
 },'访问慢放',8)
 scene('dgroof','乘加阵列利用率',({peak,bw,intensity})=>{
   const supply=bw*intensity,rate=Math.min(peak,supply)
   const d=label(133,24,'乘加单元',ink,18)+seq(64,i=>{
     const x=24+28*(i%8),y=36+26*Math.floor(i/8),fill=clamp(rate-i)
     return i<peak?rect(x,y,22,20,grey,muted,3)+(fill?rect(x,y,22*fill,20,mint,teal,3):''):dot(x+11,y+10,1.8,grey)
   })+label(387,34,'每拍 '+bw+' 字节')+arrow(387,46,387,77)+box(282,77,210,40,'× '+intensity+' MAC/B')
   +label(387,151,'可供 '+supply+' 次乘加',blue)+label(387,188,'上限 '+rate+' 次 / 拍',teal,20)
   +gauge(284,205,206,rate/peak)+label(387,244,'利用率 '+fmt(rate/peak*100)+'%',muted,18)
   return [d,'绿色表示平均利用量，半格为跨拍平均。'+(supply===peak?'算力恰好匹配供数。':supply<peak?'供数不足，仍有空闲单元。':'计算阵列已满载。')]
 },'')
}

;
'use strict'
// Process playback interpolates each model from its initial condition to the chosen endpoint.
// Geometry is schematic. Colours are local to the legends; no external SVG assets or IDs.
window.sceneMaterials=({scene,fmt,blue,ink,teal,orange,muted,soft,mint,sand,grey,white,violet,pi,clamp,seq,line,rect,dot,label,box,arrow,flow,place,gauge})=>{
 const nm=n=>fmt(n,1)+' nm',pct=n=>fmt(n*100,1)+'%',ps=n=>fmt(n,2)+' ps'
 const silicon='#aec5e4',resin='#cbbafb',oxide='#80dcca',metal='#f5b066',purp='#6947b8'
 const dashed='stroke-dasharray="5 5"'
 const area=(path,c,border=ink)=>'<path d="'+path+'Z" fill="'+c+'" stroke="'+border+'" stroke-width="1.6" stroke-linejoin="round"/>'
 const fade=(a,svg)=>'<g opacity="'+clamp(a)+'">'+svg+'</g>'
 const side=(stage,rows)=>box(20,7,292,34,stage,soft,blue,18)+line('M330 12V242',grey,2)+
   rows.map(([name,v,c],i)=>label(423,33+77*i,name,muted,17)+label(423,61+77*i,v,c||ink,20)).join('')
 const legend=(a,b,c,d)=>rect(25,226,16,16,a,ink,3)+label(50,241,b,ink,17,'start')+
   rect(168,226,16,16,c,ink,3)+label(193,241,d,ink,17,'start')
 const slab=(y=172,h=36)=>rect(22,y,288,h,silicon,ink,2)
 const dash=(x,y,a,b,c=muted)=>line('M'+x+' '+y+'L'+a+' '+b,c,1.8,dashed)
 const mode='工艺进度'
 scene('resist','曝光与显影',({w,dose,neg},t)=>{
   const mask=w*.288,width=(w+100-100/dose)*.288,lo=166-width/2,hi=166+width/2
   const exposure=clamp(t/.4),develop=clamp((t-.42)/.46),h=71*(1-develop)
   const strip=(x,width,left,c)=>left>.01?rect(x,172-left,width,left,c,purp):''
   const caption=t<.42?'透过掩模曝光':t<.88?'显影去胶':neg?'中央留胶':'中央开口'
   const draw=side((neg?'负胶':'正胶')+' · '+caption,[['透光窗口',nm(w)],['相对曝光量',fmt(dose)],['最终阈值区',nm(width/.288),purp]])+
     slab()+strip(22,lo-22,neg?h:71,resin)+strip(hi,310-hi,neg?h:71,resin)+strip(lo,width,neg?71:h,exposure>.01?'#ecd8ff':resin)+
     fade(1-develop,rect(22,70,144-mask/2,12,ink)+rect(166+mask/2,70,144-mask/2,12,ink)+
      area('M'+(166-mask/2)+' 81h'+mask+'L'+hi+' 101H'+lo,sand,metal)+
      fade(exposure*.7,rect(lo,101,width,71,metal))+seq(3,i=>{const x=166+(i-1)*mask*.32;return arrow(x,50,x,94,orange,2)}))+
     dash(lo,90,lo,175,purp)+dash(hi,90,hi,175,purp)+legend(resin,'光刻胶',silicon,'硅衬底')
   return [draw,'显影截面示意。虚线间达到阈值的区域宽 '+nm(width/.288)+'，'+(neg?'负胶在此保留。':'正胶在此去除。')]
 },mode)
 scene('litho','光锥与焦深',({na,lambda,k},t)=>{
   const cd=k*lambda/na,dof=.5*lambda/(na*na),a=na*119,h=.081*dof,y=142+(t-.5)*140
   const inside=Math.abs(y-142)<=h/2
   const draw=side('焦面扫描 · '+(inside?'焦深范围内':'超出焦深'),[['孔径 NA',fmt(na)],['最小线宽',nm(cd),blue],['焦深',nm(dof),teal]])+
     rect(22,142-h/2,288,h,mint,teal)+area('M'+(166-a)+' 64H'+(166+a)+'L166 142',soft,blue)+
     seq(5,i=>line('M'+(166+(i-2)*a/2)+' 64L166 142l'+(-(i-2)*a*.4)+' 62',blue,1.5))+
     area('M26 61Q166 36 306 61Q166 85 26 61',oxide,teal)+dash(25,142,307,142)+
     line('M24 '+y+'H308',inside?teal:orange,4)+dot(166,142,4,ink)+legend(mint,'焦深区间',inside?teal:orange,'晶圆表面')
   return [draw,'光锥示意，角度未按比例。离焦 '+nm((y-142)/.081)+'，焦深区间按焦面上下各一半标出。']
 },'离焦扫描')
 scene('oxidation','氧化界面生长',({t:limit,a,b},t)=>{
   const now=t*limit,x=2*b*now/(Math.sqrt(a*a+4*b*now)+a),th=31*x,top=125-.56*th,bottom=125+.44*th
   const draw=side('氧化剂到达硅界面',[['归一化时间',fmt(now)],['氧化层厚度',fmt(x,3),teal],['相对初速',pct(a/(2*x+a)),blue]])+
      slab(bottom,207-bottom)+(th>.01?rect(22,top,288,th,oxide,teal):'')+dash(23,125,309,125,ink)+
      seq(6,i=>{const x=46+48*i;return line('M'+x+' 49V'+bottom,teal,1.3)+dot(x,50+((t*3+i*.37)%1)*(bottom-51),4,blue)})+
      line('M23 '+bottom+'H309',ink,2.4)+legend(oxide,'氧化层',silicon,'硅')
   return [draw,'归一化生长慢放，虚线是初始表面。当前速率 '+fmt(b/(2*x+a),3)+'，反应界面随膜厚增加而下移。']
 },mode)
 scene('oxsplit','热生长与沉积',({d,grow,si},t)=>{
   const total=d*t,g=Math.min(total,d*grow/100),dep=total-g,lost=.44*g,y=129+lost*.4,mid=y-g*.4
   const draw=side(dep>0?'沉积补足膜厚':grow?'热氧化消耗硅':'表面沉积',[['当前硅厚',nm(si-lost),blue],['热生长膜厚',nm(g),teal],['沉积膜厚',nm(dep),purp]])+
     slab(y,(si-lost)*.4)+(g?rect(22,mid,288,.4*g,oxide,teal):'')+(dep?rect(22,mid-dep*.4,288,dep*.4,resin,purp):'')+
     dash(15,129,317,129,ink)+line('M22 '+y+'H310',blue,2)+legend(oxide,'热生长',resin,'沉积')
   return [draw,'截面示意，虚线为原硅面。已消耗 '+nm(lost)+' 硅，膜顶抬升 '+nm(total-lost)+'。']
 },'成膜进度')
 scene('etch','刻蚀截面',({d,w,ratio},t)=>{
   const z=d*clamp(t/.9),a=z*ratio,left=166-w*.144,right=332-left,y=172-.72*Math.max(0,100-z)
   const theta=z>100?Math.asin(100/z):pi/2
   // Clip the elliptical attack front at the stop layer, including the over-etch interval.
   const wall=sign=>seq(26,i=>{
     const angle=theta*(sign<0?25-i:i)/25
     return 'L'+(166+sign*.288*(w/2-a*Math.cos(angle)))+' '+(100+.72*z*Math.sin(angle))
   })
   const draw=side(!z?'保护条覆盖金属':z<100?'刻蚀 · 外侧还有残膜':z>100?'过刻 · 停在底层':'恰好清底',
      [['等效刻深',nm(z)],['单侧侧蚀',nm(a),orange],['当前金属顶宽',z?nm(w-2*a):'整面膜',blue]])+
      slab()+area('M22 172V'+y+wall(-1)+wall(1)+'H310V172',metal,orange)+
      rect(left,80,right-left,20,resin,purp)+dash(left,101,left,172,purp)+dash(right,101,right,172,purp)+
      seq(4,i=>{const x=i<2?35+30*i:297-30*(i-2);return arrow(x,54,x,y-6,teal,2.2)})+legend(resin,'掩模',metal,'金属')
   return [draw,'截面纵向放大。外侧残膜 '+nm(Math.max(0,100-z))+'。'+(z>100?'过刻时注意掩模两侧下方的空隙。':'虚线对应保护条边缘。')]
 },mode)
 scene('liftoff','沉积与剥离',({h,u,angle},t)=>{
   const reach=h*Math.tan(angle*pi/180),margin=u-reach,blocked=margin>0
   const c=clamp((t-.05)/.55)*9,lift=blocked?clamp((t-.66)/.26):0,top=179-h*.288
   const span=.288*(200+Math.min(u,reach)),entry=200-Math.max(0,-margin)/2,k=blocked?1:.5
   let layers='',rays=''
   for(const sign of [-1,1]){
     const at=v=>166+sign*.288*v,edge=at(200),foot=at(200+u),far=at(500)
     layers+=area('M'+edge+' '+top+'H'+far+'V179H'+foot,resin,purp)
     if(c>0)layers+=rect(Math.min(edge,far),top-c,Math.abs(far-edge),c,metal,orange)
     if(margin<0&&c>0)layers+=line('M'+edge+' '+top+'L'+foot+' 179',orange,c*.58)
     rays+=arrow(at(entry),top,at(entry+k*reach),top+k*(179-top)-1,teal,2.5)
   }
   const draw=side(t<.62?'定向沉积':blocked?lift===1?'剥离后留下金属条':'剥离胶层与顶膜':margin<0?'侧壁暴露 · 可能连膜':'临界入射 · 需复核',
     [['单侧底切',nm(u),purp],['横向射程',nm(reach),teal],['遮蔽余量',nm(margin),blocked?teal:orange]])+
     slab(179,30)+fade(1-lift,place(0,-lift*10,layers))+
     (c?rect(166-span,179-c,span*2,c,metal,orange):'')+fade(1-clamp((t-.5)/.14),rays)+legend(resin,'倒坡胶',metal,'沉积金属')
   return [draw,'直线沉积示意，膜厚夸大。'+(blocked?'底切比射程多 '+nm(margin)+'，演示理想剥离。':margin<0?'射线可直达侧壁，展示连膜风险。':'最斜射线与胶壁相切。')]
 },mode)
 scene('stepheight','轮廓仪扫描',({h,slope,gap},t)=>{
   const base=x=>174-.54*slope*x,read=x=>base(x)-(x>=0 ? .54*h : 0),at=x=>166+x*2.88
   const x=100*t-50,y=read(x),l=-gap/2,r=-l
   const draw=side('探针扫描 · '+(x<0?'裸基底':'薄膜表面'),[['原始高差',nm(h+slope*gap)],['基底倾斜项',nm(slope*gap),orange],['校正高度',nm(h),teal]])+
     area('M22 207V'+base(-50)+'L310 '+base(50)+'V207',silicon)+
     area('M166 174V'+read(0)+'L310 '+read(50)+'V'+base(50),metal,orange)+
     dash(166,174,310,base(50),ink)+dash(at(l),read(l),at(r),read(l),teal)+
     dot(at(l),read(l),5,teal,white)+dot(at(r),read(r),5,teal,white)+
     place(at(x),y,area('M-10 -26H10L0 0',ink)+line('M0 -26v-7',ink,5))+
     legend(metal,'薄膜',teal,'取样点')
   return [draw,'纵向放大示意。当前位置 '+fmt(x,1)+' μm，表面高度 '+nm(slope*x+(x>=0?h:0))+'。沿虚线外推基底。']
 },'扫描位置')
 scene('diffusion','有限源扩散',({t:limit,d,x},t)=>{
   const elapsed=limit*t,w=Math.sqrt(1+d*elapsed),f=z=>Math.exp(-((z/w)**2))/w,y=55+25*x
   const draw=side('从表面向硅内扩散',[['扩散宽度',fmt(w,2)+' L₀'],['相对表面峰值',pct(1/w),blue],['观测点浓度比',f(x)<.0001?'＜0.01%':fmt(100*f(x),2)+'%',orange]])+
     rect(22,55,288,150,soft)+seq(75,i=>fade(f((i+.5)*.08),rect(22,55+i*2,288,2,blue)))+
     rect(22,55,288,150,'none',ink)+dash(22,55+w*25,310,55+w*25,teal)+line('M22 '+y+'H310',orange,2.3)+dot(166,y,5,orange,white)+legend(blue,'浓度高',orange,'观测深度')
   return [draw,'扩散慢放。归一化时间 '+fmt(elapsed)+'，虚线在峰值的 1/e 处，橙线为 '+fmt(x)+' L₀。']
 },mode)
 scene('activate','退火与活化',({dose,mu,t:limit},t)=>{
   const elapsed=limit*t,f=1-.8*Math.exp(-elapsed),rs=1/(1.602176634e-19*mu*dose*1e13*f),n=Math.round(10*dose)
   const draw=side('示意杂质的活化过程',[['时间',fmt(elapsed)+' τ'],['活化率',pct(f),teal],['薄层方阻',fmt(rs,1)+' Ω/□',blue]])+
    rect(22,55,288,146,soft,blue,4)+seq(5,j=>line('M35 '+(73+27*j)+'h262',silicon,1.8))+
    seq(10,i=>line('M'+(44+27*i)+' 63v128',silicon,1.8))+
    seq(50,i=>{const j=(17*i)%50,x=44+(j%10)*27,y=73+27*Math.floor(j/10)
      return i>=n?dot(x,y,3,muted):i<Math.round(f*n)?dot(x,y,8,teal,white):dot(x+5,y-5,7,metal,orange)})+
    legend(teal,'已活化',metal,'未活化')
   return [draw,'色点数量按剂量示意，活化数取整。迁移率 '+fmt(mu)+' cm²/(V·s)，方阻按连续活化率计算。']
 },mode)
 scene('overlay','焊盘对准',({w,dx,dy},t)=>{
   const p=clamp(t/.85),x=11*dx*p,y=-11*dy*p,a=11*w,l=166-a/2,b=130-a/2
   const wid=Math.max(0,a-Math.abs(x)),ht=Math.max(0,a-Math.abs(y)),f=wid*ht/(a*a)
   const draw=side('俯视 · 从对准到偏移',[['横向偏差',fmt(dx*p)+' μm'],['纵向偏差',fmt(dy*p)+' μm'],['有效重叠',pct(f),f?teal:orange]])+
     seq(15,i=>line('M89 '+(53+i*11)+'H243M'+(89+i*11)+' 53V207',grey,1))+
     rect(l,b,a,a,silicon,blue)+fade(.65,rect(l+x,b+y,a,a,metal,orange))+
     (f?rect(Math.max(l,l+x),Math.max(b,b+y),wid,ht,teal):'')+
     rect(l,b,a,a,'none',blue)+rect(l+x,b+y,a,a,'none',orange)+
     dot(166,130,3,blue)+dot(166+x,130+y,3,orange)+legend(silicon,'下层',metal,'上层')
   return [draw,'绿色为实际重叠区，面积 '+fmt(wid*ht/121,3)+' μm²。'+(f?'接触电阻为理想值的 '+fmt(1/f)+' 倍。':'无有效接触。')]
 },'偏移进度')
 scene('stackrc','平面与跨层布线',({l,b,keep},t)=>{
   const h=l*keep/100,delay=(x,y)=>(100*(200*x+50+y)+100*x*(100*x+50+y))/1000
   const flat=delay(l,0),stack=delay(h,b),max=Math.max(flat,stack)*1.12,now=max*t
   const strip=(y,x,dt,c)=>{
     const end=40+x*81
     return rect(22,y+6,288,15,silicon,ink)+line('M40 '+y+'H'+end,c,6)+dot(40,y,5,ink)+dot(end,y,6,c,white)+
       gauge(22,y+30,288,Math.min(dt,now)/max,c)+line('M'+(22+288*dt/max)+' '+(y+26)+'v20',ink,2)
   }
   const end=40+81*h
   const draw=side('互连长度与时间常数',[['平面布线',ps(flat),blue],['跨层布线',ps(stack),teal],['节省时间',ps(flat-stack),stack>flat?orange:teal]])+
     label(22,67,'平面线长 '+fmt(l)+' mm',blue,18,'start')+strip(84,l,flat,blue)+
     label(22,157,'保留 '+keep+'%  ·  键合 '+b+' fF',teal,18,'start')+strip(193,h,stack,teal)+
     rect(22,168,288,10,silicon,ink)+rect(end-4,178,8,15,metal,orange)+dot(end,193,5,orange)
   return [draw,'时间条示意 Elmore 一阶矩，黑刻度为各自终值。当前 '+ps(now)+'，橙色为跨层连接。']
 },'时间对比')
 scene('yield','缺陷与良品',({area,density,count},t)=>{
   const m=area*density/100,f=Math.exp(-m),scan=Math.min(100,Math.floor(t*108))
   // Quantile tiles: deterministic, to avoid showing random variation as a model prediction.
   const draw=side('缺陷检视 · 百格示意',[['每颗平均缺陷',fmt(m,3)],['无缺陷概率',fmt(f*100,2)+'%',teal],['预计良品数',fmt(f*count,1)+' 颗',blue]])+
      seq(100,i=>{const x=87+16*(i%10),y=51+16*Math.floor(i/10),tested=i<scan,good=(i*37%100+.5)/100<=f
        return rect(x,y,13,13,!tested?grey:good?mint:sand,!tested?muted:good?teal:orange,2)+(tested&&!good?dot(x+6.5,y+6.5,3.2,orange):'')})+
      legend(mint,'无缺陷',sand,'含致命缺陷')
   return [draw,'检视 '+scan+' 格，每格代表约 1% 的投产量。色块按理论比例取整，预计数按 '+count+' 颗计算。']
 },'检视进度')
 scene('cdwindow','线宽逐条量测',({mean,sigma,tol},t)=>{
   const z=[-2.326,-1.645,-1.282,-.842,-.524,-.253,0,.253,.524,.842,1.282,1.645,2.326]
   const i=Math.min(12,Math.floor(13*t)),value=mean+sigma*z[i],ok=Math.abs(value-100)<=tol
   const draw=side('分位样条 · '+(ok?'合格':value<100?'偏窄':'偏宽'),[['规格范围',(100-tol)+'–'+(100+tol)+' nm'],['距均值',fmt(z[i],3)+' σ'],['当前线宽',fmt(value,2)+' nm',ok?teal:orange]])+
     rect(42+1.86*(100-tol),49,3.72*tol,162,mint)+
     seq(z.length,j=>{const w=mean+sigma*z[j],c=j===i?ok?teal:orange:muted
       return rect(42,53+j*12.3,1.86*w,7,j===i?c:grey,c,2)+(j===i?arrow(19,56+j*12.3,36,56+j*12.3,c):'')})+
     [-1,1].map(s=>dash(42+1.86*(100+s*tol),49,42+1.86*(100+s*tol),211,teal)).join('')+
     legend(mint,'合格窗口',grey,'线宽样条')
   return [draw,'由窄到宽检视，条带右端落在绿区内即合格。样条取自不同分位，不能直接计数求良率。']
 },'测量进度')
 scene('bondyield','逐层堆叠',({n,die,bond},t)=>{
   const k=Math.min(n,1+Math.floor(n*t)),p=die/100,j=(bond/100)**(k-1),raw=1000*p**k*j,kgd=1000*p*j
   const tower=(x,good,c,bg)=>seq(n,i=>{
     const y=204-i*18
     return rect(x,y,115,13,i<k?bg:white,i<k?c:grey,2)+
       (i>0&&i<k?seq(5,j=>rect(x+8+j*22,y+13,9,5,metal)):'')+
       (i<k?rect(x,y+3,115*good/1000,7,c):'')
   })
   const draw=side('已叠 '+k+' / '+n+' 层',[['已键合界面',k-1+' 个'],['随机配对',fmt(raw,1)+' 组',blue],['先筛良片',fmt(kgd,1)+' 组',teal]])+
     label(93,67,'随机配对',blue,18)+label(239,67,'先筛良片',teal,18)+tower(35,raw,blue,soft)+tower(181,kgd,teal,mint)+
     label(166,242,'深色长度表示当前良品比例',muted,17)
   return [draw,'每层 1000 颗，橙色为键合点示意。已完成的界面全部通过的概率为 '+pct(j)+'。']
 },'叠层进度')
}

;
'use strict'
window.sceneRadio=({scene,fmt,hz,blue,ink,teal,orange,muted,soft,mint,sand,grey,white,violet,pi,sin,cos,clamp,seq,line,rect,dot,label,box,arrow,flow,place,ground,resistor,cap,sw,op,gauge})=>{
 const lin=x=>10**(x/10),db=x=>10*Math.log10(x),pct=x=>fmt(100*x,2)+'%'
 const curve=(n,p,c,w=3,attrs='')=>line(seq(n+1,i=>(i?'L':'M')+p(i/n).map(x=>fmt(x,2)).join(' ')),c,w,attrs)
 const dash='stroke-dasharray="5 6"'
 const val=(x,y,n,c=ink)=>label(x,y,n,c,18)
 scene('rfchain','接收链路',({block,stop,gain},t)=>{
  const desired=[-90,-92,gain-92,gain-98],interferer=[block,block-2-stop,block-2-stop+gain,block-8-stop+gain]
  const margin=-10-interferer[2]
  const draw=label(132,27,'目标信号  dBm',blue)+label(390,27,'阻塞信号  dBm',orange)+
   seq(4,i=>{
    const x=14+i*127
    return (i===3?'':arrow(x+98,74,x+125,74,muted))+
     box(x,50,98,48,['天线','预选器','低噪放','混频器'][i],i===3&&margin<0?sand:soft,i===3&&margin<0?orange:ink)+
     seq(2,j=>{const p=(j?interferer:desired)[i],c=j?orange:blue,y=125+44*j
      return val(x+49,y,p,c)+gauge(x+2,y+7,94,(p+120)/130,c)})
   })+dot(63+381*t,42,5,teal)+label(260,233,'混频器输入余量  '+margin+' dB',margin<0?orange:teal,20)
  return [draw,(margin<0?'干扰超过上限，后级功率仅作线性外推。':'混频器输入未越限。')+'绿点示意信号路径，条长以 −120 dBm 为起点。']
 },'信号路径')
 scene('image','镜像变频',({carrier,inter,high},t)=>{
  const d=high?1:-1,lo=carrier+d*inter,im=lo+d*inter
  const draw=label(260,25,'射频输入与本振  ·  MHz',muted)+
   line('M30 92H490',ink,2)+seq(3,i=>{
    const x=85+175*i,c=i===1?violet:(i===0)===Boolean(high)?blue:orange
    return label(x,57,lo+(i-1)*inter,c,21)+line('M'+x+' 67V92',c,4)+val(x,118,i===1?'本振':c===blue?'目标':'镜像',c)
   })+seq(2,i=>{
    const x=i?435:85,dx=i?-1:1,c=(i===0)===Boolean(high)?blue:orange
    return arrow(x,131,260-36*dx,180,c)+dot(x+(260-36*dx-x)*t,131+49*t,5,c)
   })+line('M260 128V173',violet,2,dash)+box(154,182,212,51,'差频  '+inter+' MHz',mint,teal,21)
  return [draw,carrier+' 与 '+im+' MHz 位于本振 '+lo+' MHz 两侧，差频相同。箭头示意变频路径。']
 },'频率映射')
 scene('match','入射与反射',({r,x,z},t)=>{
  const den=(r+z)**2+x*x,re=(r*r+x*x-z*z)/den,im=2*x*z/den
  const a=u=>cos(t+1-u),b=u=>re*cos(t-1+u)-im*sin(t-1+u)
  const draw=val(106,25,'入射 →',blue)+val(259,25,'← 反射',orange)+val(413,25,'叠加电压',teal)+
   rect(24,46,450,136,soft,'none',6)+line('M24 114H474',muted,1.3,dash)+
   curve(128,u=>[24+450*u,114-30*a(u)],blue,2)+curve(128,u=>[24+450*u,114-30*b(u)],orange,2.4)+
   curve(128,u=>[24+450*u,114-30*(a(u)+b(u))],teal,3.8)+line('M474 46V182',ink,3)+
   dot(474,114-30*(a(1)+b(1)),5,teal)+val(102,211,'馈线 '+z+' Ω')+val(377,211,'负载 '+r+(x>=0?' + j':' − j')+Math.abs(x)+' Ω')+
   label(249,242,'一个波长  ·  源端至负载',muted,17)
  return [draw,'慢放一周期，电压按入射峰值归一化。反射功率为入射功率的 '+pct(re*re+im*im)+'。']
 },'慢放相位')
 scene('quarter','变换段驻波',({load,zt,f},t)=>{
  const phase=f/8,k=zt/load,scale=53/Math.max(1,k)
  const v=(u,p)=>cos(p)*cos((1-u)*phase)-k*sin(p)*sin((1-u)*phase)
  const env=u=>Math.hypot(cos((1-u)*phase),k*sin((1-u)*phase))
  const draw=val(260,27,'变换段 '+zt+' Ω   ·   电长度 '+fmt(phase*360,1)+'°')+
   rect(98,54,324,134,mint,'none',5)+line('M20 121H498',muted,1.6,dash)+
   seq(2,i=>curve(128,u=>[98+324*u,121+(i?1:-1)*scale*env(u)],teal,1.8,dash))+
   curve(128,u=>[98+324*u,121-scale*v(u,t)],blue,3.4)+dot(422,121-scale*v(1,t),5,orange)+
   line('M98 54V188M422 54V188',ink,2)+val(55,94,'50 Ω',ink)+val(465,94,load+' Ω',ink)+
   val(55,162,'馈线',muted)+val(465,162,'负载',muted)+label(260,224,'瞬时电压与幅度包络',blue)
  return [draw,'负载端电压峰值归一为 1，纵向自动缩放。当前变换段长度为 '+fmt(phase,3)+' 个波长。']
 },'慢放相位')
 scene('rflnet','L 型匹配网络',({r,b,x})=>{
  const q=r*b/1000,re=r/(1+q*q),im=x-q*re
  const coil=seq(4,()=> 'a11 11 0 0 1 22 0')
  const draw=val(121,32,'串联电感 '+fmt(x*5/pi,1)+' nH',blue)+val(366,32,'并联电容 '+fmt(b*5/pi,1)+' pF',teal)+
   line('M36 80H100'+coil+'H448M36 181H448')+cap(290,80,101)+resistor(448,80,101,90)+
   dot(290,80)+dot(290,181)+dot(36,80,5,white,blue)+dot(36,181,5,white,blue)+
   val(131,105,'+j'+x+' Ω',blue)+val(237,137,b+' mS',teal)+val(389,137,r+' Ω')+
   arrow(35,145,111,145,blue)+val(70,131,'看入',blue)+
   box(65,201,390,42,'100 MHz    Zᵢₙ = '+fmt(re,1)+(im<0?' − j':' + j')+fmt(Math.abs(im),1)+' Ω',soft,blue,19)
  return [draw,'并联支路先把实部变为 '+fmt(re,2)+' Ω，串联电感只改变输入电抗。']
 },'')
 scene('friis','噪声折算',({gain,first,second})=>{
  const a=lin(first),b=(lin(second)-1)/lin(gain),f=a+b
  const draw=val(260,26,'两级接收机  ·  输入端等效噪声')+
   box(30,53,184,59,'首级 NF '+fmt(first,1)+' dB',soft,blue)+box(306,53,184,59,'次级 NF '+fmt(second,1)+' dB',sand,orange)+
   arrow(215,83,304,83,muted)+val(260,69,fmt(gain,1)+' dB',teal)+
   val(121,143,'首级因子 '+fmt(a,3),blue)+val(389,143,'次级增量 '+fmt(b,4),orange)+
   rect(30,159,460,25,sand,orange,4)+rect(30,159,460*a/f,25,blue,'none',3)+
   label(260,223,'总噪声因子 '+fmt(f,3)+'   ·   '+fmt(db(f))+' dB',ink,20)
  return [draw,'蓝色含源噪声，橙色为除以首级增益后的次级附加噪声，占总量的 '+pct(b/f)+'。']
 },'')
 scene('rfyfactor','冷热噪声源',({nf,enr,bw},t)=>{
  const hot=t<.5,F=lin(nf),Y=1+lin(enr)/F
  const low=db(1.380649e-23*290*bw*1e9*F),high=low+db(Y),c=hot?orange:blue
  const draw=box(14,17,116,43,'热态',hot?sand:white,orange)+box(14,89,116,43,'冷态',hot?white:soft,blue)+
   line('M130 39H151M130 110H151M198 74H228')+dot(151,39,4,orange)+dot(151,110,4,blue)+
   dot(198,74,4)+line('M198 74L151 '+(hot?39:110),c,3.5)+
   box(228,47,105,54,'增益 30 dB',mint,teal,17)+arrow(335,74,369,74,c)+box(372,47,132,54,fmt(hot?high:low,2)+' dBm',hot?sand:soft,c,18)+
   seq(2,i=>{const y=165+i*40,p=i?low:high,col=i?blue:orange
    return val(46,y+6,i?'冷态':'热态',col)+gauge(91,y-7,286,(p+110)/60,col)+val(449,y+6,fmt(p,2)+' dBm',col)
   })+label(260,244,'功率刻度 −110 至 −50 dBm',muted,17)
  return [draw,'切换噪声源时增益和带宽不变。冷热差为 '+fmt(high-low,3)+' dB，对应线性功率比 '+fmt(Y,3)+'。']
 },'冷热切换')
 scene('im3','双音输出谱',({pin,gain,ip3})=>{
  const main=pin+gain,spur=3*pin+gain-2*ip3,y=p=>191-(p+170)*.68
  const draw=val(260,25,'输出功率  ·  dBm')+line('M28 191H492',muted,2)+
   seq(4,i=>{const x=76+i*122,isFund=i===1||i===2,p=isFund?main:spur,c=isFund?blue:orange
    return line('M'+x+' 191V'+y(p),c,5)+dot(x,y(p),5,c)+label(x,y(p)-12,p,c,20)+val(x,216,899+i,c)
   })+label(260,243,'频率 (MHz)  ·  蓝色基波，橙色三阶互调',muted,17)
  return [draw,'纵轴从 −170 dBm 起。互调比每个基波低 '+fmt(main-spur)+' dB，输入每降 1 dB，差距增加 2 dB。']
 },'')
 scene('rfspur','中频通带',({delta,mid,bw})=>{
  const X=f=>44+2.25*f,lo=mid-bw/2,hi=mid+bw/2
  const draw=val(260,24,'目标中频通带  '+lo+'–'+hi+' MHz',teal)+
   rect(X(lo),45,2.25*bw,151,mint,teal,2)+line('M44 195H494',ink,2)+
   seq(5,i=>val(X(i*50),218,50*i,muted))+
   seq(2,i=>{const f=delta*(i+1),x=X(f),y=78+63*i,c=i?orange:blue
    const a=x<300?'start':'end',dx=x<300?12:-12
    return line('M44 '+y+'H494',muted,1,dash)+dot(x,y,6,c)+label(x+dx,y-12,(i?'2×2 杂散 ':'一次差频 ')+f+' MHz',c,18,a)
   })+val(260,245,'混频输出频率 (MHz)',muted)
  return [draw,'绿色为通带，干扰在 '+(900+delta)+' MHz。2×2 杂散'+(Math.abs(2*delta-mid)<=bw/2?'落入':'避开')+'通带。标记只表示频率。']
 },'')
 scene('rfref','扫频接收窗',({ref,line:level,bw},t)=>{
  const x=f=>260+56*f,y=p=>187-(p+110)*2,center=8*t-4,band=bw/1000
  const floor=-130+db(1000*bw*Math.sqrt(pi/(4*Math.LN2)))
  const poles=[-2,-1,1,2],power=m=>level-(Math.abs(m)-1)*12
  const measured=db(lin(floor)+poles.reduce((v,m)=>v+lin(power(m))*Math.exp(-4*Math.LN2*((center-m*ref)/band)**2),0))
  const draw=val(116,24,'参考杂散  ·  dBc',blue)+val(384,24,'扫频读数 '+fmt(measured,1)+' dBc',teal)+
   rect(x(center-band/2),40,56*band,147,mint,teal,1)+line('M36 187H484',ink,2)+
   line('M36 '+y(floor)+'H484',orange,2,dash)+
   poles.map(m=>line('M'+x(m*ref)+' 187V'+y(power(m)),blue,3.8)+dot(x(m*ref),y(power(m)),4,blue)).join('')+
   line('M'+x(center)+' 40V187',teal,1.4)+dot(x(center),y(measured),6,teal)+
   seq(5,i=>val(36+i*112,211,i*2-4,muted))+val(260,241,'相对载波频偏 (MHz)  ·  橙线为噪声底',muted)
  return [draw,'移去载波，蓝线从 −110 dBc 起绘。绿色窗口宽度等于 RBW，绿点为高斯滤波后的功率。']
 },'扫频位置',10)
 scene('rfphase','相位方差分解',({a,lo,fc})=>{
  const f=10**lo,A=lin(a)*1e8,N=lin(-145),b=1e6
  const variance=(l,h)=>2*(A*(1/l-1/h)+N*(h-l)),sum=variance(f,b)
  const ps=Math.sqrt(sum)*1e6/(2*pi*fc)
  const draw=val(260,25,'各十倍频段贡献的相位方差占比')+
   seq(4,i=>{
    const low=10**(2+i),high=10*low,start=Math.max(f,low),fraction=start>=high?0:variance(start,high)/sum
    const y=58+i*40
    return label(16,y+5,['100–1k','1k–10k','10k–100k','100k–1M'][i]+' Hz',muted,17,'start')+
     gauge(142,y-7,254,fraction,i<2?blue:teal)+label(497,y+5,start>=high?'区间外':pct(fraction),ink,18,'end')
   })+box(29,203,462,40,'从 '+hz(f)+' 积至 1 MHz  ·  抖动 '+fmt(ps,4)+' ps',soft,blue,18)
  return [draw,'各段按线性谱密度积分后相加。低频端被截断的部分不计，总相位抖动为 '+fmt(Math.sqrt(sum)*1000,3)+' mrad。']
 },'')
 scene('rffold','通带折叠图',({fc,bw,fs},t)=>{
  const l=fc-bw/2,h=fc+bw/2,X=f=>27+466*f/240,Y=f=>27+466*f/(fs/2)
  const fold=f=>Math.abs(f-fs*Math.round(f/fs)),edge=(Math.floor(l*2/fs)+1)*fs/2
  const ranges=edge<h?[[l,edge],[edge,h]]:[[l,h]]
  const draw=val(260,26,'输入通带  '+l+'–'+h+' MHz',blue)+line('M27 68H493M27 180H493',muted,2)+
   seq(5,i=>val(27+i*116.5,56,i*60,muted))+
   seq(3,i=>val(27+i*233,205,fmt(fs*i/4,2),muted))+
   ranges.map(([a,b],i)=>{
    const x=X(a),z=X(b),w=Y(fold(a)),v=Y(fold(b)),c=i?orange:blue
    return '<path d="M'+x+' 68H'+z+'L'+v+' 180H'+w+'Z" fill="'+c+'" opacity="0.13"/>'+
     line('M'+x+' 68H'+z+'M'+w+' 180H'+v,c,5)+line('M'+x+' 68L'+w+' 180M'+z+' 68L'+v+' 180',c,1.7)
   }).join('')+
   (()=>{const f=l+t*bw,p=X(f),q=Y(fold(f));return arrow(p,72,q,176,teal,2.6)+dot(p,68,5,teal)+dot(q,180,5,teal)})()+
   val(260,239,'采样后 0 至 '+fmt(fs/2)+' MHz  ·  两条横轴比例不同',ink)
  return [draw,'当前 '+fmt(l+t*bw)+' MHz 映射至 '+fmt(fold(l+t*bw))+' MHz。'+(edge<h?'两段频带在输出端部分或完全重叠。':fold(l)>fold(h)?'低端与高端次序反转。':'频率顺序保持。')]
 },'带内扫频')
 scene('rfharm','漏极工作轨迹',({ratio,knee,vdd},t)=>{
  const b=ratio/100,peak=b<=1/9?1:Math.sqrt((1+3*b)/(12*b)),a=(1-knee/100)/(peak*(1+3*b-4*b*peak**3))
  const v=u=>vdd*(1-a*(cos(u)-b*cos(3*u))),i=u=>Math.max(0,cos(u)),X=n=>55+218*n/vdd,Y=n=>195-138*n
  const draw=val(112,25,'漏极电流 (A)',ink)+val(369,25,'瞬时管耗 '+fmt(v(t)*i(t),3)+' W',orange)+
   line('M55 48V195H499',ink,2)+seq(3,k=>val(31,Y(k*.5)+5,k*.5,muted))+
   seq(5,k=>val(55+k*109,218,fmt(k*vdd/2),muted))+
   line('M'+X(vdd*knee/100)+' 48V195',muted,1.6,dash)+
   rect(55,Y(i(t)),X(v(t))-55,195-Y(i(t)),sand,orange,0,'opacity=".72"')+
   curve(256,u=>[X(v(u)),Y(i(u))],blue,3.6)+dot(X(v(t)),Y(i(t)),6,orange)+
   val(260,244,'漏极电压 (V)  ·  虚线为电压下限',muted)
  return [draw,'慢放一周期。橙色矩形面积表示瞬时管耗，周期平均管耗为 '+fmt(vdd/pi-vdd*a/4,3)+' W。']
 },'慢放相位')
 scene('rfarray','阵列与波束',({angle,d,ratio},t)=>{
  const s=Math.sin(pi*angle/180)
  const power=(r,h)=>{const a=pi*d*(r*Math.sin(h)-s),z=Math.sin(a);return Math.abs(z)<1e-10?1:(Math.sin(8*a)/(8*z))**2}
  const point=(h,r)=>[260+r*Math.sin(h),180-r*Math.cos(h)]
  const beam=(r,c,w)=>curve(360,u=>{const h=pi*(u-.5);return point(h,161*power(r,h))},c,w)
  const [xt,yt]=point(angle*pi/180,166)
  const draw=seq(3,i=>curve(80,u=>point(pi*(u-.5),161*(i+1)/3),grey,1.8))+
   line('M99 180H421M260 19V180',muted,1.4,dash)+
   line('M260 180L'+xt+' '+yt,orange,2,dash)+dot(xt,yt,4,orange)+
   beam(1,orange,2.8)+beam(ratio,blue,3.6)+
   val(54,27,'设计频率',orange)+val(465,27,'工作频率',blue)+val(62,183,'−90°',muted)+val(459,183,'+90°',muted)+
   seq(8,j=>{
    const x=260+(j-3.5)*55*d,phase=t-j*d*s
    return dot(x,207,7,white,teal)+line('M'+x+' 207l'+(6*cos(phase))+' '+(-6*sin(phase)),teal,2.6)
   })+val(260,244,'阵元相位慢放  ·  目标方向 '+angle+'°',ink)
  return [draw,'半径表示归一化功率，虚线指向目标。工作频率下目标方向的功率比为 '+pct(power(ratio,pi*angle/180))+'。']
 },'慢放相位')
}

;
'use strict'
// Layout drawings use the same simplified networks as the plotted models.
// Clock paths and interconnects use ps throughout, except the transmission line (ns).
window.sceneLayout=({scene,fmt,blue,ink,teal,orange,muted,soft,mint,sand,grey,white,violet,clamp,seq,line,rect,dot,label,box,arrow,place,gauge,resistor,cap,ground})=>{
 const val=(x,u,d=2)=>fmt(x,d)+' '+u,ps=x=>val(x,'ps'),ns=x=>val(x,'ns',3),v=x=>val(x,'V',3)
 const L=(x,y,s,c=ink,z=18)=>label(x,y,s,c,z,'start')
 const R=(x,y,s,c=ink,z=18)=>label(x,y,s,c,z,'end')
 const dash=(x,y,x2,y2,c=muted)=>line('M'+x+' '+y+'L'+x2+' '+y2,c,1.8,'stroke-dasharray="5 5"')
 const fill=(d,bg,c)=>'<path d="'+d+'Z" fill="'+bg+'" stroke="'+c+'" stroke-width="1.8"/>'
 const cursor=(x,y,h)=>line('M'+x+' '+y+'v'+h,violet,2.1)+dot(x,y,4.2,violet)
 const cross=(x,y)=>place(x,y,line('M-8 -8L8 8M-8 8L8 -8',orange,4))
 const via=(x,y)=>rect(x-9,y-9,18,18,white,ink,1)+rect(x-5,y-5,10,10,ink)
 scene('vias','反相器版图',({fault,vin,load})=>{
   const n=1/(1+Math.exp((.6-vin)*20))
   const out=k=>{const gp=k===1?0:1-n,gn=k===2?0:n;return 1.2*gp/(gp+gn+1/load+(k===3?100:0))}
   const contact=(x,y,err)=>err?rect(x-12,y-12,24,24,sand,orange,3)+cross(x,y):via(x,y)
   const draw=rect(18,14,297,18,blue)+rect(18,221,297,18,ink)+label(165,29,'VDD  1.2 V',white,16)+label(165,236,'GND',white,16)+
     rect(49,54,143,41,sand,orange,4)+rect(49,158,143,41,mint,teal,4)+
     rect(109,42,19,170,'#d4c6ff',violet)+line('M26 126H118',violet,7)+
     L(22,115,'输入',violet,17)+L(22,148,v(vin),violet,17)+
     line('M70 31V74M70 180V222',muted,14)+via(70,74)+via(70,180)+
     line('M160 74H211V180H160M211 126H293',blue,14)+
     contact(160,74,fault===1)+contact(160,180,fault===2)+dot(211,126,6,white,blue)+
     (fault===3?line('M211 180V223',orange,8)+via(211,224)+label(246,205,'10 Ω',orange,17):'')+
     label(265,110,'输出',blue,17)+resistor(285,126,96,90)+label(285,67,'下拉',muted,17)+label(285,88,val(load,'kΩ'),ink,17)+
     line('M330 12V242',grey,2)+box(343,11,166,35,['连接完整','上拉开路','下拉开路','短接至地'][fault],fault?sand:mint,fault?orange:teal)+
     [fault,0].map((k,i)=>label(426,75+89*i,i?'参考网表':'提取网表',muted,17)+label(426,103+89*i,v(out(k)),i?teal:blue,21)+
       gauge(354,115+89*i,144,out(k)/1.2,i?teal:blue)).join('')
   return [draw,'俯视示意，紫色为共栅，蓝色为输出走线。提取与参考电压差 '+val(1000*(out(fault)-out(0)),'mV',2)+'。']
 },'')
 scene('drcgap','金属间距扫描',({gap,bulge,rule},t)=>{
   const x=52+416*t,mid=t>=.25&&t<=.625,s=gap-2*bulge,m=mid?s:gap,bad=m<rule
   const outer=gap*.23,inner=s*.23
   const metal=sign=>fill('M52 '+(122+sign*79)+'H468V'+(122+sign*outer)+'H312V'+(122+sign*inner)+'H156V'+(122+sign*outer)+'H52',sign<0?soft:mint,sign<0?blue:teal)
   const draw=L(20,25,'间距规则 '+rule+' nm')+R(500,25,(m<0?'重叠 ':bad?'违例 ':'合格 ')+Math.abs(m)+' nm',bad?orange:teal)+
     metal(-1)+metal(1)+(s<0?rect(156,122+inner,156,-2*inner,orange):'')+
     (gap<rule?rect(52,119,416,6,orange):s<rule?rect(156,119,156,6,orange):'')+
     cursor(x,40,164)+line('M'+(x-10)+' '+(122-.23*m)+'h20M'+(x-10)+' '+(122+.23*m)+'h20',bad?orange:teal,4)+
     [0,2,5,8].map(n=>label(52+52*n,233,n+' μm',muted,17)).join('')
   return [draw,'沿线 '+val(8*t,'μm')+'。两边各外扩 '+bulge+' nm，中段净距 '+s+' nm。橙色标出违例区。']
 },'检查位置')
 scene('fitclip','模型边界',({amp,gain,sr},t)=>{
   const time=5*t,a=amp*gain,k=Math.max(0,a/sr-.5),linear=a*(1-Math.exp(-2*time))
   const raw=time<k?time*sr:a-(a-k*sr)*Math.exp(-2*(time-k)),y=Math.min(2,raw)
   const top=Math.max(2.4,a),u=158,range=316,limit=u+range*2/top
   const state=raw>=2?'限幅':time<k?'限速爬升':'指数建立'
   const draw=box(18,13,121,42,v(amp),soft,blue)+arrow(140,34,168,34)+box(170,13,119,42,'增益 ×'+gain,mint,teal)+
     arrow(290,34,319,34)+box(322,13,181,42,'目标 '+v(a))+
     L(21,88,'时间 '+val(time,'μs'),muted)+R(498,88,'压摆率 '+val(sr,'V/μs'),muted)+
     [linear,y].map((n,i)=>{const y=119+58*i,c=i?teal:blue
        return L(19,y+6,i?'受限模型':'线性模型',c)+rect(u,y-10,range,20,grey,'none',3)+
          rect(u,y-10,range*n/top,20,c,'none',3)+R(474,y+34,v(n),c)
     }).join('')+dash(limit,161,limit,192,orange)+L(18,237,'当前阶段 · '+state,raw>=2?orange:teal)+R(499,237,'橙线为 2 V 上限',orange)
   return [draw,'阶跃慢放。两模型的时间常数均为 0.5 μs，此时输出相差 '+v(linear-y)+'。']
 },'瞬态时间')
 scene('timing','时序检查窗',({period,max,min,skew},t)=>{
   const end=Math.max(period+skew,max)+100,x=a=>109+381*(a+250)/(end+250),now=t*(end+250)-250
   const setup=period+skew-100-max,hold=min-skew-50
   const band=(l,r,y,valid)=>rect(x(l),y,x(r)-x(l),44,valid?mint:sand,valid?teal:orange)
   const edge=(a,y,c)=>line('M109 '+y+'H'+x(a)+'v-23H490',c,3)
   const lane=(name,d,y,limit,pass)=>{
     const col=pass?teal:orange
     return L(14,y-4,name)+edge(d,y,blue)+dot(x(d),y-12,4,blue)+
       line('M'+x(d)+' '+(y+12)+'H'+x(limit),col,3)+dot(x(limit),y+12,3,col)
   }
   const draw=L(14,24,'发射沿 0 ps',muted)+R(503,24,'当前 '+ps(now),violet)+
    L(14,68,'接收钟')+line('M109 73H'+x(skew)+'V48H'+x(skew+period/2)+'V73H'+x(skew+period)+'V48H490',ink,2.7)+
    band(skew,skew+50,86,hold>=0)+band(period+skew-100,period+skew,145,setup>=0)+
    dash(x(0),37,x(0),196)+dash(x(skew),45,x(skew),131)+dash(x(period+skew),45,x(period+skew),191)+
    lane('最快路径',min,115,skew+50,hold>=0)+lane('最慢路径',max,175,period+skew-100,setup>=0)+cursor(x(now),38,158)+
    box(14,205,237,39,'保持裕量 '+ps(hold),hold<0?sand:mint,hold<0?orange:teal)+
    box(267,205,237,39,'建立裕量 '+ps(setup),setup<0?sand:mint,setup<0?orange:teal)
   return [draw,'同一次发射的两种到达时间。首沿后 50 ps 检查保持，次沿前 100 ps 检查建立。']
 },'时钟慢放')
 scene('fanout','缓冲链逐级延时',({load,stages:n,p},t)=>{
   const F=2**load,r=F**(1/n),even=n*(p+r),same=n*p+n-1+F,now=t*same
   const chain=(y,equal)=>{
     const pitch=410/n,c=equal?teal:blue,d=equal?even:same
     const gates=seq(n,i=>{
       const a=equal?i*(p+r):i*(p+1),dt=equal?p+r:p+(i===n-1?F:1)
       const f=clamp((now-a)/dt),h=10+(equal?12*i/n*load/8:0),x=26+(i+.5)*pitch
       return place(x,y,fill('M-16 -'+h+'V'+h+'L15 0',f>=1?c:white,c)+
         (f>0&&f<1?dot(-13+f*26,0,4,c):''))
     })
     return L(18,y-33,equal?'等倍率 · 每级 '+fmt(r)+' 倍':'同尺寸 · 末级 '+F+' 倍',c)+
       R(501,y-33,fmt(d)+' τ',c)+line('M20 '+y+'H464',ink,2.2)+gates+
       cap(464,y,52,90,c)+ground(464,y+52)+dot(464,y,5,now>=d?c:white,c)+
       gauge(22,y+29,406,now/d,c)
   }
   const draw=chain(57,true)+chain(169,false)+L(17,245,'当前 '+fmt(now)+' τ',violet)+label(311,245,'负载 '+F+' 倍',muted,17)
   return [draw,'延时慢放。三角形示意门尺寸，填色表示该级完成。每级单独计入 '+fmt(p)+' τ 寄生延时。']
 },'路径时间')
 scene('pipeline','两级流水线',({split,reg,n},t)=>{
   const a=split*8,b=800-a,cycle=Math.max(a,b)+reg,duration=cycle*(n+1),now=duration*t
   const k=Math.min(n,Math.floor(t*(n+1))),phase=clamp(t*(n+1)-k),done=Math.min(n,Math.max(0,Math.floor(t*(n+1))-1))
   const stage=(i,d,y)=>{
     const j=k+1-i,busy=j>0&&j<=n,c=i?teal:blue,w=288*d/cycle,r=288*reg/cycle
     return L(16,y+25,i?'后级':'前级',c)+box(72,y,107,38,busy?'指令 '+j:'空闲',busy?(i?mint:soft):grey,busy?c:muted)+
       rect(201,y,288,38,grey,'none',3)+(busy?rect(201,y,w,38,i?mint:soft,c)+rect(201+w,y,r,38,sand,orange):'')+
       cursor(201+288*phase,y-5,48)
   }
   const draw=L(16,25,'第 '+(k+1)+' / '+(n+1)+' 拍')+R(501,25,'时钟周期 '+ps(cycle),blue)+
     stage(0,a,51)+stage(1,b,119)+
     L(16,187,'逻辑 '+fmt(a)+' / '+ps(b),muted)+R(499,187,'橙色 · 寄存器 '+ps(reg),orange)+
     gauge(17,203,481,done/n,teal)+L(16,242,'完成 '+done+' / '+n+' 条',teal)+R(499,242,'已用 '+ns(now/1000))
   return [draw,'首拍填充，末拍排空。灰色空余由较慢一级决定，整批耗时 '+ns(duration/1000)+'。']
 },'执行进度',8)
 scene('wire','互连等效网络',({length,r,c})=>{
   const Rw=1000*length*r,Cw=1000*length*c
   // Four equally weighted midpoint taps exactly reproduce the distributed term R*C/2.
   const delay=k=>(100*(50+Cw)+Rw*(50+k*Cw))/1000
   const branch=(x,y,c)=>dot(x,y,4,c)+cap(x,y,44,90,c)+ground(x,y+44)
   const row=(y,dist)=>{
     const c=dist?teal:blue
     return L(14,y-20,dist?'均布 · 四个等权中点':'集中 · 线电容移至末端',c)+R(503,y-20,ps(delay(dist ? .5 : 1)),c)+
       dot(22,y,5,white,ink)+resistor(22,y,78)+
       (dist?seq(5,i=>resistor(100+75*i,y,75,0,c))+seq(4,i=>branch(175+75*i,y,c)):
        line('M100 '+y+'h111',c,2.6)+resistor(211,y,115,0,c)+line('M326 '+y+'H475',c,2.6)+branch(400,y,c))+
       branch(475,y,ink)+label(60,y+37,'100 Ω',ink,17)+label(475,y+83,'50 fF',ink,16)+
       label(270,y+82,dist?'每支 '+val(Cw/4,'fF',3):'末端另加 '+val(Cw,'fF'),c,17)
   }
   const draw=row(40,true)+row(164,false)
   return [draw,'总线阻 '+val(Rw,'Ω')+'。两端小段电阻各为中段一半，分布模型的一阶矩少 '+ps(Rw*Cw/2000)+'。']
 },'')
 scene('irdrop','供电线取电位置',({width,sheet,current},t)=>{
   const r=sheet/width,d=current*r,h=10+width*3,x=70+394*t
   const track=(y,many)=>{
     const c=many?teal:blue,bg=many?mint:soft,drop=d*(many?t-t*t/2:t),local=current*(many?1-t:1)
     return L(18,y-30,many?'沿线均匀取电':'末端集中取电',c)+R(501,y-30,'局部电流 '+val(local,'mA'),c)+
      rect(70,y-h/2,394,h,bg,c,2)+L(15,y+6,'1 V',ink,17)+
      seq(25,i=>rect(70+i*15.76,y-h/2,15.77,h,orange,'none',0,'opacity="'+(.8*d/500*((i+.5)/25-(many ? .5 : 0)*((i+.5)/25)**2))+'"'))+
      (many?seq(7,i=>arrow(98+56*i,y+h/2,98+56*i,y+37,c,2)):arrow(464,y+h/2,464,y+37,c))+
      cursor(x,y-h/2-5,h+10)+R(500,y+61,'局部压降 '+val(drop,'mV'),c)
   }
   const draw=track(53,false)+track(174,true)+L(18,235,'距离 '+val(t*1000,'μm'),violet)
   return [draw,'稳态沿线扫描。全线 '+val(r,'Ω')+'，紫线处电压分别为 '+v(1-d*t/1000)+'、'+v(1-d*(t-t*t/2)/1000)+'。']
 },'扫描位置')
 scene('stub','行波与反射',({len,load,tr},t)=>{
   const delay=len/15,gamma=(load-50)/(load+50),now=t*(tr+2*delay)*1.08
   const step=x=>.5*clamp(x/tr),incident=u=>step(now-delay*u),reflected=u=>gamma*step(now-delay*(2-u))
   const wave=(y,fn,c)=>{
     const pts=seq(121,i=>(i?'L':'M')+(68+3.2*i)+' '+(y-74*fn(i/120)))
     return dash(68,y,452,y)+line(pts,c,3.8)
   }
   const mark=(x,y,c)=>x<0||x>1?'':dot(68+384*x,y,5,c,white)
   const draw=L(15,24,'源端 50 Ω',ink)+label(260,24,'传输线 '+val(len,'cm'),muted,18)+R(504,24,'负载 '+val(load,'Ω'))+
     arrow(182,46,338,46,blue)+L(12,86,'入射',blue)+wave(105,incident,blue)+mark(now/delay,105,blue)+
     (gamma?arrow(338,125,182,125,orange):label(260,131,'终端匹配',teal,17))+
     L(12,165,'反射',orange)+wave(166,reflected,orange)+(gamma?mark(2-now/delay,166,orange):'')+
     dash(68,62,68,204)+dash(452,62,452,204)+
     box(11,211,150,35,v(incident(0)+reflected(0)),soft,blue)+label(260,234,ns(now),muted,18)+
     box(359,211,150,35,v(incident(1)+reflected(1)),mint,teal)
   return [draw,'行波电压慢放。单程 '+ns(delay)+'，反射系数 '+fmt(gamma,3)+'。两端读数为入射与反射的和。']
 },'传播时间')
}

;
'use strict'
window.sceneAnalog=({scene,fmt,hz,blue,ink,teal,orange,muted,soft,mint,sand,grey,white,violet,pi,sin,cos,clamp,seq,line,rect,dot,label,box,arrow,flow,place,ground,resistor,cap,sw,op,gauge})=>{
 const val=(x,y,n,c=ink)=>label(x,y,n,c,18)
 const dash='stroke-dasharray="5 6"'
 const curve=(n,p,c,w=3)=>line(seq(n+1,i=>(i?'L':'M')+p(i/n).map(x=>fmt(x,2)).join(' ')),c,w)
 const eps=rp=>Math.expm1(rp*Math.LN10/10)
 const loss=(e,z)=>10*Math.log10(1+e*z*z)
 scene('biquad','极点与峰化',({q,f})=>{
  const z=1/(2*q),b=Math.sqrt(Math.abs(1-z*z)),a=1-2*z*z
  const sc=78/Math.max(1,(z+b*(z>1))/2.58),x=245-sc*z
  const pole=(x,y)=>line('M'+(x-6)+' '+(y-6)+'l12 12m0 -12l-12 12',orange,4)
  const draw=val(138,24,'极点平面  s / ω₀',ink)+
   arrow(20,134,279,134,muted,1.8)+arrow(245,222,245,40,muted,1.8)+
   line('M245 '+(134-sc)+'a'+sc+' '+sc+' 0 0 0 0 '+(2*sc),blue,2,dash)+
   val(267,55,'虚',muted)+val(274,158,'实',muted)+
   (z<1?line('M245 134L'+x+' '+(134-sc*b)+'M245 134L'+x+' '+(134+sc*b),teal,2)+pole(x,134-sc*b)+pole(x,134+sc*b):pole(x-sc*b,134)+pole(x+sc*b,134))+
   val(139,242,z>1?'两个负实极点':z===1?'重合的负实极点':'共轭复极点',orange)+
   box(303,26,202,45,'固有频率 '+f+' kHz')+val(404,106,'在 f₀ 处',muted)+label(404,136,fmt(q)+' 倍',blue,23)+
   val(404,184,'最大增益位置',muted)+label(404,218,a>0?hz(f*1e3*Math.sqrt(a)):'直流',teal,22)
  return [draw,'虚线为单位半圆。'+(a>0?'Q 超过 1/√2，峰值频率低于固有频率。':'当前无峰化，最大幅度出现在直流。')]
 },'')
 scene('damping','阶跃后的输出电压',({q,f},t)=>{
  const z=1/(2*q),b=Math.sqrt(Math.abs(1-z*z)),u=2*pi*f*t
  const v=z===1?1-(1+u)*Math.exp(-u):z<1?1-Math.exp(-z*u)*(Math.cos(b*u)+z/b*Math.sin(b*u)):
   1-((z+b)*Math.exp((-z+b)*u)-(z-b)*Math.exp((-z-b)*u))/(2*b)
  const x=42+218*v,m=z<1?1+Math.exp(-pi*z/b):1
  const draw=box(19,17,121,45,'阶跃 1 V')+arrow(140,40,184,40)+box(185,17,151,45,'二阶低通',mint,teal)+arrow(336,40,373,40,teal)+
   box(374,17,127,45,fmt(v,3)+' V',v>1?sand:soft,v>1?orange:blue,20)+
   val(112,101,fmt(t*1e3,1)+' µs')+val(390,101,z>1?'过阻尼':z===1?'临界阻尼':'欠阻尼',teal)+
   rect(42,146,436,24,grey)+rect(260,146,218,24,sand)+rect(42,146,218*v,24,v>1?orange:blue)+
   line('M260 132V181',ink,2,dash)+(m>1.003?line('M'+(42+218*m)+' 140v36',orange,3):'')+
   arrow(x,113,x,141,ink)+val(42,204,'0 V')+val(260,204,'稳态 1 V')+val(478,204,'2 V')+
   val(260,239,z<1?'首峰 '+fmt(m,4)+' V  ·  '+fmt(500/(b*f))+' µs':'输出单调趋向稳态',orange)
  return [draw,'慢放 1 ms，指针表示输出。'+(z<1&&500/(b*f)>1e3?'首峰在当前时间窗外。':'保持 Q 不变，改变固有频率比较到达稳态的速度。')]
 },'阶跃时间',9)
 scene('order','低通级联分解',({rp,ratio,loss:target})=>{
  const a=Math.sqrt(eps(target)/eps(rp))
  const b=Math.ceil(Math.log(a)/Math.log(ratio)-1e-12),c=Math.ceil(Math.acosh(a)/Math.acosh(ratio)-1e-12)
  const draw=val(260,25,'阻带边缘 '+fmt(ratio)+' fₚ   ·   衰减至少 '+target+' dB')+
   seq(2,i=>{
    const n=i?c:b,y=61+i*86,p=Math.floor(n/2),k=p+n%2,w=Math.min(74,462/k),col=i?orange:blue
    const l=loss(eps(rp),i?Math.cosh(n*Math.acosh(ratio)):ratio**n)
    return val(118,y,(i?'切比雪夫 I 型':'巴特沃斯')+'  '+n+' 阶',col)+val(387,y,'衰减 '+fmt(l)+' dB',col)+
     arrow(21,y+30,499,y+30,muted,2)+seq(k,j=>{
      const x=260+w*(j-k/2)+2
      return rect(x,y+13,w-4,34,j===p?mint:i?sand:soft,j===p?teal:col,3)+(w>=29?val(x+w/2-2,y+36,j===p?'1':'2',j===p?teal:col):'')
     })
   })+val(260,234,'每格代表二阶节，绿色表示附加的一阶节',muted)
  return [draw,'巴特沃斯需要 '+Math.floor(b/2)+' 个二阶节，切比雪夫需要 '+Math.floor(c/2)+' 个。奇数阶各补一个一阶节。']
 },'')
 scene('ripple','通带极值与阻带衰减',({n,rp,zoom})=>{
  const e=eps(rp),b=loss(e,2**n),c=loss(e,Math.cosh(n*Math.acosh(2)))
  const y=zoom?95:95*rp/3
  const draw=val(260,25,'切比雪夫 I 型  ·  '+(zoom?'放大通带':'通带极值'))+
   rect(105,48,380,y,sand)+line('M105 48H485M105 143H485',muted,1.4,dash)+
   val(52,54,'0 dB')+val(52,149,'−'+(zoom?fmt(rp):3)+' dB')+
   curve(140,u=>[105+380*u,48+y*loss(e,Math.cos(n*Math.acos(u)))/rp],orange,2.4)+
   seq(n+1,i=>dot(105+380*Math.cos(pi*i/(2*n)),48+(i%2?0:y),4,i%2?teal:orange))+
   val(105,174,'直流')+val(485,174,'fₚ')+val(273,175,'2fₚ 处衰减',muted)+
   seq(2,i=>val(81,205+34*i,i?'切比雪夫':'巴特沃斯',i?orange:blue)+gauge(153,193+34*i,235,(i?c:b)/90,i?orange:blue)+val(455,205+34*i,fmt(i?c:b)+' dB'))
  return [draw,'绿点为通带的 0 dB 峰值。'+(n%2?'奇数阶直流处无衰减。':'偶数阶直流处衰减 '+fmt(rp)+' dB。')+'下方按 90 dB 满格。']
 },'')
 scene('slew','瞬时斜率与压摆极限',({amp,khz,sr},t)=>{
  const peak=2*pi*khz*amp/1000,d=peak*cos(t),x=260+14*d,w=14*sr
  const col=Math.abs(d)>sr?orange:teal
  const draw=val(121,27,'目标正弦  '+khz+' kHz',blue)+val(378,27,'斜率 '+fmt(d)+' V/µs',col)+
   line('M24 89H230',muted,1.3,dash)+curve(96,u=>[24+206*u,89-22*amp*sin(u)],blue)+
   dot(24+206*t,89-22*amp*sin(t),6,col)+
   box(264,59,236,56,'极限 ±'+fmt(sr)+' V/µs',mint,teal,20)+
   rect(50,172,420,22,sand)+rect(260-w,172,2*w,22,mint,teal)+line('M260 166V200',ink,2)+arrow(x,139,x,182,col,4)+
   val(68,223,'−15')+val(260,223,'0 V/µs')+val(452,223,'+15')
  return [draw,'绿色为可跟随斜率范围。'+(peak>sr?'部分相位超出范围，要求峰值 '+fmt(peak)+' V/µs。':'整个周期都在范围内。')]
 },'目标正弦相位')
 scene('gaintrade','两路反馈放大器',({a,b,gb})=>{
  const fa=20/a,fb=gb/b
  const draw=seq(2,i=>{
   const y=44+108*i,g=i?b:a,c=i?orange:blue,bw=i?fb:fa
   return val(43,y+6,i?'B':'A',c)+arrow(65,y-10,94,y-10,c)+line('M95 '+(y-33)+'v76l87 -38Z',c,3)+
    label(106,y-4,'+',c,16)+label(106,y+23,'−',c,16)+label(134,y+10,'×'+g,c,16)+line('M182 '+(y+5)+'h24v53h-24',c,2)+
    box(88,y+45,94,32,'β = 1/'+g,i?sand:soft,c,17)+line('M88 '+(y+61)+'H68v-42',c,2)+arrow(68,y+19,95,y+19,c,2)+
    val(364,y-11,'增益带宽积 '+(i?gb:20)+' MHz',ink)+
    gauge(239,y+12,252,bw/Math.max(fa,fb),c)+val(369,y+57,'闭环带宽  '+fmt(bw,3)+' MHz',c)
  })
  return [draw,'反馈系数 β 取闭环增益的倒数。'+(a===b?'增益相同，带宽比等于增益带宽积之比。':'先把两路增益调成相同，再比较带宽条。')]
 },'')
 scene('adc','采样保持与输出码',({n,fin,fs},t)=>{
  const k=Math.min(7,Math.floor(t*8)),v=1.65+1.4*sin(k*fin/fs+1/12),step=3.3/2**n
  const code=Math.floor(v/step),hold=(code+.5)*step,bits=code.toString(2).padStart(n,'0')
  const draw=val(86,28,hz(fin),blue)+val(259,28,'采样序号 '+k)+val(430,28,fmt(fs/1e3)+' kS/s',teal)+
   line('M31 78H100M151 78H244M354 78H486')+sw(100,78,51,8*t-k<.18)+
   cap(193,78,52)+dot(193,78)+ground(193,130)+box(244,55,110,46,n+' 位 ADC')+
   val(74,119,fmt(v,4)+' V',blue)+val(425,119,fmt(hold,4)+' V',teal)+
   val(74,146,'采样值',muted)+val(425,146,'码中心',muted)+
   seq(n,i=>box(260+39*(i-n/2),166,35,39,bits[i],bits[i]==='1'?mint:grey,bits[i]==='1'?teal:muted,21))+
   val(260,237,'十进制码 '+code+'  ·  量化误差 '+fmt(1000*(hold-v),3)+' mV')
  return [draw,'依次取前 8 个样本。每个周期先采样再保持，码中心与采样值相差至多半个码宽。']
 },'采样时序',9)
 scene('ladder','四位 DAC 的权重求和',({code,v,err})=>{
  const weights=[8+.08*err,4,2,1],shift=1+.08*err,out=(code+(code>=8?.08*err:0))*v/16
  const draw=val(250,24,'位权（LSB）  ·  参考电压 '+fmt(v)+' V')+seq(4,i=>{
   const x=74+124*i,on=code>>(3-i)&1,c=on?i===0?orange:blue:muted
   return box(x-41,42,82,36,'b'+(3-i)+' = '+on,on?i===0?sand:soft:grey,c)+line('M'+x+' 78v20',c,2)+
    box(x-46,98,92,37,'× '+fmt(weights[i]),white,c,19)+line('M'+x+' 135v21',c,on?4:1.6)+dot(x,156,4,c)
  })+line('M74 156H446M260 156V174')+box(160,174,200,40,'合计 '+fmt(out,4)+' V',mint,teal,20)+
   val(260,242,'0111 → 1000  步长 '+fmt(shift)+' LSB',shift<0?orange:ink)
  return [draw,'灰色位不参与求和。最高位权重 '+fmt(weights[0])+' LSB，'+(shift<0?'不足以补偿撤掉的 7 LSB。':'可补偿撤掉的 7 LSB。')]
 },'')
 scene('fft','记录边界的相位衔接',({fin,p},t)=>{
  const n=2**p,m=n*fin/64,res=m-Math.round(m),ok=Math.abs(res)<1e-9,k=Math.round(n*t)
  const pt=(j,r)=>[126+r*cos(j*fin/64),126-r*sin(j*fin/64)],c=ok?teal:orange
  const draw=dot(126,126,91,soft,blue)+line('M24 126H229M126 25V228',muted,1.4,dash)+
   seq(n,i=>dot(...pt(i,84),2.6,i<k?blue:muted))+dot(217,126,8,blue)+
   dot(...pt(n,91),10,'none',c)+arrow(126,126,...pt(k,76),ink,3)+dot(126,126)+
   val(373,33,n+' 点  ·  '+fmt(m,3)+' 周期')+val(373,72,'蓝点  起点 k = 0',blue)+
   val(373,107,'圆环  边界 k = '+n,c)+val(373,145,'相位差 '+fmt(res*360,1)+'°',c)+
   box(267,168,211,42,ok?'首尾相干':'相位不连续',ok?mint:sand,c,20)+val(126,244,'指针  k = '+k)
  return [draw,'比较 k = 0 与下一段起点 k = N 的相位。'+(ok?'恰好相差整数圈。':'偏离最近频格 '+fmt(res,3)+' 格。')]
 },'记录位置',8)
 scene('leakage','频格内的加权相量',({off,n,bin},t)=>{
  const delta=off-bin,k=Math.floor(t*n),db=x=>fmt(20*Math.log10(Math.max(10**(-4.5),x)),1)
  const draw=seq(2,j=>{
   const c=j?orange:blue,x=j?388:132
   let re=0,im=0,rx=0,ry=0
   const path=seq(n,i=>{
    const a=delta*i/n,w=(j?1-cos(i/n):1)/n
    re+=w*cos(a);im+=w*sin(a)
    if(i<k){rx=re;ry=im}
    return 'L'+fmt(x+87*re)+' '+fmt(129-87*im)
   })
   return val(x,24,j?'周期 Hann 窗':'矩形窗',c)+dot(x,129,87,white,grey)+
    line('M'+(x-87)+' 129h174M'+x+' 42v174',grey,2)+
    line('M'+x+' 129'+path,c,2.4)+line('M'+x+' 129l'+87*rx+' '+(-87*ry),ink,2.4)+
    dot(x+87*rx,129-87*ry,5,ink)+dot(x+87*re,129-87*im,6,c)+val(x,242,'终值 '+db(Math.hypot(re,im))+' dB',c)
  })
  return [draw,'第 +'+bin+' 格，黑点为前 '+k+' 项归一化相量和。终点离圆心越近，该格分量越小。']
 },'加窗累加')
 scene('enob','误差功率分配',({n,noise,thd})=>{
  const v=[2e6/(2**n*Math.sqrt(12)),noise,1e6*Math.SQRT1_2*10**(thd/20)],r=Math.hypot(...v)
  const names=['量化噪声','额外噪声','谐波失真'],colors=[blue,teal,orange]
  let x=25
  const draw=val(87,28,'误差来源')+val(256,28,'有效值 (µV)')+val(433,28,'功率占比')+seq(3,i=>{
   const y=65+i*38,f=(v[i]/r)**2,w=470*f,c=colors[i],left=x
   x+=w
   return dot(30,y-6,6,c)+val(99,y,names[i],c)+val(256,y,fmt(v[i],2),ink)+val(433,y,fmt(100*f,2)+'%',c)+rect(left,164,w,28,c)
  })+label(260,230,'合成误差 '+fmt(r,2)+' µV RMS',ink,20)
  return [draw,'各项按功率相加。当前主要限制来自'+names[v.indexOf(Math.max(...v))]+'，试着只增加标称位数。']
 },'')
 scene('walden','从功耗到每步能耗',({fs,p,n})=>{
  const e=1e3*p/fs,f=1e3*e/2**n,c=f>100?orange:teal
  const draw=box(21,12,225,47,'功耗  '+fmt(p)+' mW')+arrow(133,59,133,91)+box(21,93,225,47,'每次转换 '+fmt(e,3)+' pJ',mint,teal,18)+
   val(345,79,'÷ '+fs+' MS/s',blue)+arrow(133,140,133,172,teal)+val(345,157,'÷ '+fmt(2**n,2)+' 等效步',muted)+
   box(21,174,478,44,fmt(f,3)+' fJ/步  ·  基准的 '+fmt(f/100,4)+' 倍',f>100?sand:mint,c,20)+
   val(260,245,'基准 100 fJ/步  ·  ENOB '+fmt(n)+' 位')
  return [draw,'固定总功耗与采样率，有效位数增加 1 位，等效步数翻倍，每步能耗减半。']
 },'')
 scene('psrr','供电纹波耦合路径',({r,a,n})=>{
  const v=1e3*r*10**(-a/20),lsb=2048e3/2**n,db=20*Math.log10(v/lsb)
  const x=42+(db+96)*436/160,c=db>0?orange:teal
  const draw=box(14,18,132,48,'电源纹波')+arrow(146,42,183,42)+box(184,18,152,48,'抑制 '+a+' dB',mint,teal)+
   arrow(336,42,373,42,teal)+box(374,18,132,48,n+' 位 ADC')+
   val(81,97,r+' mVpp',blue)+val(261,97,fmt(v,2)+' µVpp',teal)+val(437,97,fmt(lsb,2)+' µV/码',ink)+
   val(260,137,'耦合峰峰值 / 码宽  '+fmt(db)+' dB',c)+
   rect(42,180,261.6,18,mint)+rect(303.6,180,174.4,18,sand)+line('M303.6 174v30',ink,3)+
   arrow(x,150,x,190,c,4)+val(48,229,'−96')+val(304,229,'0 dB = 1 LSB')+val(474,229,'64')
  return [draw,'指针为耦合纹波相对码宽的分贝值。'+(db>0?'已超过一个码宽。':'当前未超出一个码宽。')]
 },'')
}

;
'use strict'
// Plan view only. Both drawings use the same nets, with source on the left in the layout.
// Width is the vertical active span crossed by the gate; length is its horizontal span.
window.drawChipDesign=(kit,s,t,m)=>{
  const {rect,line,dot,label,seq}=kit
  const ink='#163457',blue='#185bc8',teal='#008777',orange='#c45319',muted='#54708c'
  const paper='#fff',metal='#a6bed8',off='#7188a1',poly='#ffd1a7'
  const high=Number(s.vin)===0, live=high?teal:blue, p=high?teal:off, n=high?off:blue
  const number=x=>String(+Number(x).toFixed(2))
  const um=x=>number(x)+' μm'
  const phase=(a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)))
  const fade=(a,svg)=>'<g opacity="'+a+'">'+svg+'</g>'
  const tag=(x,y,str,c=ink,z=22)=>label(x,y,str,c,z)
  const dashed='stroke-dasharray="6 6"'
  // Moving beads indicate only a charging/discharging transient, not steady DC current.
  const pathPulse=d=>{
    const f=phase(.57,.975)
    if(f===0||f===1)return ''
    return fade(Math.min(1,8*f,8*(1-f)),line(d,paper,4.2,
      'stroke-dasharray="2 24" stroke-dashoffset="'+(-208*f)+'"'))
  }

  // Logic-style MOS symbols: a separated gate plate and channel, with a bubble on PMOS.
  const mos=(y,upper,on,c)=>{
    const y0=y-30,y1=y+30
    return line('M181 '+y0+'H148V'+y1+'H181',c,on?6:3)+
      line('M148 '+(y0-6)+'V'+(y1+6),c,on?6:3)+
      line('M131 '+(y0+1)+'V'+(y1-1),orange,4)+
      (upper?dot(123,y,8,paper,orange):'')+
      tag(265,y+(upper?-6:19),upper?'PMOS':'NMOS',c,23)+tag(265,y+(upper?20:45),on?'导通':'截止',c,21)+
      tag(200,y0-4,upper?'S':'D',muted,18)+tag(200,y1+12,upper?'D':'S',muted,18)
  }
  const route=high?'M181 44V83H148V143H181V201H290V242':
    'M290 242V201H181V258H148V318H181V360'
  let diagram=tag(181,26,'VDD  '+number(s.vdd)+' V',ink,22)+
    line('M151 42H211',ink,4)+line('M181 42V83M181 143V201',p,high?6:3)+
    line('M181 201V258M181 318V360',n,high?3:6)+
    line('M154 360H208M163 368H199M172 376H190',ink,3.4)+tag(181,402,'GND',ink,21)+
    line('M115 113H82V288H131M68 201H82',orange,3.8)+dot(82,201,5,orange)+
    tag(37,209,'A = '+(high?'0':'1'),orange,22)+
    mos(113,true,high,p)+mos(288,false,!high,n)+
    line('M181 201H290V242',live,6)+dot(181,201,6,live)+
    tag(260,186,'Y = '+(high?'1':'0'),live,25)+
    line('M267 242H313',live,4)+line('M267 253H313M290 253V266M275 266H305M282 273H298M287 280H293',ink,3)+
    tag(241,253,'C<tspan dy="5" font-size="18">L</tspan>',ink,21)+pathPulse(route)
  // Two distinct active regions, joined electrically only by metal. The common poly
  // has a wider landing pad for the input contact in the field between the devices.
  const scale=18,gate=557,len=scale*s.len,wp=2*s.ratio,wn=2
  const left=gate-len/2,right=gate+len/2,pg=120,ng=298,source=473,drain=641
  const gateAlpha=.12+.88*phase(.025,.25),viaAlpha=phase(.24,.45),wireAlpha=phase(.39,.61)
  const well=rect(364,48,326,154,'#eefaf6',teal,9,dashed)+tag(403,72,'N 阱',teal,19)+
    tag(408,338,'P 衬底',muted,19)
  const active=(y,w,isP)=>{
    const h=w*scale,c=isP?teal:blue
    const a=rect(438,y-h/2,238,h,isP?'#beebdf':'#ccdefb',c)+
      tag(405,y+8,isP?'P⁺':'N⁺',c,23)+tag(510,y+h/2+20,'S',c,19)+tag(604,y+h/2+20,'D',c,19)
    // The W bracket is perpendicular to the indicated source-to-drain path.
    return a+line('M696 '+(y-h/2)+'h14m-7 0v'+h+'m-7 0h14',ink,2.2)+
      tag(750,y-3,isP?'Wₚ':'Wₙ',ink,21)+tag(750,y+22,um(w),c,20)
  }
  const gateShape=rect(left,55,len,278,poly,orange)+rect(542,205,30,30,poly,orange,2)
  const lengthMark=tag(457,264,'L = '+um(s.len),orange,21)+
    line('M'+(left-20)+' 257H'+left+'l-6 -4m6 4l-6 4M'+(right+20)+' 257H'+right+'l6 -4m-6 4l6 4',ink,2)
  const contact=(x,y)=>rect(x-6,y-6,12,12,paper,ink,1)+rect(x-3,y-3,6,6,ink)
  const taps=(x,y,count)=>seq(count,i=>contact(x,y+(i-(count-1)/2)*20))
  const count=Math.floor((wp*scale-22)/20)+1,reach=10*(count-1)
  const wiring=(d)=>line(d,muted,21)+line(d,metal,18)
  const rails=rect(365,13,408,25,'#d8e6f4',muted,2)+rect(365,352,408,25,'#d8e6f4',muted,2)+
    tag(414,33,'VDD',ink,19)+tag(414,372,'GND',ink,19)
  const metalLayer=wiring('M473 30V'+(pg+reach)+'M473 298V360')+
    wiring('M641 '+(pg-reach)+'V298M641 220H726')+
    wiring('M408 220H557')+rails+tag(384,228,'A',orange,24)+tag(754,228,'Y',live,24)
  const layoutPath=high?'M473 25V120H641V220H726':'M726 220H641V298H473V364'
  const onPath=fade(phase(.48,.62),line(layoutPath,live,8)+pathPulse(layoutPath))
  const contacts=taps(source,pg,count)+taps(drain,pg,count)+contact(source,ng)+
    contact(drain,ng)+contact(gate,220)
  const layout=well+active(pg,wp,true)+active(ng,wn,false)+fade(gateAlpha,gateShape+lengthMark)+
    fade(wireAlpha,metalLayer)+onPath+fade(viaAlpha,contacts)+
    tag(569,405,'有源区俯视示意，省略体接触',muted,19)
  return diagram+line('M343 20V395','#d5e2ef',1.8)+layout
}

;
'use strict'
// A magnified plan view changes into a section through the two supply pads.
// Die, loop and lead dimensions are illustrative. Electrical values come from the model.
window.drawChipPackage=(kit,s,t,m)=>{
  const {rect,line,dot,label,seq}=kit
  const ink='#163457',blue='#185bc8',teal='#008777',orange='#c45319',muted='#54708c'
  const gold='#efaf32',goldEdge='#a86008',copper='#df854b',metal='#b5cbe0',paper='#fff'
  const phase=(a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)))
  const ease=(a,b)=>{const u=phase(a,b);return u*u*(3-2*u)}
  const group=(svg,attrs)=>'<g '+attrs+'>'+svg+'</g>'
  const fade=(a,svg)=>a<=0?'':a>=1?svg:group(svg,'opacity="'+a+'"')
  const move=(x,y,svg)=>group(svg,'transform="translate('+x+' '+y+')"')
  const path=(d,fill,c='none')=>'<path d="'+d+'" fill="'+fill+'" stroke="'+c+'" stroke-width="2" stroke-linejoin="round"/>'
  const text=(x,y,name,c=ink,z=22)=>label(x,y,name,c,z)
  const callout=(x,y,d,txt,X,Y,c=muted)=>line('M'+x+' '+y+d,c,2)+dot(x,y,3.8,c)+text(X,Y,txt,ink)
  const head=t<.23?'晶圆切割':t<.5?'固晶':t<.81?'引线键合':'塑封'
  const half=135+4*(s.die-2),pad=400-half+27
  let g=rect(30,18,6,24,blue,'none',3)+label(49,39,head,ink,24,'start')+
    label(768,38,t<.26?'俯视 · 裸片放大':'剖面示意 · 仅画出两根电源引脚',muted,20,'end')

  // The chosen die is bounded by two horizontal and two vertical saw streets.
  if(t<.32){
    const R=112+21*(s.wafer-150)/150,pitch=2*R*(m.pitch||s.die+.1)/s.wafer
    const n=Math.floor(R/pitch+.5),h=pitch/2
    const grid=seq(n*2,i=>{
      const a=(i-n+.5)*pitch,k=Math.sqrt(Math.max(0,R*R-a*a))
      return 'M'+a+' '+(-k)+'V'+k+'M'+(-k)+' '+a+'H'+k
    })
    let wafer=dot(0,0,R+5,'#e0eaf8',muted)+dot(0,0,R,'#789fc9')+
      line(grid,'#deedf9',Math.min(1.3,pitch*.2))+
      dot(0,R+3,4,paper)+rect(-h,-h,pitch,pitch,'#ffb45c',orange)
    const cut=ease(0,.115),cross=ease(.115,.23),k=Math.sqrt(R*R-h*h),kerf=Math.min(2,pitch*.45)
    wafer+=seq(2,i=>{
      const a=i?h:-h,v=-k+2*k*cut,u=-k+2*k*cross
      return (cut?line('M'+a+' '+(-k)+'V'+v,paper,kerf):'')+
        (cross?line('M'+(-k)+' '+a+'H'+u,paper,kerf):'')+
        (cut>0&&cut<1?dot(a,v,3,orange):cross>0&&cross<1?dot(u,a,3,orange):'')
    })
    wafer+=dot(0,0,Math.max(h+6,10),'none',orange)
    const leader=line('M199 191L469 96M199 213L469 308',muted,1.9,'stroke-dasharray="6 6"')
    g+=fade(1-ease(.215,.278),move(188,202,wafer)+leader+
      text(188,384,'晶圆直径 '+s.wafer+' mm',ink)+text(575,384,'裸片边长 '+s.die+' mm',ink))
    // The four squares are independent bond pads. Orange lines are isolated metal nets.
    const magnified=rect(-106,-106,212,212,'#e4f0fe',blue,5)+
      rect(-74,-28,62,56,'#a4cafa',blue,4)+rect(12,-28,62,56,'#8bdcc7',teal,4)+
      line('M-77 -77V-54H-59V-9M77 -77V-54H59V-9M-77 77V60H-43V32M-43 60H43V32M77 77V45H97V-97H0V-9M-27 -9H27',orange,5)+
      seq(2,j=>{const x=j?43:-43
        return rect(x-7,-34,14,68,'#ffcb94',orange,2)+dot(x+(j?16:-16),-9,4,ink)+dot(x+(j?-16:16),-9,4,ink)
      })+seq(4,j=>rect((j%2?77:-77)-12,(j<2?-77:77)-12,24,24,'#ffdf95',goldEdge,3))
    const z=ease(.215,.32)
    g+=fade(1-ease(.24,.32),group(magnified,'transform="translate('+(575-175*z)+' '+(202-47*z)+') scale('+(1+.25*z)+' '+(1-.8*z)+')"'))
  }
  if(t<=.26)return g

  const attach=ease(.34,.495),shift=-74*(1-attach),mold=ease(.81,.985)
  // Form the encapsulant behind the exposed section, leaving both external feet visible.
  if(mold>0){
    const y=330-255*mold,h=Math.min(23,Math.max(0,(260-y)/4)),w=(260-y-h)*.14
    const outline='M117 330L91 260L'+(91+w)+' '+(y+h)+'Q'+(91+w)+' '+y+' '+(91+w+h)+' '+y+
      'H'+(709-w-h)+'Q'+(709-w)+' '+y+' '+(709-w)+' '+(y+h)+'L709 260L683 330Z'
    // The material front starts at the paddle and fills the full cavity upwards.
    const shape=y>=260?'M117 330L'+(117-(330-y)*26/70)+' '+y+'H'+(683+(330-y)*26/70)+'L683 330Z':outline
    g+=fade(Math.min(1,5*mold),path(shape,'#dbe8f6',muted)+
      (y<224?line('M141 '+(y+7)+'H659','#f6fbff',5):'')+
      (y<302?line('M139 322H661','#b6cbe2',4):''))
  }
  const frame=ease(.28,.36)
  const lead=line('M25 317H57Q68 317 69 307L76 269Q79 253 94 253H192',ink,18)+
    line('M25 317H57Q68 317 69 307L76 269Q79 253 94 253H192',metal,14)+
    line('M95 249H192','#ecf5ff',3)+rect(130,241,51,5,'#fce5a2',goldEdge,2)
  g+=fade(frame,lead+group(lead,'transform="translate(800 0) scale(-1 1)"')+
    rect(216,294,368,17,metal,ink,3)+line('M220 299H580','#e9f4ff',3)+
    rect(400-half,284,2*half,10,'#ffc28a',orange,2)+
    text(89,386,'GND 引脚',ink)+text(711,386,'VDD 引脚',ink)+
    line('M51 330V351H88V359M749 330V351H712V359',muted,2)+
    callout(400-half+4,289,'H204V349H312V359','固晶胶',312,386,orange))

  // The gates and body ties connect out of section, as in the metallization view.
  // The two drains share an isolated Cu track. Each source goes to its own pad.
  const die=rect(400-half,210,2*half,74,'#c7defa',blue,2)+
    rect(405,210,half-12,58,'#b4e9dc',teal,6)+
    rect(400-half,170,2*half,40,'#f8fbff',muted,1)+
    seq(2,i=>{
      const x=i?463:337,c=i?teal:blue
      return rect(x-40,210,27,17,c,'none',3)+rect(x+13,210,27,17,c,'none',3)+
        rect(x-13,205,26,5,'#ffd392',orange)+rect(x-11,196,22,9,c,'none',1)+
        text(x,255,i?'pMOS':'nMOS',i?'#006155':'#134a9a',22)
    })+
    line('M310 210V185M364 210V185M436 210V185M490 210V185',muted,6)+
    line('M364 185H436',orange,6)+
    seq(2,i=>{
      const x=i?800-pad:pad,source=i?490:310
      return line('M'+x+' 168V185H'+source,orange,6)+
        rect(x-20,160,40,10,copper,orange,2)+line('M'+(x-17)+' 161h34','#ffdf96',3)
    })
  const appear=ease(.26,.33)
  g+=fade(appear,move(0,shift,die)+
    fade(frame,callout(400+half-2,shift+273,'H596V349H485V359','硅裸片',485,386,blue)))
  const nozzle=appear*(1-ease(.47,.52))
  if(nozzle>0){
    const y=170+shift
    g+=fade(nozzle,rect(377,56,46,y-61,'#b9cddd',muted,3)+
      rect(358,y-11,84,11,ink,'none',3)+line('M400 61V'+(y-14),'#e8f1fa',12))
  }

  // Partial cubic Bezier curves retain their actual endpoints as the capillary moves.
  const thickness=4.4+(s.dia-18)*.29,rise=(s.wire-1)/3
  const P=[pad,159],Q=[pad-8,104-52*rise],R=[180,117-43*rise],S=[156,241]
  const lerp=(a,b,u)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]
  const curve=u=>{
    const a=lerp(P,Q,u),b=lerp(Q,R,u),c=lerp(R,S,u),d=lerp(a,b,u),e=lerp(b,c,u)
    return [a,d,lerp(d,e,u)]
  }
  const bond=(a,b)=>{
    if(t<a)return ''
    const u=ease(a,b),[q,r,end]=curve(u),[x,y]=end
    const d='M'+P+'C'+q+' '+r+' '+end
    const tool=1-ease(b,b+.025)
    return line(d,goldEdge,thickness+2)+line(d,gold,thickness)+line(d,'#fff0ae',thickness*.25)+
      dot(P[0],P[1],thickness*.75+2,gold,goldEdge)+
      (u===1?rect(144,236,23,6,gold,goldEdge,3):'')+
      fade(tool,path('M'+(x-11)+' '+(y-39)+'h22v20l-7 16h-8l-7-16Z','#d4e4f3',muted)+line('M'+x+' '+(y-39)+'v32',goldEdge,2))
  }
  g+=bond(.51,.63)+group(bond(.655,.775),'transform="translate(800 0) scale(-1 1)"')
  const [x,y]=curve(.5)[2]
  g+=fade(ease(.61,.65),callout(x,y,'L160 123H102','键合丝',63,130,goldEdge)+
    text(400,130,'单根金线  '+Number((1000*m.wireR).toFixed(1))+' mΩ',ink,21))
  g+=fade(ease(.925,.99),callout(668,138,'l26-15h6','塑封体',742,130))
  return g
}

;
// A planar, educational CMOS process. Geometry uses μm unless explicitly marked.
;(()=>{
 const spec={
  wafer:['晶圆直径',150,300,50,200,'mm'],die:['测试芯片边长',2,8,.5,5,'mm'],
  vin:['输入 A',0,1,1,0,''],len:['版图栅长 L',.5,1.5,.05,.8,'μm'],ratio:['宽度比 Wp/Wn',1,3,.1,2,''],
  well:['N 阱深度',1.8,3.8,.1,3,'μm'],sti:['隔离槽深度',.35,.8,.05,.55,'μm'],
  tox:['栅氧厚度',6,18,1,10,'nm'],poly:['多晶硅厚度',120,280,10,200,'nm'],
  dose:['相对曝光量',80,120,1,100,'%'],resist:['光刻胶厚度',.6,1.4,.1,.9,'μm'],
  over:['过刻比例',0,40,2,12,'%'],side:['横纵刻蚀速率比',.05,.3,.01,.1,''],
  energy:['注入能量',20,80,5,45,'keV'],diff:['退火扩散长度',10,70,5,35,'nm'],
  hole:['接触孔直径',.22,.54,.02,.36,'μm'],ild:['层间介质厚度',.5,1,.05,.7,'μm'],
  width:['输出线宽',.4,2,.1,.8,'μm'],thick:['金属厚度',.3,1,.05,.5,'μm'],length:['输出线长',50,500,10,200,'μm'],
  defects:['随机缺陷密度',.1,2,.1,.5,'个/cm²'],vdd:['供电电压',1.8,3.3,.1,2.5,'V'],
  wire:['单根金线长度',1,4,.1,2,'mm'],dia:['金线直径',18,32,1,25,'μm'],
  load:['外接负载',.1,2,.05,.5,'pF'],budget:['延迟上限',.2,3,.05,1,'ns']
 }
 const defaults=()=>Object.fromEntries(Object.entries(spec).map(([k,a])=>[k,a[4]]))
 const stages=[
  ['wafer','硅片','从硅片规划裸片','蓝色方格代表一颗完整的测试芯片。先确定晶圆尺寸和裸片边长，再把镜头移到其中一个反相器。','wafer die','增大裸片边长，观察边缘损失，记下整片能容纳多少颗。','yield','晶圆良率'],
  ['design','设计','把逻辑画成电路和版图','我们要做一个反相器。输入为低电平时 PMOS 上拉，输入为高电平时 NMOS 下拉。版图决定掩模图形。','vin len ratio','切换输入，找出导通的管子。加宽 PMOS，再到成品测试比较上升延迟。','logic','逻辑门'],
  ['well','阱与隔离','划分两只晶体管的区域','在 P 型硅片右侧形成 N 阱，再填充浅沟槽隔离。左侧做 NMOS，右侧做 PMOS。两处有源区拼合示意。','well sti','改变沟槽深度，分清表面隔离与深层阱区的位置。','junction','PN 结'],
  ['gate','栅叠层','生长栅氧，沉积多晶硅','薄氧化层把栅极和硅隔开。先形成栅氧，再覆盖一层导电多晶硅，后面只留下两处栅极。','tox poly','减薄栅氧，比较每单位面积的栅氧电容。薄层均已纵向放大。','moscv','MOS 电容'],
  ['photo','光刻','用掩模把图形转移到胶上','涂正性光刻胶，隔着掩模曝光，最后显影。受光的胶被移走，遮光处留下两条保护带。','dose resist','试着增加曝光量。这个示例把过曝近似为胶线向内收缩，实际偏差取决于工艺窗口。','resist','光刻胶开口'],
  ['etch','刻蚀','刻出栅极，再移除光刻胶','受保护的多晶硅成为栅极。侧向刻蚀会使实际栅长比显影后的胶线更短。氧化层作为刻蚀停止层。','over side','保持光刻图形不变，增加过刻和侧蚀。对照设计栅长与刻后尺寸。','etch','刻蚀截面'],
  ['implant','掺杂','分别形成 N⁺ 和 P⁺ 源漏','分两次遮蔽注入，用栅极自对准源漏。退火激活掺杂并使结区横向扩展，留下中间的沟道。','energy diff','比较注入深度和退火横向扩展。若沟道过短，后面将提示模型超出范围。','diffusion','扩散与结深'],
  ['contact','接触','开接触孔并填充导体','沉积并整平层间介质，在源漏上方刻孔，再填充钨。此处只切过四个源漏接点，栅和体接触在剖面外。','hole ild','缩小孔径，观察深宽比与理想钨柱电阻。真实接点还存在界面电阻。','vias','过孔电阻'],
  ['metal','互连','把两个漏极接到同一输出','将左侧源极接地，右侧源极接电源。中间金属连通两个漏极形成 Y。两栅在剖面外接 A，衬底接地、N 阱接电源。','width thick length','加宽或加厚金属，观察线阻。线长指通往输出焊盘的总走线，截面只画局部。','wire','连线延迟'],
  ['probe','晶圆测试','用探针在划片前筛选裸片','完成钝化并打开焊盘窗口，再用探针接触测试。图中按面积与随机缺陷密度估算良片，探针台另做电学测试。','defects vdd','加大缺陷密度，观察预计良片数。调整供电会改变电气延迟，不会改变几何裸片数。','yield','缺陷与良率'],
  ['package','封装','切割、固晶、引线键合与塑封','从测试过的晶圆取一颗裸片，固定在引线框架上。金线接通焊盘和引脚，塑封体保护器件。','wire dia','拉长金线或减小直径，观察单根线的电阻。本例采用引线键合封装。','bgastrain','封装可靠性'],
  ['test','成品测试','回到设计，验证反相器','给输入一个跳变，在输出端测量电压穿越一半供电电压的时间。先检查反相逻辑，再检查两种边沿中的较慢者。','vin load budget','改输入选择最终逻辑电平。若超时，试着减小负载或返回设计调整宽度比，再来复测。','fanout','负载与延迟']
 ].map(([id,short,title,desc,params,tryIt,lab,detail])=>({id,short,title,desc,keys:params.split(' '),tryIt,lab,detail}))
 function model(s){
   const pitch=s.die+.1,r=s.wafer/2-3,grid=Math.floor(r/pitch-.5)
   let n=0
   const rows=[]
   for(let j=-grid;j<=grid;j++){
     const x=Math.floor(Math.sqrt(Math.max(0,r*r-((Math.abs(j)+.5)*pitch)**2))/pitch-.5)
     if(x<0)continue
     rows.push([j,x]); n+=2*x+1
   }
   const yieldRatio=Math.exp(-s.defects*s.die*s.die/100),good=Math.round(n*yieldRatio)
   const mask=s.len-(s.dose-100)*.003,undercut=s.poly/1000*(1+s.over/100)*s.side
   const gate=mask-2*undercut,leff=gate-.002*s.diff
   const junction=.0025*s.energy+.001*s.diff
   const cox=34.53/s.tox
   const viaR=.056*s.ild/(Math.PI*(s.hole/2)**2)
   const traceR=.0172*s.length/(s.width*s.thick)
   const wireR=24.4*s.wire/(Math.PI*(s.dia/2)**2)
   // Effective switch and lumped load model. R in ohms, C in pF, t in ns.
   const cap=s.load+.04+.0002*s.length+.008*(s.ratio+1)
   const rn=1200*leff/.7*(s.tox/10)*(2.5-.55)/(s.vdd-.55)
   const rp=rn*2/s.ratio,series=viaR*2+traceR+wireR
   const delay=r=>Math.LN2*(r+series)*cap/1000
   const rise=delay(rp),fall=delay(rn),worst=Math.max(rise,fall)
   const valid=leff>=.2,ok=valid&&worst<=s.budget
   return {pitch,rows,n,yieldRatio,good,mask,undercut,gate,leff,junction,cox,viaR,traceR,wireR,cap,rn,rp,rise,fall,worst,ok,valid}
 }
 window.chipProcess={spec,defaults,stages,model}
})()

;
// One continuous cross-section from well formation through first metal.
;(()=>{
 const ink='#163457',blue='#185bc8',teal='#008777',orange='#c45319',muted='#54708c',silicon='#bfd6ed',mint='#a5e5d7',copper='#f2a04f',purple='#7048be'
 const fmt=(n,d=2)=>String(+n.toFixed(d)),seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
 const line=(d,c=ink,w=2.6,attr='')=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${attr}/>`
 const rect=(x,y,w,h,fill='#edf4fd',stroke='none',r=0,attr='')=>`<rect x="${x}" y="${y}" width="${Math.max(0,w)}" height="${Math.max(0,h)}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.8" ${attr}/>`
 const dot=(x,y,r=4,c=ink,stroke='none')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}" stroke-width="2"/>`
 const label=(x,y,str,c=ink,size=22,anchor='middle')=>`<text x="${x}" y="${y}" fill="${c}" text-anchor="${anchor}" font-size="${size}" font-weight="600">${str}</text>`
 const kit={seq,line,rect,dot,label}
 const f=(t,a=0,b=1)=>Math.min(1,Math.max(0,(t-a)/(b-a)))
 const arrow=(x,y,yy,c=blue)=>line('M'+x+' '+y+'V'+yy+'m-6 -8l6 8 6 -8',c,2.4)
 const tag=(x,y,text,c=blue)=>label(x,y,text,c,23)
 const sceneWafer=(s,t,m,probe)=>{
   const a=probe?1:f(t,.1,.84),rad=164,cx=203,cy=199,u=rad/(s.wafer/2),step=m.pitch*u
   let paths=['',''],i=0
   // An evenly spread subset illustrates the bin counts. This is not a measured wafer map.
   for(const [j,n] of m.rows){
     const y=cy+step*j
     for(let k=-n;k<=n;k++){
       const x=cx+k*step,bin=probe&&Math.floor((i+1)*m.good/m.n)===Math.floor(i*m.good/m.n)?1:0
       i++
       if(y>cy-rad+2*rad*(probe?t:a))continue
       const width=fmt(step*.87)
       paths[bin]+='M'+fmt(x-step*.435)+' '+fmt(y-step*.435)+'h'+width+'v'+width+'h-'+width+'Z'
     }
   }
   const scan=cy-rad+2*rad*(probe?t:a)
   let g=dot(cx,cy,rad+4,'#e3f0ff',ink)+dot(cx,cy,rad,'#c4d9f3')+
     '<path d="'+paths[0]+'" fill="'+(probe?teal:blue)+'"/><path d="'+paths[1]+'" fill="#d55c24"/>'+
     line('M193 365l10 -8 10 8',ink,3)
   if(scan>35&&scan<363)g+=line('M34 '+scan+'H372',probe?orange:teal,3)
   g+=label(cx,402,probe?'晶圆测试分布示意':s.wafer+' mm 硅片',ink,22)
   if(!probe){
    const w=100*s.die/8+42
    g+=rect(cx-step/2,cy-step/2,step,step,'#ffb457',orange,1)+line('M'+(cx+step/2)+' '+cy+'L432 115H491',orange,2,'stroke-dasharray="6 6"')+
       tag(594,55,'测试芯片 · '+s.die+' mm',ink)+rect(594-w/2,161-w/2,w,w,'#e1efff',blue,5)+
       seq(4,k=>seq(4,j=>rect(594-w*.42+k*w*.22,161-w*.42+j*w*.22,w*.18,w*.18,k===2&&j===1?copper:blue,'none',1)))+
       label(594,285,'完整裸片  '+m.n+' 颗',ink,26)+label(594,330,'选取其中一颗',muted,21)+label(594,367,'跟踪内部的反相器',blue,22)
   }else{
    const y=93+f(t,0,.2)*45
    g+=rect(444,147,300,52,silicon,ink,3)+rect(444,199,300,19,ink)+seq(3,i=>{
     const x=488+i*105
     return rect(x-23,137,46,10,copper,orange)+line('M'+(x+24)+' 56V'+(y-38)+'L'+x+' '+y,muted,5)+dot(x,y,5,t>=.2?teal:ink)
    })+label(594,35,'探针接触焊盘',ink,22)+label(594,259,'供电 '+s.vdd+' V',ink)+
      label(594,307,'预计良片  '+m.good+' 颗',teal,25)+label(594,348,'预计缺陷  '+(m.n-m.good)+' 颗',orange,22)+label(594,393,'颜色分布仅为示意',muted,19)
   }
   return g
 }
 function section(id,s,t,m){
   const progress=k=>id===k?t:id>k?1:0
   const well=progress(2),growth=progress(3),photo=progress(4),etch=progress(5),ion=progress(6),via=progress(7),met=progress(8)
   const Y=239,centers=[222,578],holes=[120,324,476,680]
   const topN=Y+Math.round(30+s.well*21)*f(well,0,.62),trench=s.sti*94*f(well,.5,1)
   const tox=s.tox*.82*f(growth,0,.4),poly=s.poly*.17*f(growth,.33,1),base=Y-tox,top=base-poly
   const depth=f(etch,0,.72),rm=f(etch,.76,1),pr=s.resist*30*f(photo,0,.19)*(1-rm)
   const mask=m.mask*85,gw=mask-depth*(mask-m.gate*85)
   const expand=s.diff*.085*f(ion,.72,1)
   const oxide=Y-(89+s.ild*45)*f(via,0,.38),hole=s.hole*78
   let g=rect(30,Y,740,124,silicon,ink,2)
   if(well>0)g+=rect(400,Y,356,topN-Y,mint,teal,4)
   if(trench>0)g+=[30,367,723].map((x,i)=>rect(x,Y,i===1?66:47,trench,'#fafcff',muted,3)).join('')
   g+=label(220,343,'P 型衬底',ink,23)
   if(topN-Y>=49)g+=label(578,topN-10,'N 阱','#065b57',22)
   if(id===2){
    g+=tag(218,63,'NMOS 区',blue)+tag(582,63,'PMOS 区',teal)
    if(well<.55)g+=seq(9,i=>arrow(457+i*32,97,128+91*((well*4+i*.29)%1),teal))
    else g+=label(400,157,'浅沟槽隔离',muted,21)+arrow(400,169,231,muted)
   }
   if(tox>0)g+=rect(30,base,740,tox,'#ffe9ae','#c7902e')
   if(poly>0){
    const h=poly*(1-depth)
    if(h>.02)g+=rect(30,base-h,740,h,'#677ca2',ink)
    if(depth>0)for(const x of centers)g+=rect(x-gw/2,top,gw,poly,'#677ca2',ink)
   }
   if(id===3){
    g+=tag(222,68,'栅氧  '+s.tox+' nm',orange)+tag(578,68,'多晶硅  '+s.poly+' nm',ink)+
      arrow(222,89,top-5,orange)+arrow(578,89,top-5,ink)
   }
   if(pr>0){
    const exposed=1-f(photo,.63,.95)
    if(exposed>0)g+=rect(30,top-pr*exposed,740,pr*exposed,'#d7c6fe',purple)
    for(const x of centers)g+=rect(x-mask/2,top-pr,mask,pr,'#b795f4',purple,2)
   }
   if(id===4){
    const beam=f(t,.18,.36)*(1-f(t,.59,.78))
    if(beam){
      g+='<g opacity="'+beam+'">'+rect(30,78,740,10,'#cce8ff',muted)+centers.map(x=>rect(x-42.5*s.len,78,85*s.len,12,ink)).join('')+
        seq(30,i=>{const x=43+24.5*i;return centers.some(v=>Math.abs(x-v)<42.5*s.len)?'':arrow(x,97,top-pr-4,blue)})+'</g>'
    }
    g+=tag(400,43,t<.18?'涂布正胶':t<.63?'曝光 · 深色区域遮光':t<.95?'显影 · 去掉曝光部分':'显影后胶宽 '+fmt(m.mask,3)+' μm',purple)
   }
   if(id===5){
    g+=tag(400,50,t<.72?'刻蚀多晶硅':t<1?'去除光刻胶':'刻后栅长 '+fmt(m.gate,3)+' μm')
    if(t<.72)g+=seq(24,i=>{const x=46+31*i;return centers.some(v=>Math.abs(x-v)<mask/2+9)?'':arrow(x,86,top+depth*poly-6,teal)})
    else g+=centers.map(x=>arrow(x,88,top-9,blue)).join('')
   }
   if(ion>0){
    const junction=m.junction*194
    centers.forEach((x,i)=>{
      const p=i===0?f(ion,0,.33):f(ion,.36,.7),c=i===0?blue:teal
      if(p>0){
       const w=145-gw/2+expand
       for(const left of [x-145,x+145-w])g+=rect(left,Y,w,Math.max(1,junction*p),c,'none',5)
       if(junction*p>23)for(const px of [x-103,x+103])g+=label(px,Y+20,i?'P⁺':'N⁺','white',18)
      }
    })
   }
   if(id===6){
     const i=t<.35?0:1,x=centers[i],c=i?teal:blue
     g+=tag(400,48,t<.35?'施主注入 · NMOS 源漏':t<.71?'受主注入 · PMOS 源漏':'退火激活 · 结区横向扩展',t<.71?c:orange)
     if(t<.71)g+=rect(centers[1-i]-165,top-14,330,top<Y?14:0,'#c6adfc',purple,3)+
       seq(12,j=>{const px=x-132+24*j;return Math.abs(px-x)<gw/2+8?'':arrow(px,80,base-10,c)})
     else g+=centers.map(x=>label(x,134,'有效沟道 '+fmt(m.leff,3)+' μm',ink,21)+arrow(x,146,top-6,orange)).join('')
   }
   if(via>0){
    const open=f(via,.36,.68),fill=f(via,.69,1)
    g+=rect(30,oxide,740,Y-oxide,'#d2e8ff',muted,0,'fill-opacity=".64"')
    // Restore gate and oxide at full opacity in the dielectric.
    g+=rect(30,base,740,tox,'#ffe9ae','#c7902e')+centers.map(x=>rect(x-gw/2,top,gw,poly,'#677ca2',ink)).join('')
    for(const x of holes){
     if(open)g+=rect(x-hole/2,oxide-1,hole,(Y-oxide+1)*open,'#fff',ink)
     if(fill)g+=rect(x-hole/2,Y-(Y-oxide)*fill,hole,(Y-oxide)*fill,'#546888',ink)
    }
    if(id===7)g+=tag(400,51,t<.36?'覆盖层间介质':t<.69?'刻出接触孔':'填钨并平坦化')+holes.map(x=>arrow(x,68,oxide-6,muted)).join('')
   }
   if(met>0){
    const mh=s.thick*26+6,d=f(met,0,.8)
    for(const [x,w] of [[53,110],[285,230],[637,110]])g+=rect(x,oxide-mh*d,w,mh*d,copper,orange,2)
    for(const [x,name] of [[108,'GND'],[400,'Y'],[692,'VDD']])g+=label(x,40,name,ink,23)+line('M'+x+' 51V'+(oxide-mh*d),orange,3)
    const w=s.width*38
    g+=rect(400-w/2,52,w,oxide-mh*d-52,copper,orange,1)
   }
   if(id>=3)g+=label(219,399,'NMOS',blue,21)+label(580,399,'PMOS',teal,21)
   else g+=label(400,399,'两处有源区的拼合截面',muted,20)
   return g
 }
 function finalTest(s,t,m){
   const inv=s.vin,td=inv?m.fall:m.rise,c=m.ok?teal:orange
   const span=Math.max(s.budget*1.17,td*4),x=dt=>185+dt/span*570
   const y=dt=>{const e=Math.exp(-Math.max(0,dt)*Math.LN2/td);return 322-103*(inv?e:1-e)}
   const until=t*655,dt=span*(until-85)/570
   const v=dt<0?(inv?1:0):(322-y(dt))/103
   let g=rect(31,17,735,62,m.ok?'#dcf7ed':'#fff0df',c,10)+
     label(198,56,m.valid?'A = '+inv+'   →   Y = '+(1-inv):'沟道过短',ink,25)+
     label(535,56,!m.valid?'超出模型范围':m.ok?'两种边沿延迟通过':'延迟超限 · 请调整',c,24)
   if(!m.valid)return g+label(400,200,'有效沟道短于 0.2 μm',orange,28)+label(400,250,'请加长设计栅长或减小侧蚀，再次测试。',ink)
   const trace='M100 '+y(0)+'H185'+seq(121,i=>'L'+x(i*span/120)+' '+y(i*span/120))
   const vin='M100 '+(inv?172:106)+'H185V'+(inv?106:172)+'H755'
   g+=label(45,146,'A',blue,25)+label(45,277,'Y',teal,25)+line('M100 270.5H755',muted,1.5,'stroke-dasharray="6 6"')+
     line('M185 94V338',muted,1.5,'stroke-dasharray="5 6"')+line(vin,blue,4)+line(trace,teal,4)+
     line('M'+x(s.budget)+' 92V338',orange,2.4,'stroke-dasharray="6 5"')+
     dot(x(td),270.5,6,teal)+line('M'+x(td)+' 277V338',teal,2)+
     line('M100 337H759',ink,2)+label(87,375,'时间',muted,19)+label(183,375,'跳变',ink,20)+
     label(432,374,'半电压延迟 '+fmt(td,3)+' ns',teal,22)+label(777,374,fmt(span)+' ns',muted,20,'end')
   if(t<1)g+=line('M'+(100+until)+' 91V337',ink,1.8)+dot(100+until,322-103*v,6,'#fff',teal)
   return g
 }
 function draw(i,s,t,m){
   if(i===0||i===9)return sceneWafer(s,t,m,i===9)
   if(i===1)return window.drawChipDesign(kit,s,t,m)
   if(i===10)return window.drawChipPackage(kit,s,t,m)
   if(i===11)return finalTest(s,t,m)
   return section(i,s,t,m)
 }
 window.chipProcess.draw=draw
})()

;
;(()=>{
 const {stages,spec,defaults,model,draw}=window.chipProcess
 const fmt=(n,d=2)=>String(+n.toFixed(d)),pad=n=>String(n).padStart(2,'0')
 const stat=(l,v)=>'<div><span>'+l+'</span><b>'+v+'</b></div>'
 const setup={
  wafer:(s,m)=>[['可用直径',s.wafer-6+' mm'],['裸片面积',fmt(s.die**2)+' mm²'],['完整裸片',m.n+' 颗']],
  design:s=>[['输入 / 输出',s.vin+' → '+(1-s.vin)],['设计栅长',s.len+' μm'],['PMOS 宽度',fmt(2*s.ratio)+' μm']],
  well:s=>[['衬底','P 型'],['N 阱深度',s.well+' μm'],['隔离深度',s.sti+' μm']],
  gate:(s,m)=>[['栅氧厚度',s.tox+' nm'],['单位面积电容',fmt(m.cox)+' fF/μm²'],['多晶硅',s.poly+' nm']],
  photo:(s,m)=>[['掩模目标',s.len+' μm'],['显影后胶宽',fmt(m.mask,3)+' μm'],['线宽偏差',fmt(1000*(m.mask-s.len),1)+' nm']],
  etch:(s,m)=>[['保护胶宽',fmt(m.mask,3)+' μm'],['单侧侧蚀',fmt(1000*m.undercut,1)+' nm'],['刻后栅长',fmt(m.gate,3)+' μm']],
  implant:(s,m)=>[['近似结深',fmt(m.junction*1000,1)+' nm'],['单侧扩展',s.diff+' nm'],['有效沟道',fmt(m.leff,3)+' μm']],
  contact:(s,m)=>[['接触孔径',s.hole+' μm'],['深宽比',fmt(s.ild/s.hole)+' ∶ 1'],['单孔电阻',fmt(m.viaR,3)+' Ω']],
  metal:(s,m)=>[['方块数',fmt(s.length/s.width)],['理想线阻',fmt(m.traceR)+' Ω'],['两栅共接','输入 A']],
  probe:(s,m)=>[['完整裸片',m.n+' 颗'],['估算良率',fmt(m.yieldRatio*100,1)+'%'],['预计良片',m.good+' 颗']],
  package:(s,m)=>[['封装方式','引线键合'],['金线直径',s.dia+' μm'],['单根线阻',fmt(m.wireR*1000,1)+' mΩ']],
  test:(s,m)=>[['上升延迟',m.valid?fmt(m.rise,3)+' ns':'—'],['下降延迟',m.valid?fmt(m.fall,3)+' ns':'—'],['延迟判定',m.valid?(m.ok?'通过':'超时'):'超出范围']]
 }
 const key='openlab.chip.run.1'
 function load(){
   const s=defaults()
   try{
    const stored=JSON.parse(sessionStorage.getItem(key))
    for(const k of Object.keys(s)){
     const v=stored?.[k],[,lo,hi,step]=spec[k],n=(v-lo)/step
     if(Number.isFinite(v)&&v>=lo&&v<=hi&&Math.abs(n-Math.round(n))<1e-6)s[k]=+v.toFixed(5)
    }
   }catch{}
   return s
 }
 let state=load(),dispose=()=>{}
 const mark='<svg class="cf-mark" viewBox="0 0 124 78" aria-hidden="true"><g transform="translate(6 3)"><circle cx="36" cy="36" r="34" fill="#1250b8" stroke="#9be0ff" stroke-width="2"/><path d="M7 18H65M3 30H69M3 42H69M7 54H65M18 7V65M30 3V69M42 3V69M54 7V65" stroke="#84d4ff" fill="none"/><path d="M30 30h12v12H30Z" fill="#94f0d7"/><path d="M55 46L86 29 116 46 86 63Z" fill="#81c6fa"/><path d="M55 54L86 71 116 54M55 48L86 65 116 48" stroke="#8feddf" stroke-width="3" fill="none"/><path d="M60 33L86 19 112 33 86 47Z" fill="#effaff"/><path d="M70 33L86 24 102 33 86 42Z" fill="#268fbd"/></g></svg>'
 function banner(){
   return '<a class="cf-banner" href="#chip">'+mark+'<span><b>从一片硅到一颗芯片</b><small>12 步交互动画 · 设计、制造、封装与测试</small></span><strong>开始探索 →</strong></a>'
 }
 function page(){
   return `<section class="cf">
    <div class="crumb"><a href="#lab">互动实验</a><i>/</i>全流程演示</div>
    <div class="cf-title"><h1>从一片硅到一颗芯片</h1><button data-cf="clear">恢复默认参数</button></div>
    <p class="cf-intro">跟着一颗 CMOS 反相器走完全程。每一步的设置都会保留，直到成品测试。</p>
    <div class="cf-stops" role="group" aria-label="工艺步骤">${stages.map((x,j)=>`<button data-index="${j}"><span>${pad(j+1)}</span>${x.short}</button>`).join('')}</div>
    <div class="cf-board">
     <div class="cf-visual">
      <div class="cf-heading"><div><small id="cf-number"></small><h2 id="cf-name" aria-live="polite"></h2></div><button data-cf="zoom" aria-pressed="false">放大</button></div>
      <div class="cf-image"><svg viewBox="0 0 800 416" role="img"></svg></div>
      <div class="cf-bar">
       <div class="cf-timeline"><button data-cf="play">▶ 连续播放</button><input id="cf-time" aria-label="本步动画进度" type="range" min="0" max="1000" value="1000"><select id="cf-rate" aria-label="播放速度"><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></div>
       <div class="cf-nav"><button data-cf="back">← 上一步</button><button data-cf="again">重播本步</button><button data-cf="next">下一步 →</button></div>
      </div>
      <div class="cf-readings"></div>
     </div>
     <aside class="cf-tools"><div class="cf-explain"></div><div class="cf-tune"><h3>调节参数</h3><button data-cf="reset">重置本步</button></div>
      <div class="cf-fields"></div><p class="cf-task"></p><button class="cf-challenge" data-cf="challenge">用示例参数练习修复超时</button><a class="cf-more"></a>
     </aside>
    </div>
    <div class="cf-result"><div><b>设计与测试</b><span id="cf-cause"></span></div><button data-cf="verify">查看成品测试 →</button></div>
    <details class="cf-info"><summary>模型假设与计算方法</summary>
    <p>这是简化的平面硅 CMOS 反相器。先看硅片和排片，再回到流片前的设计。实际生产还会重复光刻、刻蚀、掺杂和多层互连。为便于观察，横纵比例不同，掩模、薄膜和掺杂分布均为示意。器件与布线选择不改变预留的测试芯片边框。</p>
    <p>排片按边缘预留 3 mm、切割道 0.1 mm 和居中网格计数。只统计四角都落在可用圆内的方格。缺陷模型为 Y = exp(−D₀A)，面积以 cm² 计，未包含参数失效、测试和封装损耗。</p>
    <p>光刻胶宽度沿用设计栅长，每增加一个曝光百分点，胶宽示意减少 3 nm。侧蚀量为多晶硅厚度乘以横纵速率比及过刻系数。沟道长度再扣除两侧退火扩展。结深按每 keV 对应 2.5 nm 加扩散长度估算。实际尺寸还与离子种类、设备和热过程有关。胶厚在这里仅改变图示。栅氧电容密度按 εₒₓ / tₒₓ 计算。</p>
    <p>连线按 R = ρL / S 计算，钨、铜、金电阻率分别取 56、17.2、24.4 nΩ·m。单根金线用给定长度计算。有效负载按外接负载加片内布线和器件寄生估算，单位 pF，C = C外 + 0.04 + 0.0002 × 线长(μm) + 0.008 × (1 + Wp/Wn)。</p>
    <p>用开关电阻近似上拉和下拉。Rn = 1.2 kΩ × (有效沟道长度 / 0.7 μm) × (栅氧厚度 / 10 nm) × 1.95 V / (VDD − 0.55 V)，Rp = 2Rn / (Wp/Wn)。各路径再串入两个接点、输出铜线和一根金线。半电压延迟 t = ln(2)RC。两种边沿都不超时才判通过。反相真值按理想逻辑给出，橙色虚线表示测试时限。</p>
    <p>模型用于比较变化趋势，不用于制定工艺配方或判断流片是否合格。参数仅在当前标签页保存。</p></details>
    </section>`
 }
 function mount(id){
  const root=document.querySelector('.cf'),$=s=>root.querySelector(s),btn=k=>$('[data-cf="'+k+'"]')
  const pic=$('.cf-image svg'),rail=$('#cf-time'),stops=[...root.querySelectorAll('[data-index]')]
  let i=Math.max(0,stages.findIndex(x=>x.id===id)),t=1,m,playing=false,once=false,frame,last=0,dead=false,hold=0
  function save(){try{sessionStorage.setItem(key,JSON.stringify(state))}catch{}}
  function paint(){
   pic.innerHTML=draw(i,state,t,m)
   rail.value=Math.round(t*1000)
   rail.style.setProperty('--pos',rail.value/10+'%')
   rail.setAttribute('aria-valuetext',Math.round(t*100)+'%')
  }
  function update(){
    m=model(state)
    const x=stages[i]
    for(const k of x.keys){
      const o=$('#cf-'+k+'-out')
      o.textContent=(k==='vin'?state[k]?'1 · 高':'0 · 低':state[k]+' '+spec[k][5]).trim()
    }
    $('.cf-readings').innerHTML=setup[x.id](state,m).map(([k,v])=>stat(k,v)).join('')
    $('#cf-cause').textContent='设计栅长 '+state.len+' μm  →  有效沟道 '+fmt(m.leff,3)+' μm  →  '+(m.valid?'最慢边沿 '+fmt(m.worst,3)+' ns，'+(m.ok?'满足':'超过')+' '+state.budget+' ns 时限':'沟道过短，请回到设计调整')
    btn('verify').textContent=i===11?'← 返回设计调整':'查看成品测试 →'
    paint()
  }
  function stage(j,progress=1,write=true){
   i=j;t=progress;hold=0;last=0
   const x=stages[i]
   if(write)try{history.replaceState(null,'','#chip/'+x.id)}catch{}
   $('#cf-name').textContent=x.title
   $('#cf-number').textContent='第 '+pad(i+1)+' 步 / '+stages.length
   pic.setAttribute('aria-label',x.title+'。'+x.desc)
   stops.forEach((b,k)=>{if(k===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')})
   btn('back').disabled=i===0
   btn('next').textContent=i===stages.length-1?'回到起点 ↺':'下一步 →'
   $('.cf-explain').textContent=x.desc
   $('.cf-task').textContent=x.tryIt
   btn('challenge').hidden=i!==11
   $('.cf-more').href='#lab/'+x.lab;$('.cf-more').textContent='单项实验 · '+x.detail+' →'
   $('.cf-fields').innerHTML=x.keys.map(k=>{
    const [name,lo,hi,step]=spec[k]
    return `<label><span>${name}</span><output id="cf-${k}-out" for="cf-${k}"></output><input type="range" aria-label="${name}" id="cf-${k}" data-param="${k}" min="${lo}" max="${hi}" step="${step}" value="${state[k]}"></label>`
   }).join('')
   $('.cf-image').scrollLeft=0
   update()
  }
  function pause(){
    playing=false;last=0;cancelAnimationFrame(frame)
    btn('play').textContent=t===1&&i===stages.length-1?'▶ 从头播放':'▶ 连续播放'
  }
  function tick(now){
   if(dead||!playing)return
   if(!last)last=now
   if(now-last>=33){
    const step=Math.min(120,now-last)*Number($('#cf-rate').value)
    last=now
    if(t<1){
     t=Math.min(1,t+step/(i===10?9000:6100))
     paint()
    }else if(once||i===stages.length-1){pause();return}
    else if((hold+=step)>1550)stage(i+1,0)
   }
   frame=requestAnimationFrame(tick)
  }
  function play(single){
   if(playing)pause()
   if(!single&&t===1&&i===stages.length-1)stage(0,0)
   if(t===1||single)t=0
   hold=0;once=single;playing=true;btn('play').textContent='Ⅱ 暂停';paint()
   frame=requestAnimationFrame(tick)
  }
  function jump(j){
   stage(j);pause()
  }
  function action(e){
   const b=e.target.closest('button')
   if(!b)return
   if(b.hasAttribute('data-index'))return jump(+b.dataset.index)
   switch(b.dataset.cf){
    case 'back':if(i>0)jump(i-1);break
    case 'next':jump((i+1)%stages.length);break
    case 'play':if(playing)pause();else play(false);break
    case 'again':play(true);break
    case 'verify':jump(i===11?1:11);if(innerWidth<800)root.scrollIntoView({block:'start'});break
    case 'zoom':{
      const big=$('.cf-image').classList.toggle('zoomed')
      b.setAttribute('aria-pressed',String(big));b.textContent=big?'还原':'放大'
      break
    }
    case 'challenge':
      state={...defaults(),ratio:1,budget:.7}
      save();jump(11)
      $('.cf-task').textContent='上升边沿超时。返回设计，把 PMOS 宽度比从 1 提高到 2，保持时限不变，再验证上升和下降延迟。'
      break
    case 'reset':for(const k of stages[i].keys)state[k]=spec[k][4];save();jump(i);break
    case 'clear':state=defaults();save();jump(i);break
   }
  }
  root.addEventListener('click',action)
  root.addEventListener('input',e=>{
    if(e.target===rail){t=rail.value/1000;pause();paint();return}
    const k=e.target.dataset.param
    if(!k)return
    state[k]=Number(e.target.value)
    t=1;pause();save();update()
  })
  const hide=()=>{if(document.hidden)pause()}
  document.addEventListener('visibilitychange',hide)
  stage(i,1,false);pause()
  dispose=()=>{dead=true;cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',hide)}
 }
 window.openLabChip={page,mount,banner,close(){dispose();dispose=()=>{}}}
})()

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
      preset:'把输入频率调至截止点',apply:s=>{s.f=Math.log10(fcOf(s))},formula:'f<sub>c</sub> = 1 / (2πRC)'},
    ...window.makeFilters(api),
    adc:{group:'采样与转换',title:'ADC 采样与量化',question:'怎样区分采样率不足和量化误差？',cfg:defs.adc,render:quantize,
      chartTitle:'采样与量化波形',legends:['模拟输入','量化保持值'],x:'时间 (ms) · 两个信号周期',y:'电压 (V)',
      preset:'观察混叠',apply:s=>{s.fs=s.fin*(s.fs<=2*s.fin?8:1.5)},formula:'Δ = 3.3 V / 2<sup>N</sup>',
      model:'输入范围 0–3.3 V。正弦信号的中心电压为 1.65 V，峰值幅度为 1.4 V。阶梯线取各量化区间的中点，保持至下一次采样。'},
    ...window.makeSampling(api),...window.makeElectronics(api),...window.makePhysics(api),...window.makeDigital(api),...window.makeProcess(api),...window.makeBench(api),
    ...window.makeDigitalPlus(api),...window.makeRFPlus(api),...window.makeFabPlus(api),...window.makeApplied(api),...window.makeOptics(api),...window.makeComputer(api),...window.makePackaging(api)
  }
  const defaults=d=>Object.fromEntries(d.cfg.map(([k,,,,,v])=>[k,v]))
  const preview=new Map()
  // Generate each card's thumbnail from the same model as its interactive chart.
  const scenes=window.makeScenes(api)
  let active
  function close(){active?.dispose();active=null}
  function thumb(id){
    if(!preview.has(id))preview.set(id,scenes.thumb(id,defaults(demos[id])))
    return preview.get(id)
  }
  function open(el,id){
    close()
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
        <div class="ld-model"><div>${d.formula}</div>${d.model?`<p>${d.model}</p>`:''}</div>
      </aside>
      <div class="ld-note" aria-live="polite"></div></section>`
    const $=sel=>el.querySelector(sel)
    const current=active=scenes.attach(el,id,state)
    function render(){
      cfg.forEach(([k,,min,max,,,display])=>{
        const input=$('[data-key="'+k+'"]'),value=display(state[k])
        input.value=state[k]
        input.style.setProperty('--ld-progress',(state[k]-min)/(max-min)*100+'%')
        input.setAttribute('aria-valuetext',value)
        $('[data-value="'+k+'"]').textContent=value
      })
      const result=d.render(state)
      current.paint()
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
    $('.ld-reset').onclick=()=>{Object.assign(state,defaults(d));current.reset();render()}
    $('.ld-preset').onclick=()=>{d.apply(state);render()}
    const switcher=document.getElementById('lab-switch')
    if(switcher)switcher.onchange=e=>{location.hash='#lab/'+e.target.value}
    render()
  }
  window.labBench={...window.makeWorkshop({demos,thumb}),open,close,name:id=>demos[id].title}

})();
