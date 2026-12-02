/**
 * 设备信息 —— 终端能力示例
 *
 * 演示三件事：
 *   1. 怎么申请 shell.exec 权限（清单里写，用户还要在插件中心点「授权执行命令」）
 *   2. 每条命令都会弹确认框，用户勾了「以后不再询问」才免打扰
 *   3. 宿主会拒绝危险命令（rm -rf /、卸载助手自己等），这里不用自己判断
 */

function onRun() {
  var cmds = [
    'getprop ro.product.model',
    'getprop ro.build.version.release',
    'getprop ro.build.version.sdk'
  ];

  var result = {};
  var chain = Promise.resolve();

  cmds.forEach(function (cmd) {
    chain = chain.then(function () {
      return SBZYB.term.exec(cmd, { timeout: 10000 }).then(function (r) {
        result[cmd] = (r && r.output ? r.output : '').trim();
      }).catch(function (e) {
        result[cmd] = '失败：' + e.message;
      });
    });
  });

  return chain.then(function () {
    var text = cmds.map(function (c) {
      return c.replace('getprop ', '') + '：' + (result[c] || '');
    }).join('\n');

    return SBZYB.ui.dialog({
      title: '设备信息',
      message: text,
      ok: '好的'
    }).then(function () {
      return result;
    });
  });
}
