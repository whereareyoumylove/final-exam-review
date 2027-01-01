// SVG coordinates are local to each diagram. Path sampling never crosses a pole.
const purple = '#5b3a8c', orange = '#a33d12', green = '#006858', axis = '#837692';
const fmt = n => Math.abs(n) > 0 && Math.abs(n) < .0001 ? n.toExponential(2) : String(+n.toFixed(5));
const range = (n,fn) => Array.from({length:n+1},(_,i) => fn(i/n));
const line = (d,color=purple,width=2.6,dash='') =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"/>`;
const text = (x,y,value) => `<text x="${x}" y="${y}" text-anchor="middle">${value}</text>`;

function plot(left,right,bottom,top) {
  const X = x => +((x-left)*360/(right-left)).toFixed(2);
  const Y = y => +((top-y)*240/(top-bottom)).toFixed(2);
  const parts = [];
  function segment(a,b,c,d,color=axis,width=1.4,dash='') {
    parts.push(line(`M${X(a)},${Y(b)}L${X(c)},${Y(d)}`,color,width,dash));
  }
  function curve(f,color=purple,a=left,b=right,dash='') {
    const path = range(200,t => {
      const x = a+(b-a)*t;
      return [X(x),Y(f(x))];
    });
    parts.push(line('M'+path.join('L'),color,2.7,dash));
  }
  function tangent(x,y,m,color=orange) {
    segment(left,y+m*(left-x),right,y+m*(right-x),color,2,'7 4');
  }
  function dot(x,y,color=orange,hollow=false) {
    parts.push(`<circle cx="${X(x)}" cy="${Y(y)}" r="4.3" fill="${hollow?'white':color}" stroke="${color}" stroke-width="2"/>`);
  }
  function rect(a,b,c,d,color,opacity=.16,border='none') {
    parts.push(`<rect x="${X(a)}" y="${Y(d)}" width="${X(c)-X(a)}" height="${Y(b)-Y(d)}"
      fill="${color}" fill-opacity="${opacity}" stroke="${border}" stroke-width=".9"/>`);
  }
  function label(x,y,name,dx=0,dy=-10) {
    parts.push(text(Math.min(346,Math.max(14,X(x)+dx)),Math.min(232,Math.max(17,Y(y)+dy)),name));
  }
  for (let i=1; i<10; i++) {
    parts.push(line(`M${i*36} 0v240M0 ${i*24}h360`,'#e6dfee',1));
  }
  segment(left,0,right,0);
  segment(0,bottom,0,top);
  label(right,0,'x');
  label(0,top,'y',-13);
  return { segment,curve,tangent,dot,rect,label, result:info => ({svg:parts.join(''), info}) };
}

function limit(mode,[h]) {
  const g = mode===3 ? plot(-2,2,-1.15/h,1.15/h) : plot(-2,2,-2.5,3.5);
  if (mode < 2) {
    // |(1+x+x²/4)-1| ≤ δ+δ²/4 for |x| ≤ δ.
    const delta = 2*(Math.sqrt(1+h)-1);
    g.rect(-2,1-h,2,1+h,green);
    g.rect(-delta,-2.5,delta,3.5,orange,.13);
    for (const sign of [-1,1]) {
      g.segment(-2,1+sign*h,2,1+sign*h,green,1.4,'6 4');
      g.segment(sign*delta,-2.5,sign*delta,3.5,orange,1.4,'6 4');
    }
    g.curve(x => 1+x+x*x/4);
    g.dot(0,1,purple,mode===1);
    if (mode===1) g.dot(0,-1);
    g.label(delta,0,'δ',10,18);
    g.label(-1.62,1+h,'1+ε');
    return g.result(`<b>f(x) = 1 + x + x²/4（x ≠ 0）</b><br>
      <strong>ε = ${h}</strong>　<em>δ = 2(√(1+ε) − 1) ≈ ${fmt(delta)}</em><br>
      0 &lt; |x| &lt; δ 时，|f(x) − 1| &lt; ε。${mode ? '空心点为极限 1，实际 f(0) = −1。' : '极限与 f(0) 都是 1。'}`);
  }
  const jump = mode === 2;
  const f = x => jump ? Math.sign(x)+.35*x : 1/x;
  if (!jump) g.segment(0,-1.15/h,0,1.15/h,orange,2,'5 4');
  for (const s of [-1,1]) {
    g.curve(f,purple,s*.001,s*2);
    if (jump) g.dot(0,s,purple,s<0);
    g.segment(s*h,0,s*h,f(s*h),green,1.6,'5 3');
    g.dot(s*h,f(s*h),green);
  }
  return g.result(`<b>${jump?'左极限 −1，右极限 1':'f(x) = 1/x，渐近线 x = 0'}</b><br>
    f(−h) = ${fmt(f(-h))}　f(h) = ${fmt(f(h))}<br>
    ${jump?'两侧趋于不同的有限值，极限不存在。':'h 趋于 0⁺ 时，两侧分别趋于 −∞ 和 +∞。'}`);
}

