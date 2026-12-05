/**
 * 主题工坊 1.2.0 —— 带独立界面的 UI 插件示例
 *
 * 结构：
 *   index.html  界面（宿主加载后注入 boot + 本文件）
 *   main.js     逻辑，导出 onRun / onReady / onBack
 *
 * 关键点：
 *   - onReady 在页面加载完、SBZYB 就绪后由宿主调用一次
 *   - 所有 SBZYB.* 返回 Promise
 *   - setTheme 会触发宿主重建界面并重新加载本页，所以状态要存起来
 */

var COLORS = [
  { c: '#e8a838', n: '原味金' },
  { c: '#4c9aff', n: '晴空蓝' },
  { c: '#2ecc71', n: '薄荷绿' },
  { c: '#e74c3c', n: '朱砂红' },
  { c: '#9b59b6', n: '葡萄紫' },
  { c: '#16a085', n: '松石青' },
  { c: '#ff7aa2', n: '樱花粉' },
  { c: '#5d6d7e', n: '石板灰' }
];

var state = { accent: '#e8a838', dark: true, style: 0 };

function $(id) { return document.getElementById(id); }

/** 用亮度决定强调色上的文字用黑还是白 */
function onAccent(hex) {
  var h = hex.replace('#', '');
  var r = parseInt(h.substr(0, 2), 16) / 255;
  var g = parseInt(h.substr(2, 2), 16) / 255;
  var b = parseInt(h.substr(4, 2), 16) / 255;
  var lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.6 ? '#1a1400' : '#ffffff';
}

function render() {
  document.body.classList.toggle('light', !state.dark);
  document.documentElement.style.setProperty('--accent', state.accent);
  document.documentElement.style.setProperty('--on-accent', onAccent(state.accent));

  var pv = $('preview');
  if (pv) pv.textContent = state.accent.toUpperCase();

  var sw = $('swatches');
  if (sw) {
    for (var i = 0; i < sw.children.length; i++) {
      var el = sw.children[i];
      if (el.getAttribute('data-c') === state.accent) el.classList.add('on');
      else el.classList.remove('on');
    }
  }

  mark('modeSeg', 'data-dark', state.dark ? '1' : '0');
  mark('styleSeg', 'data-style', String(state.style));
}

function mark(segId, attr, val) {
  var seg = $(segId);
  if (!seg) return;
  for (var i = 0; i < seg.children.length; i++) {
    var b = seg.children[i];
    if (b.getAttribute(attr) === val) b.classList.add('on');
    else b.classList.remove('on');
  }
}

function status(msg) {
  var s = $('status');
  if (s) s.textContent = msg || '';
}

function buildSwatches() {
  var box = $('swatches');
  if (!box) return;
  box.innerHTML = '';
  COLORS.forEach(function (item) {
    var d = document.createElement('div');
    d.className = 'sw';
    d.style.background = item.c;
    d.setAttribute('data-c', item.c);
    d.title = item.n;
    d.addEventListener('click', function () {
      state.accent = item.c;
      render();
      status('已选 ' + item.n);
    });
    box.appendChild(d);
  });
}

function bind() {
  var seg = $('modeSeg');
  if (seg) {
    seg.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('button') : e.target;
      if (!t) return;
      state.dark = t.getAttribute('data-dark') === '1';
      render();
    });
  }
  var st = $('styleSeg');
  if (st) {
    st.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('button') : e.target;
      if (!t) return;
      state.style = parseInt(t.getAttribute('data-style'), 10) || 0;
      render();
    });
  }
  var ap = $('applyBtn');
  if (ap) {
    ap.addEventListener('click', function () {
      status('正在应用…');
      SBZYB.ui.setTheme({
        accent: state.accent,
        dark: state.dark,
        style: state.style
      }).then(function () {
        return SBZYB.storage.set('accent', state.accent)
          .then(function () { return SBZYB.storage.set('dark', state.dark ? '1' : '0'); })
          .then(function () { return SBZYB.storage.set('style', String(state.style)); });
      }).then(function () {
        status('已应用');
      }).catch(function (e) {
        status('失败：' + e.message);
      });
    });
  }
  var ob = $('overlayBtn');
  if (ob) {
    ob.addEventListener('click', function () {
      SBZYB.ui.overlay({
        title: '主题工坊',
        text: '这是一个受限制的悬浮窗：最大 45% 屏幕，四边留白。',
        buttons: [
          { text: '知道了', value: 'ok' },
          { text: '换颜色', value: 'color' }
        ]
      }).then(function () {
        status('悬浮窗已显示');
      }).catch(function (e) {
        status('悬浮窗失败：' + e.message);
      });
    });
  }
}

