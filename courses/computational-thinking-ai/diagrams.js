// All drawings use the same coordinate system. In quiz mode, hide worked results.
const green = '#0f6a56', blue = '#30649d', ink = '#294941', pale = '#dff3ea';
const text = (x, y, s, color = ink, size = 16) =>
  `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="middle" dominant-baseline="central">${s}</text>`;
const rect = (x, y, w, h, fill = pale, stroke = 'none', r = 7) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const line = (x, y, a, b, color = '#83a29a', width = 2) =>
  `<path d="M${x} ${y}L${a} ${b}" stroke="${color}" stroke-width="${width}"/>`;
function arrow(x, y, a, b, color = green) {
  const angle = Math.atan2(b-y, a-x) * 180 / Math.PI;
  return line(x,y,a,b,color) + `<path transform="translate(${a} ${b}) rotate(${angle})" fill="${color}" d="M0 0l-10 -5v10Z"/>`;
}
const box = (x, y, w, label, fill = pale) => rect(x-w/2,y-18,w,36,fill) + text(x,y,label);
const join = (arr, fn) => arr.map(fn).join('');

function tree(quiz) {
  const nodes = [[250,28],[135,91],[365,91],[74,154],[196,154],[304,154],[426,154]];
  return join(nodes.slice(1), ([x,y], i) => line(...nodes[Math.floor(i/2)],x,y)) +
    join(nodes, ([x,y], i) => dot(x,y,21,i < 3 ? green : pale) + text(x,y,'SABCDEG'[i],i < 3 ? 'white' : green,19)) +
    (quiz ? '' : text(250,207,'DFS   S → A → C → D → B → E → G',green) +
      text(250,235,'BFS   S → A → B → C → D → E → G',blue));
}

function astar() {
  return arrow(113,90,196,45) + arrow(304,45,387,90) +
    arrow(113,110,196,155) + arrow(304,155,387,110) +
    text(146,48,1) + text(354,48,8) + text(146,152,4) + text(354,152,2) +
    box(65,100,96,'S   h=4') + box(250,35,106,'A   h=3') +
    box(250,165,106,'B   h=2') + box(435,100,96,'G   h=0');
}

function chain(quiz) {
  const [a,b,c,d] = quiz ? ['P(a)','R(a)','Q(a)','?'] : ['Student(a)','Person(a)','Studies(a)','Learner(a)'];
  return box(79,52,124,a) + arrow(142,52,205,52) + text(173,29,'R1') +
    box(268,52,124,b) + box(268,142,124,c) + text(268,97,'∧',green,24) +
    line(330,52,355,97,green) + line(330,142,355,97,green) + arrow(355,97,382,97) +
    text(367,70,'R2') + box(437,97,108,d,'#fbeacb') + text(250,191,'x = a',green);
}

function numberLine(quiz, means) {
  const values = means ? (quiz ? [2,4,10,12] : [1,2,3,8,9,10]) : [1,3,6,8,9];
  const max = values.at(-1), x = n => 28 + n * 440 / max;
  const sample = quiz ? 4 : 5;
  let svg = arrow(22,93,489,93,ink);
  for (let i = 0; i <= max; i++) svg += line(x(i),89,x(i),99) + text(x(i),119,i);
  if (!means) {
    svg += text(x(sample),36,'x = ' + sample,ink,18) + arrow(x(sample),52,x(sample),80,ink);
  }
  svg += join(values, (n,i) => {
    const left = means ? i < values.length/2 : n <= 3;
    const color = means && quiz ? ink : left ? green : blue;
    return dot(x(n),93,9,color) + (means ? '' : text(x(n),64,left ? 'A' : 'B',color,18));
  });
  if (means) {
    for (const [i,n] of [values[0], values[values.length/2]].entries()) {
      svg += text(x(n),26,'μ' + (i+1) + '=' + n) + arrow(x(n),42,x(n),78);
      if (!quiz) svg += arrow(x(n),151,x(n+1),151,blue) + text(x(n+1),178,'μ' + (i+1) + ' → ' + (n+1),blue);
    }
  } else if (!quiz) {
    svg += text(250,158,'K = 3      6 (B)   ·   3 (A)   ·   8 (B)',green,18);
  }
  return svg;
}

function computer(quiz) {
  const names = quiz ? ['①','②','③','④','⑤'] : ['输入设备','控制器','运算器','输出设备','存储器'];
  return rect(135,14,230,122,'#e9f1fa',blue,12) + text(250,36,'CPU',blue) +
    box(64,88,104,names[0]) + arrow(116,88,148,88) + box(198,88,98,names[1],'white') +
    box(302,88,98,names[2],'white') + arrow(352,88,384,88) + box(436,88,104,names[3]) +
    arrow(215,164,215,111) + arrow(285,111,285,164) + box(250,184,216,names[4]) +
    (quiz ? '' : text(250,224,'指令 + 数据',green));
}

function intervals(quiz) {
  const x = t => 65 + t * 80;
  return join([0,1,2,3,4,5], t => line(x(t),30,x(t),199,'#c6d8d2',1) + text(x(t),17,t)) +
    join([[0,2],[1,4],[2,3],[3,5]], ([a,b],i) => {
      const y = 52 + i * 41;
      return text(31,y,'ABCD'[i]) + rect(x(a),y-13,x(b)-x(a),26,quiz ? blue : i === 1 ? '#a96850' : green) +
        text((x(a)+x(b))/2,y,a + ' – ' + b,'white');
    });
}