function taylor(mode,[n,x]) {
  const f = [Math.sin,Math.exp,Math.log1p,Math.cos][mode];
  const terms = [];
  let factorial = 1;
  for (let k=0; k<=n; k++) {
    if (k) factorial *= k;
    const sign = [[0,1,0,-1][k%4],1,k ? (k%2 ? 1 : -1) : 0,[1,0,-1,0][k%4]][mode];
    if (!sign) continue;
    const den = mode === 2 ? k : factorial;
    const power = k===0 ? '1' : k===1 ? 'x' : 'x'+'⁰¹²³⁴⁵⁶⁷'[k];
    const prefix = sign<0 ? ' − ' : terms.length ? ' + ' : '';
    terms.push({ k, c:sign/den, expr:prefix+power+(den>1 ? '/'+den : '') });
  }
  const p = t => terms.reduce((v,term) => v+term.c*t**term.k,0);
  const log = mode === 2;
  const g = plot(log ? -1.1 : -2.3, log ? 1.15 : 2.3, -2.6, mode===1 ? 8.4 : 2.6);
  g.curve(f,purple,log ? -.99 : -2.3,log ? 1.15 : 2.3);
  g.curve(p,orange,undefined,undefined,'7 4');
  g.segment(x,0,x,f(x),axis,1.5,'4 4');
  g.segment(x,p(x),x,f(x),green,3);
  g.dot(x,f(x),purple);
  g.dot(x,p(x),orange,true);
  g.label(x,0,'x₀',10,18);
  return g.result(`<em>P${'₀₁₂₃₄₅₆₇'[n]}(x) = ${terms.map(t => t.expr).join('')}</em><br>
    <b>f(x₀) = ${fmt(f(x))}</b>　<em>Pₙ(x₀) = ${fmt(p(x))}</em><br>
    绝对误差 |f(x₀) − Pₙ(x₀)| ≈ ${fmt(Math.abs(f(x)-p(x)))}`);
}


export function solveMeanValue(mode,a,b) {
  const [f,d] = [
    [x => x**3-2*x, x => 3*x*x-2],
    [Math.sin,Math.cos],
    [x => Math.log(x+2), x => 1/(x+2)],
    [x => x*x-1, x => 2*x],
  ][mode];
  const m = (f(b)-f(a))/(b-a);
  // On each side of zero all four derivatives are monotone.
  const knots = mode<2 && a<0 && b>0 ? [a,0,b] : [a,b];
  let xi;
  for (let i=1; i<knots.length; i++) {
    let l = knots[i-1], r = knots[i];
    // Ignore endpoint roots, including roundoff at a cubic's stationary secant.
    if (Math.abs(d(l)-m)<1e-12 || Math.abs(d(r)-m)<1e-12 || (d(l)-m)*(d(r)-m) >= 0) continue;
    for (let j=0; j<48; j++) {
      const t = (l+r)/2;
      if ((d(l)-m)*(d(t)-m) <= 0) r = t;
      else l = t;
    }
    xi = (l+r)/2;
    break;
  }
  return { f,d,m,xi };
}

function meanValue(mode,[a,b]) {
  const { f,d,m,xi } = solveMeanValue(mode,a,b);
  const left = Math.min(-.25,a-.23), right = Math.max(.25,b+.23);
  const ys = range(100,t => f(a+(b-a)*t));
  const lo = Math.min(0,...ys), hi = Math.max(0,...ys), pad = Math.max(.18,(hi-lo)*.2);
  const g = plot(left,right,lo-pad,hi+pad);
  g.curve(f);
  g.segment(a,f(a),b,f(b),green,2.5);
  g.tangent(xi,f(xi),d(xi));
  for (const [x,name,color,dy] of [[a,'A',green,-11],[b,'B',green,-11],[xi,'ξ',orange,21]]) {
    g.dot(x,f(x),color);
    g.label(x,f(x),name,0,dy);
  }
  return g.result(`<strong>割线 AB 斜率 = ${fmt(m)}</strong><br>
    ${a} &lt; ξ ≈ ${fmt(xi)} &lt; ${b}<br>
    <em>切线斜率 f′(ξ) ≈ ${fmt(d(xi))}</em>，与割线平行。`);
}

