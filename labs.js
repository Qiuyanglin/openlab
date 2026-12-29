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
    ...window.makeSampling(api),...window.makeElectronics(api),...window.makePhysics(api),...window.makeDigital(api),...window.makeProcess(api),...window.makeBench(api)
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
    $('.ld-reset').onclick=()=>{Object.assign(state,defaults(d));render()}
    $('.ld-preset').onclick=()=>{d.apply(state);render()}
    const switcher=document.getElementById('lab-switch')
    if(switcher)switcher.onchange=e=>{location.hash='#lab/'+e.target.value}
    render()
  }
  window.labBench={...window.makeWorkshop({demos,thumb}),open,name:id=>demos[id].title}

})();