/** 宿主在页面就绪后调用 */
window.onReady = function (plugin) {
  if (plugin && $('ver')) $('ver').textContent = 'v' + plugin.version;
  buildSwatches();
  bind();
  render();
  loadDevice();

  var chain = Promise.resolve();
  // 先把宿主当前主题拉过来，避免界面和助手对不上
  chain = chain.then(function () {
    return SBZYB.ui.getTheme().then(function (t) {
      if (t && t.accent) state.accent = t.accent;
      if (t && typeof t.dark === 'boolean') state.dark = t.dark;
      if (t && typeof t.style === 'number') state.style = t.style;
      render();
    });
  }).catch(function () { });
  chain = chain.then(function () { return SBZYB.storage.get('accent'); })
    .then(function (v) { if (v) state.accent = v; })
    .then(function () { return SBZYB.storage.get('dark'); })
    .then(function (v) { if (v !== null && v !== '') state.dark = v === '1'; })
    .then(function () { return SBZYB.storage.get('style'); })
    .then(function (v) { if (v !== null && v !== '') state.style = parseInt(v, 10) || 0; })
    .then(function () { render(); })
    .catch(function () { });
  return chain;
};

/** 悬浮窗按钮回调（宿主注入调用） */
window.__sbzyb_overlay_action = function (value) {
  if (value === 'color') {
    var i = 0;
    for (var k = 0; k < COLORS.length; k++) if (COLORS[k].c === state.accent) i = k;
    state.accent = COLORS[(i + 1) % COLORS.length].c;
    render();
    status('换成 ' + COLORS[(i + 1) % COLORS.length].n);
  } else {
    status('好的');
  }
};

/** 返回键：交给页面处理时返回 true 就不关闭 */
window.onBack = function () {
  return false;
};

/** 插件中心点「运行脚本」时走这里 */
window.onRun = function () {
  return SBZYB.ui.toast('这个插件有独立界面，请在插件中心点「打开界面」');
};


/** 读取设备信息：演示宿主提供的 device.* 工具 */
function loadDevice() {
  var box = $('dev');
  if (!box) return;
  Promise.all([
    SBZYB.device.info(),
    SBZYB.device.battery()
  ]).then(function (r) {
    var d = r[0] || {}, b = r[1] || {};
    var scr = d.screen || {}, mem = d.memory || {}, sto = d.storage || {};
    function gb(n) { return n ? (n / 1073741824).toFixed(1) + ' GB' : '—'; }
    box.innerHTML = [
      '型号：' + (d.manufacturer || '') + ' ' + (d.model || ''),
      '系统：Android ' + (d.android || '?') + '（SDK ' + (d.sdk || '?') + '）',
      '屏幕：' + (scr.widthPx || '?') + '×' + (scr.heightPx || '?') + ' · ' + (scr.densityDpi || '?') + ' dpi',
      '内存：' + gb(mem.avail) + ' 可用 / ' + gb(mem.total),
      '存储：' + gb(sto.free) + ' 可用 / ' + gb(sto.total),
      '电量：' + (typeof b.level === 'number' ? b.level + '%' : '—') + (b.charging ? ' · 充电中' : '')
    ].join('<br>');
  }).catch(function (e) {
    box.textContent = '读取失败：' + (e && e.message ? e.message : e);
  });
}