function extremum(mode,[x]) {
  const [rule,f,d,marks,note] = [
    ['f′(x) = (x − 1)(x + 2)', t => t**3/3+t*t/2-2*t, t => (t-1)*(t+2), [-2,1],
      '−2 处由增转减，1 处由减转增。'],
    ['f′(x) = (x − 1)(x + 1.5)²', t => t**4/4+2*t**3/3-3*t*t/8-2.25*t, t => (t-1)*(t+1.5)**2, [-1.5,1],
      '−1.5 是偶重根，左右都递减。1 才是极小值点。'],
    ['f(x) = |x| − 0.5x', t => Math.abs(t)-.5*t, t => t === 0 ? null : Math.sign(t)-.5, [0],
      '原点两侧斜率分别为 −1.5 和 0.5，尖点也是极小值点。'],
    ['f(x) = x³ − 3x', t => t**3-3*t, t => 3*t*t-3, [-1,0,1],
      'f″(x) = 6x 在原点变号，原点是拐点。'],
  ][mode];
  const left = mode===3 ? -2.1 : -2.6, right = mode===1 ? 1.85 : 2.1;
  const ys = range(120,t => f(left+(right-left)*t));
  const g = plot(left,right,Math.min(...ys)-.6,Math.max(...ys)+.65);
  if (mode===2) {
    g.curve(f,purple,left,0);
    g.curve(f,purple,0,right);
  } else g.curve(f);
  for (const t of marks) {
    g.segment(t,0,t,f(t),axis,1.2,'4 3');
    g.dot(t,f(t),purple,true);
    g.label(t,0,t,0,19);
  }
  const m = d(x);
  if (m !== null) g.tangent(x,f(x),m);
  g.dot(x,f(x));
  const state = m === null ? '不可导，极小值点' : m>0 ? '正，局部递增' : m<0 ? '负，局部递减' :
    mode===1 && x===-1.5 ? '零，非极值点' : x<0 ? '零，极大值点' : '零，极小值点';
  return g.result(`<b>${rule}</b><br>f(x₀) = ${fmt(f(x))}　
    <em>f′(x₀)${m===null ? '' : ' = '+fmt(m)}（${state}）</em><br>${note}`);
}

const reciprocal = x => 1/(1+x*x);
function riemann(mode,[n,x],method) {
  const [f,integral] = [
    [t => t*t,t => t**3/3], [Math.sin,t => 1-Math.cos(t)],
    [reciprocal,Math.atan], [t => Math.exp(-t), t => 1-Math.exp(-t)],
  ][mode];
  const height = Math.max(...range(80,t => f(t*x)));
  const g = plot(-.1*x,1.13*x,-.16*height,1.2*height);
  const dx = x/n;
  let sum = 0;
  for (let i=0; i<n; i++) {
    const y = f((i+method/2)*dx);
    sum += y*dx;
    g.rect(i*dx,0,(i+1)*dx,y,green,.16,green);
  }
  g.curve(f,purple,0,x);
  g.segment(x,0,x,f(x),orange,2,'5 4');
  g.dot(x,f(x));
  g.label(x,0,fmt(x),0,18);
  const exact = integral(x);
  return g.result(`Δx = ${fmt(dx)}　<strong>黎曼和 ≈ ${fmt(sum)}</strong><br>
    <b>∫₀ˣ f(t) dt = ${fmt(exact)}</b><br>绝对误差 ≈ ${fmt(Math.abs(exact-sum))}`);
}

function revolution(mode,[x,b]) {
  const f = [Math.sqrt,t => t*t,reciprocal,t => t*(2-5*t/3)][mode];
  const radius = t => Math.max(0,f(t));
  const X = t => 49+259*t/b;
  const Y = t => 142-44*t/b;
  const scale = 79/Math.max(...range(100,t => radius(b*t)));
  const R = t => radius(t)*scale;
  function disk(t,active=false) {
    return `<ellipse cx="${X(t)}" cy="${Y(t)}" rx="${.31*R(t)}" ry="${R(t)}"
      stroke="${active ? orange : purple}" stroke-width="${active ? 2.8 : 1.2}"
      fill="${active ? orange : purple}" fill-opacity="${active ? .35 : .045}"/>`;
  }
  const edge = sign => range(100,t => [X(t*b),Y(t*b)+sign*R(t*b)]);
  const body = 'M'+edge(1).concat(edge(-1).reverse()).join('L')+'Z';
  const top = Y(x)-R(x);
  const svg = `<path d="${body}" fill="${purple}" fill-opacity=".1" stroke="${purple}" stroke-width="2"/>
    ${range(14,t => disk(t*b)).join('')}
    ${line('M9 149L348 91',axis,1.5,'5 4')}${text(347,83,'x')}
    ${disk(x,true)}${line(`M${X(x)} ${Y(x)}V${top}`,orange,3)}
    <circle cx="${X(x)}" cy="${Y(x)}" r="4" fill="${orange}"/>
    ${text(X(x)+12,Y(x)+17,'x₀')}${text(X(x),top-6,'r')}`;
  // Composite Simpson quadrature on [0,b].
  const area = t => Math.PI*radius(t)**2;
  const n = 200;
  let sum = area(0)+area(b);
  for (let i=1; i<n; i++) sum += (i%2 ? 4 : 2)*area(i*b/n);
  return { svg, info:`<em>r = ${fmt(radius(x))}　πr² ≈ ${fmt(area(x))}</em><br>
    dV = πr² dx<br><b>V = π∫₀ᵇ f(x)² dx ≈ ${fmt(sum*b/(3*n))}</b>` };
}


