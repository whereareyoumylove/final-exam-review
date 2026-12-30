// All geometry is computed in mathematical coordinates, then projected into the viewBox.
const blue = '#1e4b8f', teal = '#087964', orange = '#b44917', purple = '#7047a0';
const zero = [0, 0];
const fmt = n => String(+n.toFixed(3));
const rad = angle => angle * Math.PI / 180;
const add = ([x,y], [u,v]) => [x+u, y+v];
const scale = ([x,y], k) => [x*k, y*k];
const apply = ([a,b,c,d], [x,y]) => [a*x+b*y, c*x+d*y];
const mul = ([a,b,c,d], [e,f,g,h]) => [a*e+b*g, a*f+b*h, c*e+d*g, c*f+d*h];
const det = ([a,b,c,d]) => a*d-b*c;
const vector = v => `(${v.map(fmt).join(', ')})ᵀ`;
function matrix([a,b,c,d]) {
  return `<span class="matrix">${[a,b,c,d].map(n => `<span>${fmt(n)}</span>`).join('')}</span>`;
}

function graph(unit = 38, origin = [180,120]) {
  const point = ([x,y]) => [origin[0]+unit*x, origin[1]-unit*y];
  const parts = [];
  function line(from, to, color = blue, width = 2, dash = '') {
    parts.push(`<path d="M${point(from)}L${point(to)}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"/>`);
  }
  function shape(points, color, closed = true) {
    const fill = closed ? color : 'none';
    parts.push(`<path d="M${points.map(point).join('L')}${closed ? 'Z' : ''}" fill="${fill}" fill-opacity=".14" stroke="${color}" stroke-width="2.3"/>`);
  }
  function label(v, text, color = blue, dx = 6, dy = -7) {
    const [x,y] = point(v);
    parts.push(`<text x="${Math.max(6,Math.min(328,x+dx))}" y="${Math.max(16,Math.min(233,y+dy))}" fill="${color}">${text}</text>`);
  }
  function dot(v, color = orange) {
    const [x,y] = point(v);
    parts.push(`<circle cx="${x}" cy="${y}" r="4" fill="${color}"/>`);
  }
  function arrow([x,y], color, text, dy, dx = 6) {
    const len = Math.hypot(x,y);
    if (len < 1e-8) return dot(zero, color);
    const angle = Math.atan2(y,x);
    line(zero,[x,y],color,3);
    for (const offset of [-.46,.46]) {
      const a = angle+offset;
      line([x,y],add([x,y],scale([Math.cos(a),Math.sin(a)],-Math.min(10/unit,len*.6))),color,3);
    }
    label([x,y],text,color,dx,dy);
  }
  function grid(transform = [1,0,0,1], color = '#dce4f0') {
    for (let n=-12; n<=12; n++) {
      for (const sign of [1,-1]) {
        const p = x => apply(transform, sign === 1 ? [x,n] : [n,x]);
        line(p(-20),p(20),color,1);
      }
    }
  }
  function axes() {
    line([-12,0],[12,0],'#7b8fae',1.3);
    line([0,-12],[0,12],'#7b8fae',1.3);
    label([168/unit,0],'x');
    label([0,102/unit],'y');
    label([-1,0],'−1',blue,-8,17);
  }
  return { line, shape, label, dot, arrow, grid, axes, html: () => parts.join('') };
}

function area(g, values) {
  const [a,b,c,d] = values, u = [a,c], v = [b,d], D = +det(values).toFixed(8);
  g.grid();
  g.grid(values, '#adc4e7');
  g.axes();
  g.shape([zero,[1,0],[1,1],[0,1]],teal);
  g.shape([zero,u,add(u,v),v], D < 0 ? orange : blue);
  g.arrow(u,blue,'Ae₁',c > d ? -9 : 18);
  g.arrow(v,orange,'Ae₂',c > d ? 18 : -9,-27);
  return `A = ${matrix(values)}　det(A) = ad − bc = ${fmt(D)}<br>面积变为 ${fmt(Math.abs(D))} 倍 · ${D === 0 ? '退化' : D < 0 ? '定向翻转' : '定向保持'}`;
}

function cross(g, [degrees,h]) {
  const t = rad(degrees), area = 4*Math.sin(t);
  // Isometric projection of a=(2,0,0), b=(2cos θ,2sin θ,0) and the z-axis.
  const iso = (x,y,z=0) => [(x-y)*Math.sqrt(3)/2, z-(x+y)/2];
  const a = iso(2,0), b = iso(2*Math.cos(t),2*Math.sin(t));
  const foot = iso(-1,1), top = iso(-1,1,h);
  for (let i=-3; i<=4; i++) {
    g.line(iso(i,-3),iso(i,4),'#dce4f0',1);
    g.line(iso(-3,i),iso(4,i),'#dce4f0',1);
  }
  g.shape([zero,a,add(a,b),b],teal);
  g.arrow(a,blue,'a',16);
  g.arrow(b,teal,'b');
  g.arrow(iso(0,0,area),orange,'n');
  g.line(foot,top,purple,2,'4 4');
  g.dot(foot,purple);
  g.dot(top,purple);
  g.label(foot,'H',purple,6,16);
  g.label(top,'P',purple);
  return `|a| = |b| = 2　a · b = ${fmt(4*Math.cos(t))}<br>n = a × b　面积 |n| = ${fmt(area)}<br>点面距离 d = |n · OP| / |n| = |h| = ${fmt(Math.abs(h))}`;
}

