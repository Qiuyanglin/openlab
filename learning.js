// Kwantae Kim, CAD3, CAD4, CAD5, CAD6, CAD8, CAD9. Original Python cells only.
// Source: https://github.com/KwantaeKim/ELEC-E3530
window.aaltoCode = {
  "license": "MIT License\n\nCopyright (c) 2026 Kwantae Kim\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the \"Software\"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.\n",
  "3": "import numpy as np, matplotlib.pyplot as plt, pandas as pd\nfrom scipy import signal\nfrom matplotlib.ticker import EngFormatter\n\n\"\"\"Import simulated data (tsv)\"\"\"\n# df = pd.read_csv(\"cad3_data.tsv\", sep=\"\\t\", header=None)\n\nplt_fmin, plt_fmax, w0 = 1e3, 1e6, 2 * np.pi * 100e3\nfreq = np.logspace(np.log10(plt_fmin), np.log10(plt_fmax), 1000)\n\nsys = signal.TransferFunction([w0**2], [1, w0/0.5, w0**2])\n_, mag, _ = signal.bode(sys, 2 * np.pi * freq)\n\nplt.figure(figsize=(4, 3), dpi=300)\nplt.semilogx(freq, mag, \"-\", color=\"black\", lw=1.5, label=\"Q = 0.5 (Theory)\")\n\n\"\"\"Plot simulated data (tsv)\"\"\"\n# plt.semilogx(df[0], df[1], \"--\", color=\"red\", lw=1, label=\"Simulated\")\n\nplt.xlabel(\"Frequency [Hz]\"); plt.ylabel(\"Magnitude [dB]\")\nplt.xlim(plt_fmin, plt_fmax); plt.ylim(-50, 20)\nplt.grid(True, which=\"both\", lw=0.3)\nplt.legend(framealpha=1, edgecolor=\"black\")\nplt.gca().xaxis.set_major_formatter(EngFormatter(places=0))\nplt.tight_layout(); plt.show()\n\nimport numpy as np, matplotlib.pyplot as plt, pandas as pd\nfrom scipy import signal\nfrom matplotlib.ticker import EngFormatter\n\n\"\"\"Import simulated data (tsv)\"\"\"\n# df = pd.read_csv(\"cad3_tran.tsv\", sep=\"\\t\", header=None)\n\nplt_tmax, w0 = 20e-6, 2 * np.pi * 100e3\nv_step, v_offset = 50e-3, 400e-3\t\t\t# Adjust these values based on the simulated output\nt = np.linspace(0, plt_tmax, 1000)\n\nsys = signal.TransferFunction([w0**2], [1, w0/0.5, w0**2])\n_, y = signal.step(sys, T=t)\n\nplt.figure(figsize=(4, 3), dpi=300)\nplt.plot(t, v_offset+y*v_step, \"-\", color=\"black\", lw=1.5, label=\"Q = 0.5 (Theory)\")\n\n\"\"\"Plot simulated data (tsv)\"\"\"\n# plt.plot(df[0], df[2], \"--\", color=\"red\", lw=1, label=\"Simulated\")\n\nplt.xlabel(\"Time [s]\"); plt.ylabel(\"Amplitude [V]\")\nplt.xlim(0, plt_tmax); plt.ylim(v_offset, v_offset+1.5*v_step)\nplt.grid(True, lw=0.3)\nplt.legend(framealpha=1, edgecolor=\"black\")\nplt.gca().xaxis.set_major_formatter(EngFormatter(places=0))\nplt.tight_layout(); plt.show()",
  "4": "import numpy as np, matplotlib.pyplot as plt, pandas as pd\nfrom scipy import signal\nfrom matplotlib.ticker import EngFormatter\n\n\"\"\"Import simulated data (tsv)\"\"\"\n# df = pd.read_csv(\"cad4_data.tsv\", sep=\"\\t\", header=None)\n\nplt_fmin, plt_fmax, w0 = 1e3, 1e6, 2 * np.pi * 100e3\nfreq = np.logspace(np.log10(plt_fmin), np.log10(plt_fmax), 1000)\n\nsys_num, sys_den = signal.cheby1(2, 1, w0, analog=True)\nsys = signal.TransferFunction(sys_num, sys_den)\n_, mag, _ = signal.bode(sys, 2 * np.pi * freq)\n\nplt.figure(figsize=(4, 3), dpi=300)\nplt.semilogx(freq, mag, \"-\", color=\"black\", lw=1.5, label=\"Chebyshev 1dB (Theory)\")\n\n\"\"\"Plot simulated data (tsv)\"\"\"\n# plt.semilogx(df[0], df[1], \"--\", color=\"red\", lw=1, label=\"Simulated\")\n\nplt.xlabel(\"Frequency [Hz]\"); plt.ylabel(\"Magnitude [dB]\")\nplt.xlim(plt_fmin, plt_fmax); plt.ylim(-50, 20)\nplt.grid(True, which=\"both\", lw=0.3)\nplt.legend(framealpha=1, edgecolor=\"black\")\nplt.gca().xaxis.set_major_formatter(EngFormatter(places=0))\nplt.tight_layout(); plt.show()\n\nimport numpy as np, matplotlib.pyplot as plt, pandas as pd\nfrom scipy import signal\nfrom matplotlib.ticker import EngFormatter\n\n\"\"\"Import simulated data (tsv)\"\"\"\n# df = pd.read_csv(\"cad4_tran.tsv\", sep=\"\\t\", header=None)\n\nplt_tmax, w0 = 20e-6, 2 * np.pi * 100e3\nv_step, v_offset = 50e-3, 400e-3\t\t\t# Adjust these values based on the simulated output\nt = np.linspace(0, plt_tmax, 1000)\n\nsys_num, sys_den = signal.cheby1(2, 1, w0, analog=True)\nsys = signal.TransferFunction(sys_num, sys_den)\n_, y = signal.step(sys, T=t)\n\nplt.figure(figsize=(4, 3), dpi=300)\nplt.plot(t, v_offset+y*v_step, \"-\", color=\"black\", lw=1.5, label=\"Chebyshev 1dB (Theory)\")\n\n\"\"\"Plot simulated data (tsv)\"\"\"\n# plt.plot(df[0], df[2], \"--\", color=\"red\", lw=1, label=\"Simulated\")\n\nplt.xlabel(\"Time [s]\"); plt.ylabel(\"Amplitude [V]\")\nplt.xlim(0, plt_tmax); plt.ylim(v_offset, v_offset+1.5*v_step)\nplt.grid(True, lw=0.3)\nplt.legend(framealpha=1, edgecolor=\"black\")\nplt.gca().xaxis.set_major_formatter(EngFormatter(places=0))\nplt.tight_layout(); plt.show()",
  "5": "import numpy as np, matplotlib.pyplot as plt, pandas as pd\nfrom matplotlib.ticker import EngFormatter\n\n\"\"\"Import simulated data (tsv)\"\"\"\n# df = pd.read_csv(\"cad5_data.tsv\", sep=\"\\t\", header=None)\n\nfs, fmax = 1e6, 10e6\nf = np.linspace(0, fmax, 10000)\nH = 0.5 + 0.5 * np.sinc(f/(2*fs)) * np.exp(-1j*np.pi*f/(2*fs))\n\nfig, (ax1, ax2) = plt.subplots(2, 1, figsize=(4, 6), sharex=True, dpi=300)\n\n# AC Magnitude response\nax1.plot(f, 20*np.log10(np.abs(H)), lw=2.5, c='black', label='Theory')\nax1.axhline(20*np.log10(0.5), c='red', ls=':')\nax1.set(ylim=(-10, 2), ylabel='Magnitude (dB)')\n\n# AC Phase response\nax2.plot(f, np.angle(H, deg=True), lw=2.5, c='black', label='Theory')\nax2.set(xlim=(0, fmax), ylim=(-90, 90), xlabel='Frequency (Hz)', ylabel='Phase (deg)')\nax2.xaxis.set_major_formatter(EngFormatter(places=0))\n\n\"\"\"Plot simulated data (tsv)\"\"\"\n# ax1.plot(df[0], df[1], \"--y\", lw=1, label='Simulated')    # Magnitude\n# ax2.plot(df[0], df[2], \"--y\", lw=1, label='Simulated')    # Phase\n\nfor ax in (ax1, ax2):\n    ax.grid(True, ls='--', alpha=0.6)\n    ax.legend()\n\nplt.tight_layout(h_pad=0.5)\nplt.show()",
  "6": "import numpy as np, matplotlib.pyplot as plt, pandas as pd\nfrom scipy import signal\nfrom matplotlib.ticker import EngFormatter\n\n\"\"\"Import simulated data (tsv)\"\"\"\n# df = pd.read_csv(\"cad6_data.tsv\", sep=\"\\t\", header=None)\n\nfs = 1e6\nplt_fmin, plt_fmax = 1e3, 1e7\nf = np.logspace(np.log10(plt_fmin), np.log10(plt_fmax), 1000)\n\n# 1st-order RC LPF\nR, C = 1e6, 1e-12\nwc = 1/(R*C)\n_, H_LPF = signal.freqs([1], [1/wc, 1], worN=2*np.pi*f)\n\n# Track-and-hold\nH_TH = 0.5 + 0.5 * np.sinc(f/(2*fs)) * np.exp(-1j*np.pi*f/(2*fs))\n\n# Sample-and-hold\nH_SH = np.sinc(f/fs) * np.exp(-1j*np.pi*f/fs)\n\nplt.figure(figsize=(4, 3), dpi=300)\nplt.semilogx(f, 20*np.log10(np.abs(H_LPF)), \"--\", color='black', lw=1, label=\"Theory (RC LPF)\")\n\n\"\"\"Plot chosen sampling theory\"\"\"\n# plt.semilogx(f, 20*np.log10(np.abs(H)), \"-.\", color='gray', lw=1, label=\"Theory (Sampling)\")\n\n\"\"\"Plot simulated data (tsv)\"\"\"\n# plt.semilogx(df[0], df[1], \"-\", color='red', lw=1, label=\"Simulated SC Filter\")\n\nplt.xlabel(\"Frequency [Hz]\"); plt.ylabel(\"Magnitude [dB]\")\nplt.xlim(plt_fmin, plt_fmax); plt.ylim(-50, 20)\nplt.grid(True, which=\"both\", lw=0.3)\nplt.legend(framealpha=1, edgecolor=\"black\")\nplt.gca().xaxis.set_major_formatter(EngFormatter(places=0))\nplt.tight_layout(); plt.show()\n",
  "8": "import numpy as np\nfrom matplotlib.ticker import EngFormatter\n\ndef coherent_sampling(fin, Fs, N):\n    \"\"\"\n    Returns the adjusted input frequency for coherent sampling.\n\n    Parameters:\n        fin  : input frequency (Hz)\n        Fs   : sample rate (Hz)\n        N    : number of samples\n\n    Returns:\n        Adjusted fin (Hz) such that M/N = fin/Fs, where M is the nearest prime to N*fin/Fs.\n    \"\"\"\n    x = int(np.ceil(N * fin / Fs))\n    primes = [n for n in range(2, x*2) if all(n % i for i in range(2, n))]\n    M = primes[np.argmin(np.abs(np.array(primes) - x))]\n    return Fs * M / N\n\nfmt = EngFormatter(places=6)\nprint(f\"Adjusted f_in: {fmt(coherent_sampling(100e3, 1e6, 2**8))}Hz\")",
  "9": "import numpy as np, matplotlib.pyplot as plt, pandas as pd\nfrom matplotlib.ticker import EngFormatter\n\n\"\"\"Import simulated data (tsv)\"\"\"\n# df = pd.read_csv(\"cad9.tsv\", sep=\"\\t\", header=None)\n# nd_sim   = df.iloc[:, 0].values\n# enob_sim = df.iloc[:, 1].values\n\n# ADC parameters\nN    = 8\nVFS  = 1.0\nfs   = 1e6\n\n# Derived\nLSB   = VFS / 2**N\nPq    = LSB**2 / 12            # quantization noise power\nPs    = VFS**2 / 8             # full-scale sinusoid signal power\nP_nd  = Pq                     # ideal case: noise+distortion = quantization only\n\n# Sweep nd [V/sqrt(Hz)]\nnd = np.logspace(-8, -4, 200)\n\nSNDR_dB = 10 * np.log10(Ps / (P_nd + nd**2 * fs/2))\nENOB    = (SNDR_dB - 1.76) / 6.02\n\n# Plot\nplt.figure(figsize=(4, 3), dpi=300)\nplt.semilogx(nd, ENOB, 'b-', linewidth=2, label='Theoretical ENOB')\n# plt.semilogx(nd_sim, enob_sim, 'r--', linewidth=1, label='Simulated ENOB')\n# plt.semilogx(nd_sim, enob_sim, 'ro', markersize=4, markerfacecolor='none')\nplt.xlabel('Noise density [V/√Hz]')\nplt.gca().xaxis.set_major_formatter(EngFormatter(places=0))\nplt.ylabel('ENOB  [bits]')\nplt.grid(True, which='both', alpha=0.3)\nplt.legend()\nplt.tight_layout()\nplt.show()"
};