const demos = {
  'epsilon-delta': {
    title:'极限的 ε–δ 邻域与间断点', draw:limit,
    presets:['连续函数','可去间断点','跳跃间断点','无穷间断点'],
    sliders:m => m<2 ? [['邻域 ε',.05,1.5,.05,.65]] : [['偏移 h',.05,1.5,.05,.65]],
  },
  'taylor-approx': {
    title:'麦克劳林展开与逼近误差', draw:taylor,
    presets:['sin x','eˣ','ln(1+x)','cos x'],
    sliders:m => [['阶数 n',1,7,1,3],['对比点 x₀',m===2 ? -.9 : -2,m===2 ? 1 : 2,.05,.85]],
  },
  'mvt-tangent': {
    title:'拉格朗日中值定理与平行切线', draw:meanValue,
    presets:['x³ − 2x','sin x','ln(x+2)','x² − 1'],
    sliders:() => [['左端 a',-1.6,1.8,.1,-.8],['右端 b',-1.4,2.4,.1,1.9]],
    constrain:([a,b],i) => i===0 ? [a,Math.max(b,+(a+.2).toFixed(1))] : [Math.min(a,+(b-.2).toFixed(1)),b],
  },
  'derivative-extremum': {
    title:'导数符号与极值、拐点', draw:extremum,
    presets:['奇重根','偶重根','尖点','拐点'],
    sliders:m => [['探测点 x₀',m===3 ? -2 : -2.5,m===1 ? 1.8 : 2,.05,[-2,-1.5,0,0][m]]],
  },
  'riemann-integral': {
    title:'黎曼和与变限积分', draw:riemann,
    presets:['x²','sin x','1/(1+x²)','e⁻ˣ'], methods:['左端点','中点','右端点'],
    sliders:() => [['分割份数 n',2,40,1,8],['积分上限 x',.2,3,.05,2]],
  },
  'solid-revolution': {
    title:'绕 x 轴的旋转体与圆盘微元', draw:revolution,
    presets:['√x','x²','1/(1+x²)','2x − 5x²/3'],
    sliders:m => [['切片 x₀',0,m===3 ? 1.2 : 3,.05,.65],['右端 b',.2,m===3 ? 1.2 : 3,.05,m===3 ? 1.2 : 1.6]],
    constrain:([x,b]) => [Math.min(x,b),b],
  },
};

export function mountVisual(host,id) {
  const { title,draw,presets,methods,sliders,constrain } = demos[id];
  const buttons = (names,label) => `<div class="presets" role="group" aria-label="${label}">${
    names.map(name => `<button type="button">${name}</button>`).join('')}</div>`;
  host.innerHTML = `<h4>${title}</h4>${buttons(presets,'函数预设')}
    <div class="experiment">
      <svg viewBox="0 0 360 240" role="img" aria-label="${title}" fill="none"></svg>
      <div><div class="sliders"></div>${methods ? buttons(methods,'矩形取样位置') : ''}
        <div class="readout" aria-live="polite" aria-atomic="true"></div>
      </div>
    </div>`;
  const controls = host.querySelector('.sliders');
  const choices = host.querySelectorAll('.presets button');
  let mode = 0, method = 1, values;
  function update(changed) {
    if (constrain) values = constrain(values,changed);
    choices.forEach((button,i) => button.setAttribute('aria-pressed',String(i===mode || i===presets.length+method)));
    controls.querySelectorAll('input').forEach((input,i) => {
      if (id==='solid-revolution' && i===0) input.max = values[1];
      input.value = values[i];
      input.nextElementSibling.value = values[i];
    });
    const { svg,info } = draw(mode,values,method);
    host.querySelector('svg').innerHTML = svg;
    host.querySelector('.readout').innerHTML = info;
  }
  function select(i) {
    mode = i;
    const config = sliders(mode);
    values = config.map(slider => slider[4]);
    controls.innerHTML = config.map(([label,min,max,step]) => `<label>${label}
      <input type="range" aria-label="${label}" min="${min}" max="${max}" step="${step}"><output></output></label>`).join('');
    controls.querySelectorAll('input').forEach((input,j) => {
      input.oninput = () => {
        values[j] = input.valueAsNumber;
        update(j);
      };
    });
    update();
  }
  choices.forEach((button,i) => button.onclick = () => {
    if (i<presets.length) select(i);
    else {
      method = i-presets.length;
      update();
    }
  });
  select(0);
}

