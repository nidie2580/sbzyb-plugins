/**
 * iOS 风格 2.0.0 —— 基于统一配置对象（UiConfig v2）
 *
 * 直接通过 SBZYB.ui.getConfig() / setConfig() 下发完整 v2 配置：
 *   - themeId: 'ios'（自动切换 phosphor-regular 图标集与 ios-spring 弹簧动效）
 *   - mode: 'light' | 'dark' | 'system' 三态
 *   - colors.light & colors.dark 双色表
 *   - components.{button,card,input,listItem,dialog} 控件级覆盖
 *   - window.onConfigChange 接收宿主推送的实时 resolved 配置
 */

var state = { mode: 'light', tint: 'blue', radius: 20, font: 1.0, nav: 'pill' };

var TINTS = {
  blue:   { accent: '#0A84FF', grad: 'linear-gradient(160deg,#0a84ff,#5e5ce6)' },
  pink:   { accent: '#FF375F', grad: 'linear-gradient(160deg,#ff375f,#ff6482)' },
  green:  { accent: '#34C759', grad: 'linear-gradient(160deg,#34c759,#30d158)' },
  purple: { accent: '#5E5CE6', grad: 'linear-gradient(160deg,#5e5ce6,#bf5af2)' }
};

function $(id) { return document.getElementById(id); }

function status(s) {
  var el = $('state');
  if (el) el.textContent = s || '';
}

function paint(resolved) {
  var t = TINTS[state.tint] || TINTS.blue;
  document.documentElement.style.setProperty('--accent', t.accent);
  if (resolved && resolved.colors) {
    var c = resolved.colors;
    document.documentElement.style.setProperty('--bg', c.background || '#0b0c0e');
    document.documentElement.style.setProperty('--card', c.surface || '#17191c');
    document.documentElement.style.setProperty('--ink', c.text || '#f2f3f5');
    document.documentElement.style.setProperty('--line', c.outline || '#2a2d31');
  }
  var pv = document.querySelector('.preview');
  if (pv) pv.style.background = t.grad;

  mark('modeSeg', 'data-mode', state.mode);
  mark('tintSeg', 'data-tint', state.tint);
  mark('navSeg', 'data-nav', state.nav);
  if ($('radiusV')) $('radiusV').textContent = String(state.radius);
  if ($('fontV')) $('fontV').textContent = state.font.toFixed(2);
}

function mark(seg, attr, val) {
  var box = $(seg);
  if (!box) return;
  for (var i = 0; i < box.children.length; i++) {
    var b = box.children[i];
    if (b.getAttribute(attr) === val) b.classList.add('on');
    else b.classList.remove('on');
  }
}

/** 组装统一配置对象（一次下发，不零散传参） */
function buildPatch() {
  var accent = (TINTS[state.tint] || TINTS.blue).accent;
  return {
    themeId: 'ios',
    mode: state.mode,
    colors: {
      light: {
        primary: accent, onPrimary: '#FFFFFF',
        background: '#F2F2F7', surface: '#FFFFFF', surfaceVariant: '#EFEFF4',
        outline: '#D8D8DC', text: '#1C1C1E', textSecondary: '#6E6E73',
        success: '#34C759', warning: '#FF9F0A', danger: '#FF3B30'
      },
      dark: {
        primary: accent, onPrimary: '#FFFFFF',
        background: '#000000', surface: '#1C1C1E', surfaceVariant: '#2C2C2E',
        outline: '#38383A', text: '#F2F2F7', textSecondary: '#AEAEB2',
        success: '#30D158', warning: '#FF9F0A', danger: '#FF453A'
      }
    },
    radius: {
      card: state.radius,
      button: Math.max(10, state.radius - 4),
      input: 12,
      dialog: 22,
      listItem: 14
    },
    fontScale: state.font,
    components: {
      button: { radius: Math.max(10, state.radius - 4), paddingX: 18, paddingY: 12 },
      card:   { radius: state.radius, borderWidth: 1, paddingX: 18, paddingY: 16 }
    },
    icons:  { set: 'phosphor-regular', size: 21, stroke: 1.9 },
    motion: { preset: 'ios-spring', durationMs: 350, damping: 0.82, stiffness: 320, enterScale: 0.96, enterTranslateDp: 8 },
    nav: {
      style: state.nav,
      position: 'auto',
      headerButtons: true,
      headerPill: true,
      items: [
        { id: 'pair', label: '连接', icon: 'wifi' },
        { id: 'install', label: '安装', icon: 'download' },
        { id: 'tool', label: '工具', icon: 'wrench' },
        { id: 'settings', label: '设置', icon: 'settings' }
      ]
    }
  };
}