function rank(g, [mode]) {
  if (mode === 3) {
    // x = 0, y = 0 and x + y = 0 share the z-axis.
    for (const [x,y,color] of [[2,.7,blue],[-1.6,1,teal],[2.6,-.22,purple]]) {
      g.shape([[-x,-y-1.65],[x,y-1.65],[x,y+1.65],[-x,-y+1.65]],color);
    }
    g.line([0,-2.7],[0,2.7],orange,3);
    g.label([0,2.3],'z',orange);
    return 'x = 0，y = 0，x + y = 0<br>r(A) = r(A | b) = 2　维数 3 − 2 = 1<br>公共解为整条 z 轴';
  }
  g.grid();
  g.axes();
  g.line([-6,-3],[6,3],blue,3);
  const f = x => mode === 0 ? 1-x/2 : x/2+(mode === 2 ? 1 : 0);
  g.line([-6,f(-6)],[6,f(6)],orange,2.5,'7 5');
  if (!mode) g.dot([1,.5],teal);
  return [
    'x − 2y = 0，x + 2y = 2<br>r(A) = r(A | b) = 2　维数 2 − 2 = 0<br>唯一解 (1, 0.5)',
    'x − 2y = 0，2x − 4y = 0<br>r(A) = r(A | b) = 1　维数 2 − 1 = 1<br>重合直线上的点都是解',
    'x − 2y = 0，x − 2y = −2<br>r(A) = 1 &lt; r(A | b) = 2　无解<br>齐次解空间维数为 1，原方程组的解集为空',
  ][mode];
}

function eigen(g, [mode,angle]) {
  const A = [[2,0,0,-1],[2,1,1,2],[1,1,0,1],[0,-1,1,0]][mode];
  const x = [Math.cos(rad(angle)),Math.sin(rad(angle))], y = apply(A,x);
  const aligned = Math.abs(det([...x,...y])) < 1e-8;
  g.grid();
  g.axes();
  if (aligned) g.line(scale(x,-8),scale(x,8),teal,2,'5 4');
  g.arrow(y,aligned ? teal : orange,'Ax',18);
  g.arrow(x,blue,'x');
  const lambda = x[0]*y[0]+x[1]*y[1];
  return `A = ${matrix(A)}　x = ${vector(x)}<br>Ax = ${vector(y)}<br>${aligned ? `<b class="ok">共线 · 特征值 λ = ${fmt(lambda)}</b>` : mode === 3 ? '旋转 90°，没有实特征方向' : '未共线，试着调整角度'}`;
}

function conic(g, [a,b,degrees]) {
  const angle = rad(degrees), c = Math.cos(angle), s = Math.sin(angle);
  const rotate = (x,y) => [c*x-s*y,s*x+c*y];
  g.grid();
  g.axes();
  g.line(rotate(-9,0),rotate(9,0),teal,1.8,'5 4');
  g.line(rotate(0,-9),rotate(0,9),purple,1.8,'5 4');
  const p = +(a>0) + (b>0), q = +(a<0) + (b<0);
  let conclusion;
  if (p === 2) {
    g.shape(Array.from({length:161}, (_,i) => rotate(Math.cos(i*Math.PI/80)/Math.sqrt(a),
      Math.sin(i*Math.PI/80)/Math.sqrt(b))),blue,false);
    conclusion = '正定 · 椭圆';
  } else if (p === 1) {
    const coord = (x,y) => a > 0 ? rotate(x,y) : rotate(y,x);
    for (const sign of [-1,1]) {
      const branch = Array.from({length:201}, (_,i) => {
        const y = (i-100)/12;
        return coord(sign*Math.sqrt((1-Math.min(a,b)*y*y)/Math.max(a,b)),y);
      });
      g.shape(branch,blue,false);
    }
    conclusion = q ? '不定 · 双曲线' : '半正定 · 两条平行直线';
  } else {
    conclusion = (q === 2 ? '负定' : q ? '半负定' : '零二次型') + ' · 等值线为空';
  }
  const A = [a*c*c+b*s*s,(a-b)*c*s,(a-b)*c*s,a*s*s+b*c*c];
  return `A = ${matrix(A)}　xᵀAx = 1<br>主轴坐标下　${a}u² ${b < 0 ? '−' : '+'} ${Math.abs(b)}v² = 1<br>惯性指数 (${p}, ${q})　${conclusion}`;
}