;
'use strict'
window.setupLearning=({items,index,icon,E,link,row,saveBtn})=>{
 const talks=items.filter(x=>x.plenary),years=[...new Set(talks.map(x=>String(x.plenary.year)))].sort().reverse()
 const archive='https://www.isscc.org/isscc-plenary-videos'
 const route=x=>'#isscc/'+x.plenary.year+'/'+x.plenary.slot.split('.')[1]
 const notes=items.filter(x=>x.campus==='Lin'&&x.html&&x.kind==='论文精读')
 const documents=x=>x.docs||((x.id==='l01'&&x.campus)?['a29','a34'].map(id=>index.get(id)).map(r=>({title:r.title,path:r.file})):[])
 const youtubeURL=x=>[x.youtube,x.url].find(u=>u&&/^https:\/\/(?:www\.)?(?:youtube\.com|youtu\.be)\//i.test(u))
 function watchNote(u,first=false){
  return `<div class="watch-note">${link(u,(first?'在 YouTube 观看首讲 ':'在 YouTube 观看 ')+icon('new',14),'txt')}<span>中国大陆播放可能需要 VPN</span></div>`
 }
 function video(x){
  const u=youtubeURL(x)
  if(!u)return ''
  const src=new URL(u),v=src.hostname==='youtu.be'?src.pathname.slice(1):src.searchParams.get('v'),playlist=src.searchParams.get('list')
  const clip=/^[a-zA-Z0-9_-]{11}$/.test(v||'')?v:''
  const list=/^PL[a-zA-Z0-9_-]{10,70}$/.test(playlist||'')?playlist:''
  if(!list&&!clip)return watchNote(u)
  const path=(clip||'videoseries')+'?playsinline=1&rel=0'+(list?'&list='+list:'')
  const y=x.plenary
  return `<div class="movie"><button type="button" class="poster" data-film="${E(path)}" aria-label="播放 ${E(x.title)}">
  <span class="filmbrand">${y?'ISSCC '+y.year:'YouTube'}<small>${y?'PLENARY  /  '+y.slot:list?'课程播放列表':x.requiresYT?'课程首讲':'视频讲解'}</small></span>
  <span class="playdisc"><svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><path d="M7 4v16l13-8z"/></svg></span>
  <span class="filmcue">${y?E(x.by.split(' · ')[0]):x.requiresYT?'播放首讲':'点击播放'}<small>${y?'播放大会报告':'通过 YouTube 加载'}</small></span></button></div>${watchNote(u,x.requiresYT)}`
 }
 document.addEventListener('click',e=>{
  const play=e.target.closest('[data-film]')
  if(play){
   const f=document.createElement('iframe')
   f.title=play.getAttribute('aria-label')
   f.allow='accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen'
   f.referrerPolicy='strict-origin-when-cross-origin'
   f.allowFullscreen=true
   f.src='https://www.youtube-nocookie.com/embed/'+play.dataset.film+'&autoplay=1'
   play.replaceWith(f)
  }
  const doc=e.target.closest('[data-doc]')
  if(doc){
   const reader=doc.closest('.docs'),frame=reader.querySelector('iframe')
   if(doc.getAttribute('aria-pressed')==='true')return
   for(const b of reader.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===doc))
   frame.title=doc.textContent
   frame.src=doc.dataset.doc+'#view=FitH'
   reader.querySelector('a').href=doc.dataset.doc
  }
 })
 function conference(year,n){
  year=years.includes(year)?year:years[0]
  const current=talks.filter(x=>String(x.plenary.year)===year)
  const x=current.find(x=>x.plenary.slot==='1.'+n)||current[0]
  return `<div class="crumb"><a href="#courses">课程与视频</a><i>/</i>ISSCC 大会报告</div>
  <div class="confhead"><h1>ISSCC 大会报告</h1><div class="years">${years.map(y=>`<a href="#isscc/${y}" ${year===y?'aria-current="page"':''}>${y}</a>`).join('')}</div></div>
  <div class="conference"><section class="screen panel">${video(x)}<div class="filminfo">
  <div class="titleRow"><h2>${E(x.title)}</h2>${saveBtn(x.id)}</div><p class="english" lang="en">${E(x.plenary.title)}</p>
  <p class="credit">${E(x.by)}</p><p>${E(x.desc)}</p>
  <div class="filmfooter">${link(x.plenary.program,'当届日程 '+icon('new',14),'txt')}${link(archive,'大会官网 '+icon('new',14),'txt')}</div>
  <p class="hint">点击播放才会连接 YouTube。若无法在站内播放，可使用视频下方的原片链接。</p></div></section>
  <aside class="panel playlist"><h2>${year} 年全会 <span>4 场</span></h2>
  ${current.map(r=>`<a href="${route(r)}" ${x===r?'aria-current="true"':''}><span>${r.plenary.slot}</span><div><b>${E(r.title)}</b><small>${E(r.by.split(' · ')[0])}</small></div></a>`).join('')}</aside></div>`
 }
 function banner(){
  return `<a class="confstrip" href="#isscc"><span>${icon('play',22)} ISSCC 大会报告</span><small>2022 – 2026　·　20 场</small><b aria-hidden="true">→</b></a>`
 }

 const labsFor={aalto:['order','ripple','sallen'],'aalto-ic':['mos','gbw','slew'],'aalto-mos':['mos'],'aalto-feedback':['damping','gbw'],'aalto-alias':['adc','fft'],cad3:['biquad','damping','rc'],cad4:['sallen','ripple','order'],cad5:['track','charging'],cad6:['sc','rc'],cad8:['fft','adc'],cad9:['enob','ktc']}
 const cadIds=['cad3','cad4','cad5','cad6','cad8','cad9']
 const details={
   cad3:'先把品质因数设成 0.5，比较阶跃和交流响应。再把阻尼调小，观察过冲。',
   cad4:'用原例观察 1 dB 通带纹波。站内的 Sallen–Key 实验采用单位增益运放，可用来对比电容比与 Q 的关系。',
   cad5:'改变跟踪时间，比较采样前后的建立误差。原例中的电路仿真数据导入行默认关闭。',
   cad6:'原例默认绘制 RC 曲线。如需加入采样响应，取消相应绘图行的注释，并将其中的 H 改为已定义的 H_TH 或 H_SH。',
   cad8:'原例在给定的小样本范围内用素数挑选周期数。换采样点数时，应重新检查周期数与采样点数是否互质。',
   cad9:'先比较正弦基波和总噪声功率。带内失真也纳入分母后，用信噪失真比估计 ENOB。'
 }
 const codeText=n=>[
    ...window.aaltoCode.license.split('\n').map(l=>'# '+l),
    '# https://github.com/KwantaeKim/ELEC-E3530/blob/main/CAD'+n+'.ipynb','',window.aaltoCode[n]
 ].join('\n')
 function companion(x){
   const links=window.labFragment('related',labsFor[x.id])
   if(!cadIds.includes(x.id)){
      const follow=x.id==='aalto'?cadIds:x.id==='aalto-ic'?['aalto-mos','aalto-feedback']:[]
      return links+video(x)+(follow.length?`<section class="notelist"><h2>${x.id==='aalto'?'配套实验 · 从滤波器到 ADC':'器件与反馈演示'}</h2>${follow.map(k=>row(index.get(k))).join('')}</section>`:'')
   }
   const n=x.id.slice(3)
   return `${links}${video(x)}<div class="cad-python"><h2>Python 实验代码</h2>
   <p>${details[x.id]}</p>
   <p>使用 Python 3 和 ${n==='8'?'NumPy、Matplotlib':'NumPy、Matplotlib、pandas、SciPy'}。代码来自 Kwantae Kim 的课程仓库，保留原始代码单元，不含运行结果。浏览器内的交互模型由 FICS OpenLab 独立编写。</p>
   <div><button type="button" class="btn outlined" data-source="${n}">保存 CAD${n}.py ↓</button><a class="txt" href="#read/aalto">查看完整课程 →</a></div>
   <pre tabindex="0" aria-label="CAD${n} Python 示例"><code>${E(window.aaltoCode[n])}</code></pre>
   <details><summary>MIT License · © 2026 Kwantae Kim</summary><pre>${E(window.aaltoCode.license)}</pre></details></div>`
 }
 document.addEventListener('click',e=>{
   const n=e.target.closest('[data-source]')?.dataset.source
   if(!cadIds.includes('cad'+n))return
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([codeText(n)],{type:'text/plain;charset=utf-8'}))
   a.download='CAD'+n+'.py'
   a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 })

 function isReading(x){return Boolean(cadIds.includes(x.id)||x.html||x.docs||x.campus&&(x.id==='l04'||x.id==='l01'||x.ext==='PDF'))}
 function reader(x){
  if(Object.hasOwn(labsFor,x.id))return companion(x)
  const docs=documents(x)
  if(docs.length)return `<section class="docs"><div>${docs.map((d,i)=>`<button type="button" data-doc="${E(d.path)}" aria-pressed="${i===0}">${E(d.title)}</button>`).join('')}</div>
   <iframe loading="lazy" src="${E(docs[0].path)}#view=FitH" title="${E(docs[0].title)}"></iframe>${link(docs[0].path,'单独查看当前 PDF '+icon('new',14),'txt')}</section>`
  if(x.id==='l04'&&notes.length)return `<section class="notelist"><h2>论文精读 · ${notes.length} 篇</h2>${notes.map(row).join('')}</section>`
  if(x.templates)return `<div class="downloads">${x.templates.map(t=>`<a class="btn outlined" href="${E(t.path)}" download>${E(t.title)} ↓</a>`).join('')}</div>`
  if(x.html)return `<div class="article ${x.stamp?'marked':'fulltext'}">${x.html}</div>`
  if(x.file&&x.ext==='PDF')return `<iframe title="PDF 阅读器" src="${E(x.file)}#view=FitH" loading="lazy"></iframe>`
  return video(x)
 }
 return {conference,banner,isReading,reader,route,youtubeURL}
}

