'use strict'
// Dimensionless growth and diffusion coefficients are illustrative, not process recipes.
window.makeProcess = ({fmt,stat,plot}) => {
  const fab='微纳工艺', mat='材料表征'
  const unit=u=>x=>fmt(x,3)+' '+u
  const num=x=>fmt(x,3), nm=unit('nm'), mv=unit('mV')
  const pct=x=>fmt(100*x,2)+'%'
  const fraction=['1','0.75','0.5','0.25','0']
  const square=x=>x*x
  return {
    litho:{
      group:fab,title:'光刻分辨率与焦深',
      question:'数值孔径加倍，能印的线条和允许的离焦范围怎样变化？',
      cfg:[
        ['na','数值孔径 NA',0.4,1,0.01,0.45,num],
        ['lambda','波长 λ',200,400,5,300,nm],
        ['k','分辨率系数 k₁',0.3,0.75,0.01,0.5,num]
      ],
      chartTitle:'成像尺寸与对焦余量',legends:['最小线宽','焦深'],
      x:'数值孔径 NA',y:'长度 (nm)',
      formula:'CD = k₁λ / NA　DOF = k₂λ / NA²',
      model:'采用瑞利尺度关系。这里用 k₂ = 0.5 定义焦深，固定成像介质和判据。两个标记对应同一数值孔径。忽略像差和光刻胶非线性。',
      preset:'将 NA 设为 0.90',
      apply:s=>{s.na=0.9},
      render:({na,lambda,k})=>{
        const cd=a=>k*lambda/a, dof=a=>0.5*lambda/square(a)
        const u=(na-0.4)/0.6
        return {
          plot:plot({xt:['0.4','0.55','0.7','0.85','1'],yt:['1280','960','640','320','0'],
            curves:[cd,dof].map(f=>v=>f(0.4+0.6*v)/1280),
            dots:[[u,cd(na)/1280,'teal'],[u,dof(na)/1280,'orange']],
            label:'最小线宽和焦深随数值孔径增大而减小，当前焦深 '+nm(dof(na))}),
          readings:stat('最小线宽',fmt(cd(na),1)+' nm')+stat('焦深',fmt(dof(na),1)+' nm')+stat('焦深 / 线宽',fmt(dof(na)/cd(na))),
          note:'与 NA = 0.45 相比，最小线宽变为 <b>'+pct(0.45/na)+'</b>，焦深变为 <b>'+pct(square(0.45/na))+'</b>。增大孔径能分辨更细的线条，也让晶圆表面的高度起伏更容易造成失焦。'
        }
      }
    },
    diffusion:{
      group:fab,title:'扩散浓度剖面',
      question:'杂质总量不变，扩散得越深，表面浓度为什么越低？',
      cfg:[
        ['t','归一化时间 t',0,4,0.1,1,num],
        ['d','相对扩散系数 D',0.25,2,0.05,1,num],
        ['x','观察深度 x / L₀',0,6,0.05,1,num]
      ],
      chartTitle:'有限源扩散',legends:['扩散后','初始分布'],
      x:'深度 x / L₀',y:'浓度 / 初始表面浓度',
      formula:'s = √(1 + Dt)　C / C₀ = e<sup>−[x/(L₀s)]²</sup> / s',
      model:'初始为半高斯剖面，表面无通量，扩散系数均匀。L₀ 是初始浓度降到峰值 1/e 处的深度。时间单位为 L₀²/(4D₀)，D 表示相对参考扩散系数 D₀ 的倍数。',
      preset:'让扩散宽度变为初始的两倍',
      apply:s=>{s.t=3;s.d=1;s.x=2},
      render:({t,d,x})=>{
        const s=Math.sqrt(1+d*t)
        const c=(v,w)=>Math.exp(-square(v/w))/w
        const local=c(x,s)
        return {
          plot:plot({xt:['0','1.5','3','4.5','6'],yt:fraction,
            curves:[u=>c(6*u,s),u=>c(6*u,1)],dots:[[x/6,local,'teal']],
            label:'扩散前后的半高斯剖面，当前表面浓度是初始值的 '+pct(1/s)}),
          readings:stat('相对宽度 s',num(s))+stat('相对峰值',pct(1/s))+stat('观察点浓度比',local<0.0001?'＜0.01%':pct(local)),
          note:'深度为 <b>'+num(s)+' L₀</b> 时，浓度降到当前峰值的 1/e。峰值乘以宽度保持不变，因此从表面积分到无限深处的杂质总量守恒。把观察点移到较深处，比较两条曲线。'
        }
      }
    },
    oxidation:{
      group:fab,title:'氧化层生长',
      question:'增加相同的时间，为什么后期长出的氧化层更薄？',
      cfg:[
        ['t','归一化时间 t',0,8,0.1,1,num],
        ['a','模型系数 A',0.5,2,0.05,2,num],
        ['b','模型系数 B',0.5,2,0.05,1,num]
      ],
      chartTitle:'从反应限制到扩散限制',legends:['完整模型','厚膜近似'],
      x:'归一化时间 t',y:'归一化厚度 x',
      formula:'x² + Ax = Bt　dx/dt = B / (2x + A)',
      model:'Deal–Grove 线性抛物模型，初始厚度取零，所有变量已无量纲化。厚膜近似 x ≈ √(Bt) 只在 x 远大于 A 时适用。该模型不描述超薄氧化层的初期偏差。',
      preset:'观察厚膜区的平方根规律',
      apply:s=>{s.t=8;s.a=0.5;s.b=2},
      render:({t,a,b})=>{
        const growth=v=>2*b*v/(Math.sqrt(a*a+4*b*v)+a)
        const x=growth(t), speed=b/(2*x+a)
        return {
          plot:plot({xt:['0','2','4','6','8'],yt:['4','3','2','1','0'],
            curves:[u=>growth(8*u)/4,u=>Math.sqrt(8*b*u)/4],dots:[[t/8,x/4,'teal']],
            label:'氧化层生长逐渐变慢，当前归一化厚度 '+num(x)}),
          readings:stat('厚度 x',num(x))+stat('瞬时生长速率',num(speed))+stat('相对初速',pct(speed*a/b)),
          note:'初始斜率 B/A 为 <b>'+num(b/a)+'</b>。当厚度达到 A/2 = '+num(a/2)+' 时，速率降为初速的一半。膜越厚，氧化剂到达反应界面的扩散路径越长。'
        }
      }
    },
    yield:{
      group:fab,title:'缺陷密度与良率',
      question:'同样的缺陷密度下，芯片关键面积翻倍会损失多少良率？',
      cfg:[
        ['area','关键面积 A',10,500,5,200,unit('mm²')],
        ['density','致命缺陷密度 D',0,1.5,0.05,0.5,unit('个/cm²')],
        ['count','投产芯片数',100,2000,50,1000,unit('颗')]
      ],
      chartTitle:'无致命缺陷的概率',legends:['当前密度','密度减半'],
      x:'关键面积 (mm²)',y:'良率 (%)',
      formula:'μ = AD　Y = e<sup>−μ</sup>',
      model:'泊松模型假设致命点缺陷随机、独立且均匀分布。面积先由 mm² 换算为 cm²。固定投产颗数，只估算缺陷损失，不考虑排片、冗余修复或系统性失效。',
      preset:'将关键面积设为 400 mm²',
      apply:s=>{s.area=400},
      render:({area,density,count})=>{
        const mean=area*density/100, good=Math.exp(-mean)
        const ratio=Math.exp(-2*density)
        return {
          plot:plot({xt:['0','125','250','375','500'],yt:['100','75','50','25','0'],
            curves:[u=>Math.exp(-5*u*density),u=>Math.exp(-2.5*u*density)],
            dots:[[area/500,good,'teal']],label:'面积与良率的关系，预计良率 '+pct(good)}),
          readings:stat('每颗平均缺陷',num(mean))+stat('预计良率',pct(good))+stat('预计良品数',fmt(count*good,1)+' 颗'),
          note:density===0?'缺陷密度为零时，模型中的良率恒为 <b>100%</b>。调高缺陷密度，观察大面积芯片的变化。':
            '面积由 200 增至 400 mm²，良率从 <b>'+pct(ratio)+'</b> 变为 <b>'+pct(ratio*ratio)+'</b>。两个等面积区域都必须无缺陷，因此良率相乘。预计良品数是多批次平均值。'
        }
      }
    },
    film:{
      group:mat,title:'薄膜干涉与反射',
      question:'在基底表面加一层透明膜，为什么反射反而更弱？',
      cfg:[
        ['n','膜层折射率 n',1.1,2.2,0.01,1.4,num],
        ['thick','薄膜厚度 d',0,400,1,160,nm],
        ['lambda','观察波长 λ',400,800,5,600,nm]
      ],
      chartTitle:'单层膜反射光谱',legends:['镀膜后','裸基底'],
      x:'真空波长 (nm)',y:'反射率 (%)',
      formula:'往返相位 δ = 4πnd / λ',
      model:'光从空气垂直入射，基底折射率设为 2.25。用菲涅耳系数叠加薄膜内的多次反射，忽略吸收、色散及基底背面的反射。绿点标出观察波长。',
      preset:'将 600 nm 处的反射降为零',
      apply:s=>{s.n=1.5;s.thick=100;s.lambda=600},
      render:({n,thick,lambda})=>{
        const substrate=2.25, a=(1-n)/(1+n), b=(n-substrate)/(n+substrate)
        const bare=square((1-substrate)/(1+substrate))
        const reflect=w=>{
          const mix=2*a*b*Math.cos(4*Math.PI*n*thick/w)
          return Math.max(0,(a*a+b*b+mix)/(1+square(a*b)+mix))
        }
        const value=reflect(lambda)
        return {
          plot:plot({xt:['400','500','600','700','800'],yt:['16','12','8','4','0'],
            curves:[u=>reflect(400+400*u)/0.16,()=>bare/0.16],
            dots:[[(lambda-400)/400,value/0.16,'teal']],label:'薄膜与裸基底反射率比较，选定波长反射率 '+pct(value)}),
          readings:stat('镀膜反射率',pct(value))+stat('裸片反射率',pct(bare))+stat('光学厚度 nd',fmt(n*thick,1)+' nm'),
          note:'当 n = √(1 × 2.25) = <b>1.5</b> 且光学厚度为四分之一波长时，两界面反射振幅匹配并相消。对于 '+nm(lambda)+' 的光，四分之一波长为 '+nm(lambda/4)+'。把膜厚调成零，检查两条曲线是否重合。'
        }
      }
    },
    bragg:{
      group:mat,title:'布拉格衍射',
      question:'晶面间距增大，衍射峰会向高角度还是低角度移动？',
      cfg:[
        ['d','晶面间距 d',0.15,0.35,0.001,0.18,nm],
        ['lambda','入射波长 λ',0.1,0.18,0.001,0.154,nm],
        ['width','峰的半高全宽',0.5,5,0.1,2,v=>fmt(v)+'°']
      ],
      chartTitle:'一阶衍射峰位置',legends:['当前间距','d = 0.2 nm'],
      x:'衍射角 2θ (°)',y:'归一化强度',
      formula:'2d sin θ = λ',
      model:'只看一组晶面的一阶布拉格反射。峰心由几何关系确定，峰形用高斯函数示意。半高全宽可单独调节，未模拟结构因子和仪器展宽。',
      preset:'将晶面间距设为 0.25 nm',
      apply:s=>{s.d=0.25},
      render:({d,lambda,width})=>{
        const angle=spacing=>360/Math.PI*Math.asin(lambda/(2*spacing))
        const peak=angle(d),ref=angle(0.2)
        const line=center=>u=>Math.exp(-4*Math.LN2*square((10+80*u-center)/width))
        return {
          plot:plot({xt:['10','30','50','70','90'],yt:fraction,
            curves:[line(peak),line(ref)],dots:[[(peak-10)/80,1,'teal']],
            label:'一阶衍射峰在 '+fmt(peak)+' 度，参考峰在 '+fmt(ref)+' 度'}),
          readings:stat('掠射角 θ',fmt(peak/2)+'°')+stat('峰位 2θ',fmt(peak)+'°')+stat('相对参考峰',fmt(peak-ref)+'°'),
          note:'横轴显示的是 <b>2θ</b>，公式中使用的是入射光与晶面的夹角 θ。固定波长，增大 d 会让满足相长干涉的角度减小。改变半高全宽，观察峰位有没有变化。'
        }
      }
    },
    afm:{
      group:mat,title:'原子力显微镜探针展宽',
      question:'同一个纳米台阶，为什么换了更钝的探针就显得更宽？',
      cfg:[
        ['r','针尖半径 R',10,50,1,15,nm],
        ['w','真实台面宽度 W',10,80,2,40,nm],
        ['h','台阶高度 h',2,10,0.5,8,nm]
      ],
      chartTitle:'扫描矩形台阶',legends:['测得轮廓','真实轮廓'],
      x:'横向位置 (nm)',y:'高度 (nm)',
      formula:'测得半高全宽 = W + 2√(Rh − h²/4)',
      model:'AFM 针尖为刚性球面，扫描孤立的矩形凸台，h ≤ R。按针尖与凸台恰好接触的几何包络计算。忽略形变、针杆和反馈误差。两个绿点标出测得的半高位置。',
      preset:'换用 50 nm 半径的钝针尖',
      apply:s=>{s.r=50},
      render:({r,w,h})=>{
        const half=w/2+Math.sqrt(r*h-square(h)/4)
        const distance=u=>Math.max(0,Math.abs(160*u-80)-w/2)
        const trace=u=>Math.max(0,h-r+Math.sqrt(Math.max(0,r*r-square(distance(u)))))
        return {
          plot:plot({xt:['−80','−40','0','40','80'],yt:['10','7.5','5','2.5','0'],
            curves:[u=>trace(u)/10,u=>distance(u)===0?h/10:0],
            dots:[-half,half].map(x=>[(x+80)/160,h/20,'teal']),
            label:'针尖使矩形台阶展宽，测得半高全宽 '+nm(2*half)}),
          readings:stat('真实宽度',nm(w))+stat('半高全宽',fmt(2*half,1)+' nm')+stat('相对展宽',pct((2*half-w)/w)),
          note:'针尖中心还没移到边缘，球面已经触及凸台。每侧的半高位置因此向外移动 <b>'+nm(half-w/2)+'</b>。固定针尖半径和高度，缩小凸台宽度，比较相对误差。'
        }
      }
    },
    fourprobe:{
      group:mat,title:'四探针测方阻',
      question:'电压表有固定偏置时，如何用两次读数求出真实方阻？',
      cfg:[
        ['rs','薄膜方阻 Rₛ',1,50,1,20,unit('Ω/□')],
        ['i','电流幅值 I',0.1,1,0.05,0.6,unit('mA')],
        ['offset','电压偏置 V₀',-1.5,1.5,0.05,0.35,mv]
      ],
      chartTitle:'换向前后的电压',legends:['实测电压','理想电压'],
      x:'外探针电流 (mA)',y:'内探针电压 (mV)',
      formula:'Rₛ = (π / ln 2) × (V₊ − V₋) / (2I)',
      model:'四探针共线等间距，外针通电，内针测压。薄膜均匀，厚度远小于针距，边缘足够远。假设偏置不随电流方向变化，两个绿点对应正反向测量。',
      preset:'观察小电流下的偏置误差',
      apply:s=>{s.rs=10;s.i=0.1;s.offset=0.8},
      render:({rs,i,offset})=>{
        const factor=Math.LN2/Math.PI
        const voltage=current=>current*rs*factor
        const vp=voltage(i)+offset, vm=voltage(-i)+offset
        const limit=Math.ceil(voltage(1)+1.5), norm=v=>0.5+v/(2*limit)
        return {
          plot:plot({xt:['−1','−0.5','0','0.5','1'],yt:[limit,limit/2,0,-limit/2,-limit].map(num),
            curves:[u=>norm(voltage(2*u-1)+offset),u=>norm(voltage(2*u-1))],
            dots:[[(1-i)/2,norm(vm),'teal'],[(1+i)/2,norm(vp),'teal']],
            label:'电流与内探针电压的线性关系，实测曲线偏移 '+mv(offset)}),
          readings:stat('正向电压 V₊',mv(vp))+stat('反向电压 V₋',mv(vm))+stat('换向后方阻',fmt((vp-vm)/(2*i*factor))+' Ω/□'),
          note:'只用正向读数会得到 <b>'+fmt(vp/(i*factor))+' Ω/□</b>。反向通电后，电阻产生的压降变号，固定偏置保持不变。两次测量相减消除偏置，取平均则得到偏置 '+mv(offset)+'。'
        }
      }
    }
  }
}