function convolution(quiz) {
  function matrix(x, y, data, highlight) {
    return join(data, (row,i) => join(row, (n,j) => {
      const a = x + j*43, b = y + i*43;
      const active = i < highlight && j < highlight;
      return rect(a,b,40,40,active ? green : '#e3eee9','none',4) + text(a+20,b+20,n,active ? 'white' : ink,20);
    }));
  }
  return text(93,23,'X · 3×3') + matrix(30,51,[[1,2,0],[0,1,3],[2,1,1]],2) +
    text(187,114,'∗',ink,27) + text(258,23,'K · 2×2') + matrix(217,72,[[1,0],[0,1]],2) +
    arrow(324,114,363,114) + text(424,23,'Y · 2×2') +
    matrix(383,72,quiz ? [['?','?'],['?','?']] : [[2,5],[1,2]],1);
}

function lenet() {
  const stages = [['输入','32×32×1'],['C1','28×28×6'],['S2','14×14×6'],['C3','10×10×16'],
    ['S4','5×5×16'],['展平','400'],['FC1','120'],['FC2','84'],['输出','10']];
  const cells = stages.map((_,i) => [82 + (i < 3 || i > 5 ? i%3 : 2-i%3)*168, 43 + Math.floor(i/3)*92]);
  return join(stages, ([name,shape],i) => {
    const [x,y] = cells[i];
    const [a,b] = cells[i+1] || cells[i];
    const dx = Math.sign(a-x), dy = Math.sign(b-y);
    return rect(x-64,y-32,128,64,i < 5 ? pale : '#e5eef9') + text(x,y-12,name,green) +
      text(x,y+12,shape) + (i === 8 ? '' : arrow(x+dx*65,y+dy*33,a-dx*66,b-dy*34));
  });
}

function loss() {
  function curve(values, color) {
    return join(values, (v,i) => {
      const x = 65+i*67, y = 199-v*165;
      return (i ? line(x-67,199-values[i-1]*165,x,y,color,3) : '') + dot(x,y,5,color);
    });
  }
  return arrow(40,200,476,200,ink) + arrow(40,200,40,18,ink) +
    text(77,17,'损失') + text(459,223,'轮次') +
    join([1,2,3,4,5,6], n => text(65+(n-1)*67,222,n)) +
    curve([.95,.65,.5,.45,.55,.7],'#b95031') + curve([.86,.58,.38,.27,.19,.13],green) +
    text(445,82,'验证','#b95031') + text(445,174,'训练',green);
}

function logicGates() {
  const gate = (x, y, symbol) => rect(x,y,86,78,pale,green,3) + text(x+43,y+39,symbol,green,29);
  return join(['A','B','C'], (name,i) => {
    const y = [38,78,179][i];
    return text(30,y,name,ink,23) + line(52,y,110,y,green,3);
  }) +
    gate(110,19,'≥1') + gate(110,140,'1') +
    '<path d="M196 58 H259 V99 H317 M212 179 H259 V139 H317" fill="none" stroke="' + green + '" stroke-width="3"/>' +
    dot(204,179,9,green) + dot(204,179,6,'white') +
    gate(317,80,'&amp;') + arrow(403,119,456,119) + text(474,119,'F',ink,23);
}

function forwardNetwork() {
  const layers = [56,250,444], rows = [83,196];
  const headings = ['输入层','隐含层','输出层'];
  const edges = join(layers.slice(0,2), (x,col) => join(rows, y => join(rows, target => {
    // Keep the eight arrowheads outside the node outlines, including diagonals.
    const angle = Math.atan2(target-y, layers[col+1]-x);
    const dx = 30*Math.cos(angle), dy = 30*Math.sin(angle);
    return arrow(x,y,layers[col+1]-dx,target-dy,col ? blue : green);
  })));
  const nodes = join(layers, (x,col) => text(x,22,headings[col],ink,20) + join(rows, (y,i) => {
    const shape = col === 0 ? rect(x-26,y-26,52,52,pale,green,4) : dot(x,y,27,col === 1 ? green : blue);
    return shape + text(x,y,2*col+i+1,col ? 'white' : green,24);
  }));
  const weights = [
    ['w13 = -2', 'w23 = 3', 'w14 = 4', 'w24 = -1'],
    ['w35 = 1', 'w45 = -1', 'w36 = -1', 'w46 = 1'],
  ];
  const legend = join(weights, (pairs,col) => {
    const x = 7+col*248;
    return rect(x,244,238,86,col ? '#e5eef9' : pale) +
      join(pairs, (s,i) => text(x+59+120*(i%2),269+35*Math.floor(i/2),s,col ? blue : green,21));
  });
  return edges + nodes + legend;
}

const figures = {
  logic_gate_circuit: ['逻辑门电路', logicGates, 238],
  mlp_forward_graph: ['全连接前馈网络与连接权重', forwardNetwork, 340],
  dfs_bfs_tree: ['搜索树', tree, 190, 260],
  astar_graph: ['A* 有向图与边权', astar, 200],
  forward_chaining: ['前向链接与变量替换', chain, 216],
  knn_1d: ['一维近邻分类', quiz => numberLine(quiz,false), 143, 187],
  kmeans_1d: ['一维样本与初始中心', quiz => numberLine(quiz,true), 143, 204],
  von_neumann: ['冯诺依曼结构', computer, 216, 248],
  greedy_intervals: ['活动时间区间', intervals, 214],
  conv_2x2: ['卷积窗口与输出', convolution, 199],
  lenet_arch: ['简化 LeNet 各层形状', lenet, 273],
  overfitting_curve: ['训练与验证损失趋势示意', loss, 244],
};

export function diagram(id, quiz = false) {
  if (!id) return '';
  const [label, draw, height, expanded] = figures[id];
  return `<figure><svg role="img" aria-label="${label}" viewBox="0 0 500 ${quiz ? height : expanded || height}">
    ${draw(quiz)}</svg><figcaption>${label}</figcaption></figure>`;
}