/* Stages keep their own progress keys so inserting a lesson never moves a check mark. */
window.setupStudy=({routes,index,E,icon,list,resourceRow})=>{
 const levels=['入门','提高','进阶']
 const keyOf=(r,s)=>r.id+s.key
 const url=(r,s)=>'#path/'+r.id+'/'+s.key
 const routeFor=id=>routes.find(r=>r.id===id)
 const stageFor=(r,key)=>r.steps.find(s=>s.key===key)||r.steps[0]
 const digits=n=>String(n).padStart(2,'0')
 const ticks=(r,s)=>`<span class="step-index" data-tick="${keyOf(r,s)}">${digits(r.steps.indexOf(s)+1)}</span>`
 // Reuse the saved reading position only for a direct, same-tab round trip.
 // Shared reading URLs and modified clicks still follow their normal href.
 let stageReading=null
 document.addEventListener('click',e=>{
   const a=e.target.closest('a')
   if(!a||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.target)return
   if(a.hasAttribute('data-study-back')&&stageReading===location.hash){
     e.preventDefault()
     stageReading=null
     history.back()
     return
   }
   stageReading=a.closest('.study-intro')&&a.hash.startsWith('#read/')?a.hash:null
 })
 window.addEventListener('hashchange',()=>{if(stageReading!==location.hash)stageReading=null})
 function back(id,key){
   const r=routeFor(id),step=r?.steps.find(s=>s.key===key)
   return step?`<a class="path-back" data-study-back href="${url(r,step)}">← 返回${E(r.name)} · ${E(step.title)}</a>`:''
 }
 function studyGuide(guide,trail){
   if(!guide)return ''
   const steps=guide.steps.map(([action,id,label])=>{
     const ref=index.get(id)
     const link=ref?` <a href="#read/${ref.id}${trail}">${E(label)}${ref.requiresYT?'（视频可能需 VPN）':''} →</a>`:''
     return `<li>${E(action)}${link}</li>`
   })
   return `<section class="study-guide"><h3>${E(guide.title)}</h3><ol>${steps.join('')}</ol></section>`
 }
 function studyReadings(stage,cards){
   const notes=stage.extra.filter(k=>index.get(k).kind==='应用笔记')
   const extra=stage.extra.filter(k=>index.get(k).kind!=='应用笔记')
   const fold=(title,ids,content,cls='')=>ids.length?
     `<details class="study-extra${cls}"><summary>${E(title)} · ${ids.length} 项 ${icon('plus',17)}</summary>${content}</details>`:''
   const parts=[fold('应用笔记',notes,cards(notes),' study-notes')]
   // Lab associations are appended at build time. Keep unassigned readings accessible by level.
   const remaining=new Set(extra)
   for(const {title,ids=[],lab} of stage.readingGroups||[]){
     const entries=extra.filter(k=>remaining.has(k)&&(ids.includes(k)||(lab&&index.get(k).companion===lab)))
     entries.forEach(k=>remaining.delete(k))
     parts.push(fold(title,entries,cards(entries)))
   }
   const further=['入门','进阶'].map(level=>{
     const entries=[...remaining].filter(k=>index.get(k).level===level)
     return entries.length?`<section class="study-more"><h3>${level} · ${entries.length} 项</h3>${cards(entries)}</section>`:''
   }).join('')
   parts.push(fold('延伸阅读',[...remaining],further))
   return parts.join('')
 }
 function page(id,key){
   const r=routeFor(id)
   if(!r)return ''
   const s=stageFor(r,key),i=r.steps.indexOf(s)
   const all=r.steps.length,trail='/path/'+id+'/'+s.key
   const cards=ids=>ids.map(k=>resourceRow(index.get(k),trail)).join('')
   const groups=levels.map(level=>[level,r.steps.filter(x=>x.level===level)])
   const nav=groups.map(([level,steps])=>`<div><h3>${level}</h3>${steps.map(step=>
     `<a href="${url(r,step)}" ${s===step?'aria-current="step"':''}>${ticks(r,step)}<span>${E(step.title)}</span></a>`).join('')}</div>`).join('')
   const options=groups.map(([level,steps])=>`<optgroup label="${level}">${steps.map(step=>
     `<option value="${step.key}" ${s===step?'selected':''}>${digits(r.steps.indexOf(step)+1)}　${E(step.title)}</option>`).join('')}</optgroup>`).join('')
   const labName=k=>E(window.labBench.name(k))
   return `<div class="crumb"><a href="#paths">学习路线</a><i>/</i>${E(r.name)}</div>
   <div class="study-heading"><div><h1>${E(r.name)}</h1><p>${E(r.goal)}</p></div>
    <div class="study-total"><span aria-live="polite"></span><progress max="${all}" value="0" aria-label="学习进度"></progress></div>
   </div>
   <div class="study" data-route="${r.id}">
    <aside class="stage-nav panel" aria-label="路线目录">${nav}</aside>
    <div class="stage-select" role="group" aria-label="本阶段导航">
      <select id="stage-select" aria-label="切换阶段">${options}</select>
      <button type="button" data-study-jump="intro">资料</button>
      <button type="button" data-study-jump="practice">实验</button>
      <button type="button" data-study-jump="quiz">自测</button>
    </div>
    <div class="stage">
     <section class="study-intro panel">
      <div class="step"><b>${s.level}　·　第 ${i+1} 阶段</b><label><input type="checkbox" data-progress="${keyOf(r,s)}"> 已完成</label></div>
      <h2>${E(s.title)}</h2><p>${E(s.task)}</p>
      ${studyGuide(s.guide,trail)}
      ${r.id==='fab'?'<a class="cf-study" href="#chip">从一片硅到一颗芯片 · 全流程动画 →</a>':''}
      <h3 class="study-part">核心资料</h3>
      <div class="study-core">${cards(s.read)}</div>
      ${studyReadings(s,cards)}
     </section>
     <section class="study-practice panel">
      <div class="practice-head"><h2>互动实验</h2><a class="txt" data-lab-full href="#lab/${s.labs[0][0]}">独立打开 ↗</a></div>
      ${s.labs.length>1?`<div class="practice-tabs" role="group" aria-label="本阶段实验">${s.labs.map(([k],j)=>`<button type="button" aria-pressed="${j===0}" data-practice="${k}">${labName(k)}</button>`).join('')}</div>`:`<h3 class="practice-name">${labName(s.labs[0][0])}</h3>`}
      <p class="practice-task" aria-live="polite"></p>
      <div id="practice"></div>
     </section>
     <section class="study-quiz panel">
      <h2>阶段自测</h2><p>${E(s.check)}</p>
      <details><summary><span>查看解析</span><span>收起解析</span>${icon('plus',16)}</summary><p>${E(s.answer)}</p></details>
     </section>
     <div class="study-next">
       <a class="txt" href="${i?url(r,r.steps[i-1]):'#paths'}">← ${i?'上一阶段':'全部路线'}</a>
       <a class="btn" id="step-forward" href="${i+1<all?url(r,r.steps[i+1]):'#paths'}">${i+1<all?'下一阶段':'返回路线'} →</a>
     </div>
    </div>
   </div>`
 }
 function update(){
   const element=document.querySelector('.study[data-route]')
   if(!element)return
   const r=routeFor(element.dataset.route),progress=new Set(list('progress'))
   const done=r.steps.filter(s=>progress.has(keyOf(r,s))).length
   document.querySelector('.study-total progress').value=done
   document.querySelector('.study-total span').textContent=`已完成 ${done} / ${r.steps.length} 个阶段`
   const box=element.querySelector('[data-progress]')
   box.checked=progress.has(box.dataset.progress)
   const forward=element.querySelector('#step-forward')
   const last=forward.hash==='#paths'
   forward.textContent=box.checked?(last?'返回路线 →':'下一阶段 →'):(last?'完成并返回路线 →':'完成并继续 →')
   element.querySelectorAll('[data-tick]').forEach((tag,i)=>{
     const checked=progress.has(tag.dataset.tick)
     tag.textContent=checked?'✓':digits(i+1)
     tag.closest('a').classList.toggle('is-done',checked)
     const option=element.querySelector('#stage-select').options[i]
     option.textContent=(checked?'✓ ':'')+digits(i+1)+'　'+r.steps[i].title
   })
 }
 function bind(id,key){
   const r=routeFor(id)
   if(!r)return
   const s=stageFor(r,key)
   const pane=document.querySelector('.study-practice')
   const buttons=pane.querySelectorAll('[data-practice]')
   function play(k){
     const lab=s.labs.find(pair=>pair[0]===k)
     if(!lab)return
     for(const btn of buttons)btn.setAttribute('aria-pressed',String(btn.dataset.practice===k))
     pane.querySelector('.practice-task').textContent=lab[1]
     pane.querySelector('[data-lab-full]').href='#lab/'+k
     window.labBench.open(pane.querySelector('#practice'),k)
   }
   for(const btn of buttons)btn.onclick=()=>{
     if(btn.getAttribute('aria-pressed')==='true')return
     play(btn.dataset.practice)
     // Keep the experiment in this history entry, independent of completion or new visits.
     try{history.replaceState({...history.state,studyLab:btn.dataset.practice},'')}catch{}
   }
   for(const btn of document.querySelectorAll('[data-study-jump]'))btn.onclick=()=>{
     const section=document.querySelector('.study-'+btn.dataset.studyJump)
     const heading=section.querySelector('h2')
     heading.tabIndex=-1
     heading.focus({preventScroll:true})
     section.scrollIntoView({block:'start'})
   }
   document.querySelector('#stage-select').onchange=e=>{location.hash=url(r,stageFor(r,e.target.value))}
   document.querySelector('#step-forward').onclick=e=>{
     if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
     const box=document.querySelector('[data-progress]')
     if(!box.checked)box.click()
   }
   update()
   const selected=history.state?.studyLab
   play(s.labs.some(([id])=>id===selected)?selected:s.labs[0][0])
 }
 return {page,back,bind,update}
}