function basis(g, [mode,x,y,overlay]) {
  const P = [[1,0,0,1],[1,1,0,1],[1,-1,1,1],[2,0,0,1]][mode];
  const [a,b,c,d] = P, inverse = [d,-b,-c,a].map(n => n/det(P));
  const A = [2,1,0,1], B = mul(mul(inverse,A),P);
  if (overlay) g.grid();
  g.grid(P,'#afc2e5');
  g.axes();
  g.arrow([a,c],teal,'β₁',18);
  g.arrow([b,d],purple,'β₂');
  g.arrow([x,y],orange,'v');
  return `P = ${matrix(P)}　X = ${vector([x,y])}<br>Y = P⁻¹X = ${vector(apply(inverse,[x,y]))}<br>A = ${matrix(A)}　B = P⁻¹AP = ${matrix(B)}`;
}

const demos = {
  'det-area': {
    title: '行列式与面积缩放', draw: area, values: [1, .5, 0, 1],
    sliders: ['a','b','c','d'].map((label,i) => [i,label,-2,2,.1]),
    presets: { 旋转: [0,-1,1,0], 剪切: [1,1,0,1], 缩放: [2,0,0,1.5], 镜像: [-1,0,0,1], 奇异压扁: [1,1,1,1] },
    unit: ([a,b,c,d]) => Math.min(54,155/Math.abs(a+b),100/Math.max(1,Math.abs(c),Math.abs(d),Math.abs(c+d))),
  },
  'vector-cross-plane': {
    title: '向量叉积与垂直投影', draw: cross, values: [70,2],
    sliders: [[0,'夹角 θ',5,175,1,'°'],[1,'高度 h',-3,4,.1]],
    presets: { 锐角: [45], 垂直: [90], 钝角: [135] }, unit: 28, origin: [180,124],
  },
  'rank-solution-space': {
    title: '秩与方程组的解', draw: rank, values: [0],
    presets: { 唯一交点: [0], 重合直线: [1], 平行无解: [2], 三平面交线: [3] },
  },
  'eigen-invariance': {
    title: '寻找特征方向', draw: eigen, values: [0,30], unit: 34,
    presets: { 对角阵: [0], 实对称阵: [1], 剪切: [2], '旋转 90°': [3] },
    sliders: [[1,'向量角度 θ',0,359,1,'°']],
  },
  'quadratic-conic': {
    title: '二次型与旋转主轴', draw: conic, values: [1,2,25], unit: 48,
    sliders: [[0,'λ₁',-3,3,.25],[1,'λ₂',-3,3,.25],[2,'旋转 θ',0,180,1,'°']],
    presets: { 椭圆: [1,2], 双曲线: [1,-1], 平行直线: [1,0] },
  },
  'linear-transform-basis': {
    title: '基变换与坐标', draw: basis, values: [1,2,1,1], unit: 32,
    presets: { 自然基: [0], 斜基: [1], 正交基: [2], 拉伸: [3] },
    sliders: [[1,'横坐标 x',-3,3,.25],[2,'纵坐标 y',-3,3,.25]],
    toggle: '叠加自然基网格',
  },
};

export function mountVisual(host, id) {
  const { title, draw, values, presets, sliders = [], toggle, unit, origin } = demos[id];
  const state = [...values];
  host.innerHTML = `<h4>${title}</h4>
    <div class="presets">${Object.keys(presets).map(name => `<button type="button">${name}</button>`).join('')}</div>
    <div class="experiment">
      <svg viewBox="0 0 360 240" role="img" aria-label="${title}" fill="none"></svg>
      <div>${sliders.map(([i,label,min,max,step]) => `<label>${label}
        <input type="range" min="${min}" max="${max}" step="${step}" value="${state[i]}"><output></output></label>`).join('')}
        ${toggle ? `<label><input type="checkbox" checked>${toggle}</label>` : ''}
        <div class="readout" aria-live="polite"></div>
      </div>
    </div>`;
  const buttons = host.querySelectorAll('button');
  const ranges = host.querySelectorAll('[type=range]');
  function update() {
    buttons.forEach(button => {
      const active = presets[button.textContent].every((n,i) => n === state[i]);
      button.setAttribute('aria-pressed', String(active));
    });
    ranges.forEach((input,j) => {
      const [i,,,,,suffix = ''] = sliders[j];
      input.value = state[i];
      input.nextElementSibling.value = state[i]+suffix;
    });
    const g = graph(typeof unit === 'function' ? unit(state) : unit,origin);
    host.querySelector('.readout').innerHTML = draw(g,state);
    host.querySelector('svg').innerHTML = g.html();
  }
  buttons.forEach(button => button.onclick = () => {
    Object.assign(state,presets[button.textContent]);
    update();
  });
  ranges.forEach((input,j) => input.oninput = () => {
    state[sliders[j][0]] = input.valueAsNumber;
    update();
  });
  if (toggle) host.querySelector('[type=checkbox]').onchange = event => {
    state[3] = +event.target.checked;
    update();
  };
  update();
}
