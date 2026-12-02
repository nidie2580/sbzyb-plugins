/**
 * 主题工坊 —— SBZYB 助手 UI 自定义插件示例
 *
 * 每运行一次，把强调色换到下一个预设色。
 * 配置存在插件自己的存储里，重装应用以外的操作都不会丢。
 *
 * 说明：
 *   - onRun 是插件中心「运行」按钮调用的入口
 *   - 所有 SBZYB.* 调用都返回 Promise
 *   - setTheme 需要 ui.theme 权限，storage 需要 storage 权限
 */

var PRESETS = [
  { color: '#e8a838', name: '原味金' },
  { color: '#4c9aff', name: '晴空蓝' },
  { color: '#2ecc71', name: '薄荷绿' },
  { color: '#e74c3c', name: '朱砂红' },
  { color: '#9b59b6', name: '葡萄紫' },
  { color: '#16a085', name: '松石青' }
];

function onRun() {
  return SBZYB.storage.get('idx').then(function (v) {
    var i = parseInt(v || '0', 10);
    if (isNaN(i) || i < 0 || i >= PRESETS.length) i = 0;

    var next = (i + 1) % PRESETS.length;
    var pick = PRESETS[next];

    return SBZYB.storage.set('idx', String(next))
      .then(function () {
        return SBZYB.ui.setTheme({ accent: pick.color });
      })
      .then(function () {
        return SBZYB.ui.toast('强调色 → ' + pick.name + ' ' + pick.color);
      })
      .then(function () {
        return {
          index: next,
          color: pick.color,
          name: pick.name,
          total: PRESETS.length
        };
      });
  });
}