function applyAll() {
  status('正在下发配置…');
  return SBZYB.ui.setConfig(buildPatch())
    .then(function (cfg) {
      paint(cfg && cfg.resolved);
      status('已应用（themeId=ios · ' + (cfg && cfg.effectiveMode) + '）');
      return SBZYB.ui.toast('iOS 风格已生效');
    })
    .catch(function (e) {
      status('失败：' + (e && e.message ? e.message : e));
    });
}

function syncFromConfig(cfg) {
  if (!cfg || !cfg.resolved) return;
  var r = cfg.resolved;
  var raw = cfg.raw || {};
  if (raw.mode) state.mode = raw.mode;
  if (r.radius && r.radius.card) {
    state.radius = Math.round(r.radius.card);
    if ($('radius')) $('radius').value = state.radius;
  }
  if (r.fontScale) {
    state.font = r.fontScale;
    if ($('font')) $('font').value = state.font;
  }
  if (r.nav && r.nav.style) state.nav = r.nav.style;
  if (r.colors && r.colors.primary) {
    for (var k in TINTS) {
      if (TINTS[k].accent.toUpperCase() === String(r.colors.primary).toUpperCase()) state.tint = k;
    }
  }
  paint(r);
  status('当前主题：' + r.themeId + ' · 模式：' + (raw.mode || 'system') + '（实际 ' + cfg.effectiveMode + '）');
}

window.onConfigChange = function (cfg) {
  syncFromConfig(cfg);
};

function bind() {
  var modeSeg = $('modeSeg');
  if (modeSeg && modeSeg.children.length === 2) {
    var sysBtn = document.createElement('button');
    sysBtn.setAttribute('data-mode', 'system');
    sysBtn.textContent = '跟随系统';
    modeSeg.appendChild(sysBtn);
  }

  $('applyIos').addEventListener('click', function () {
    applyAll();
  });

  $('reset').addEventListener('click', function () {
    SBZYB.ui.resetSection('all').then(function (cfg) {
      syncFromConfig(cfg);
      status('已恢复默认');
      return SBZYB.ui.toast('已恢复默认外观');
    }).catch(function (e) {
      status('失败：' + (e && e.message ? e.message : e));
    });
  });

  $('modeSeg').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button') : e.target;
    if (!b || !b.getAttribute('data-mode')) return;
    state.mode = b.getAttribute('data-mode');
    applyAll();
  });

  $('tintSeg').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button') : e.target;
    if (!b || !b.getAttribute('data-tint')) return;
    state.tint = b.getAttribute('data-tint');
    applyAll();
  });

  $('navSeg').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button') : e.target;
    if (!b || !b.getAttribute('data-nav')) return;
    state.nav = b.getAttribute('data-nav');
    applyAll();
  });

  var r = $('radius');
  r.addEventListener('input', function () {
    state.radius = parseInt(r.value, 10);
    $('radiusV').textContent = String(state.radius);
  });
  r.addEventListener('change', function () { applyAll(); });

  var f = $('font');
  f.addEventListener('input', function () {
    state.font = parseFloat(f.value);
    $('fontV').textContent = state.font.toFixed(2);
  });
  f.addEventListener('change', function () { applyAll(); });
}

window.onReady = function () {
  bind();
  if (window.SBZYB && SBZYB.ui && SBZYB.ui.current) {
    syncFromConfig(SBZYB.ui.current);
  }
  return SBZYB.ui.getConfig().then(syncFromConfig).catch(function () { });
};

window.onBack = function () { return false; };
