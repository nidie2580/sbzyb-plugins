# SBZYB 助手 · 插件仓库

给 [SBZYB 助手](https://download.sbzyb.cn/) 用的插件集合与开发文档。

插件是一段跑在应用内的 JavaScript，可以让助手弹提示、弹对话框、改主题、读写自己的配置；
在用户明确授权后，还能执行终端命令。

> 本仓库只放**示例与文档**。真正的权限检查全部在助手 App 内完成，插件改不了。

---

## 目录

- [安装插件](#安装插件)
- [包结构](#包结构)
- [manifest.json](#manifestjson)
- [API 参考](#api-参考)
- [权限](#权限)
- [安全边界](#安全边界)
- [写第一个插件](#写第一个插件)
- [调试](#调试)

---

## 安装插件

三种方式，效果一样：

1. **应用内安装**：设置 → 插件 → 「打开插件中心」→ 「选择 .sbzp 安装包」
2. **直接放目录**：把插件文件夹拷到
   `Android/data/cn.sbzyb.helper/files/plugins/<插件 id>/`
3. **adb**：
   ```bash
   adb push examples/ui-theme /sdcard/Android/data/cn.sbzyb.helper/files/plugins/cn.sbzyb.plugin.theme
   ```

装好后在「插件中心」里能看到它，点「运行」执行 `onRun()`；有独立界面的插件会多一个「打开界面」。

### 从 Git 仓库安装（推荐）

插件中心 → 从仓库安装，填：

```
nidie2580/sbzyb-plugin-repo
```

助手会去读仓库根目录的 `sbzyb-repo.json`。支持三种写法：

- `owner/repo`（GitHub）
- `https://github.com/owner/repo`
- 任意 `https://…/sbzyb-repo.json`

索引格式：

```json
{
  "schema": 1,
  "name": "我的插件集",
  "plugins": [
    {
      "id": "cn.sbzyb.plugin.demo",
      "name": "示例",
      "version": "1.0.0",
      "description": "一句话说明",
      "author": "you",
      "zip": "dist/demo-1.0.0.sbzp",
      "mirror": "https://raw.githubusercontent.com/you/repo/HEAD/dist/demo-1.0.0.sbzp",
      "sha256": "可选，填了就校验",
      "homepage": "https://github.com/you/repo"
    }
  ]
}
```

`zip` 支持相对路径。开发时会先试 raw.githubusercontent，再回退 jsDelivr（国内网络更稳）。

安装前会列出插件申请的权限，确认后才落盘。

---

## 包结构

`.sbzp` 就是改后缀的 zip，**`manifest.json` 必须在压缩包根目录**：

```
cn.sbzyb.plugin.theme-1.0.0.sbzp
├── manifest.json
├── main.js
└── （其它资源，可选）
```

打包：

```bash
sh tools/pack.sh examples/ui-theme
# → dist/cn.sbzyb.plugin.theme-1.0.0.sbzp
```

装到手机后展开成：

```
files/plugins/cn.sbzyb.plugin.theme/
├── manifest.json
└── main.js
```

---

## manifest.json

```json
{
  "id": "cn.sbzyb.plugin.theme",
  "name": "主题工坊",
  "version": "1.0.0",
  "author": "nidie2580",
  "description": "一键循环切换强调色",
  "minAppVersion": 242,
  "entry": "main.js",
  "permissions": ["ui.theme", "ui.toast", "storage"]
}
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `id` | ✅ | 全局唯一，`[A-Za-z0-9][A-Za-z0-9._-]{1,63}`，建议反向域名 |
| `name` | ✅ | 显示名称，最长 40 字 |
| `version` | ✅ | 插件版本 |
| `entry` | | 入口脚本，默认 `main.js`；只有界面、没有脚本时可省略 |
| `author` | | 作者 |
| `description` | | 一句话说明 |
| `minAppVersion` | | 要求的最低助手 versionCode（当前是 242） |
| `permissions` | | 能力声明，见[权限](#权限) |

完整校验规则见 [`schema/manifest.schema.json`](schema/manifest.schema.json)。

---

## 独立界面

在清单里声明 `ui`，插件就有了自己的页面（类似 KernelSU 的 WebUI）：

```json
"ui": {
  "page": "index.html",
  "title": "主题工坊",
  "nav": { "title": "主题", "icon": "palette" }
}
```

- 插件中心会出现「打开界面」，点进去是全屏 WebView
- `nav` 可选，声明后会在主界面侧边栏（宽屏）或底部页签上方（窄屏）加一个入口
- 页面可以用自己的 CSS / JS / 图片，路径相对插件目录
- 宿主加载顺序：页面 HTML → `SBZYB` API → `entry` 脚本 → 调用 `window.onReady(plugin)`

页面可以导出这几个钩子：

```js
window.onReady = function (plugin) { /* 初始化控件 */ };

window.onBack = function () {
  // 返回 true 表示页面自己处理了返回键，不关闭
  return false;
};

window.__sbzyb_overlay_action = function (value) {
  // 用户在悬浮窗上点了按钮
};
```

页面专属 API：

```js
await SBZYB.ui.setTitle('新标题');
await SBZYB.ui.close();          // 关闭页面
await SBZYB.ui.overlay({         // 需要 window.overlay + 用户授权
  title: '提示', text: '正文',
  buttons: [{ text: '好', value: 'ok' }]
});
await SBZYB.ui.overlayHide();
```

## API 参考

所有 API 挂在全局对象 `SBZYB` 下，**全部返回 Promise**。

### 元信息

```js
SBZYB.plugin.id       // "cn.sbzyb.plugin.theme"
SBZYB.plugin.name     // "主题工坊"
SBZYB.plugin.version  // "1.0.0"
```

### 界面

```js
// 轻提示，无需权限
await SBZYB.ui.toast('装好了');

// 对话框，无需权限
await SBZYB.ui.dialog({
  title: '提示',        // 默认用插件名
  message: '正文',
  ok: '知道了'          // 默认「知道了」
});

// 改强调色，需要 ui.theme
await SBZYB.ui.setTheme({ accent: '#4c9aff' });   // #RRGGBB 或 #AARRGGBB
```

> `setTheme` 会写进应用配置，**重启助手后生效**（不会立刻重绘当前界面）。

### 存储

```js
await SBZYB.storage.set('key', 'value');
var v = await SBZYB.storage.get('key');   // 不存在返回 null
await SBZYB.storage.remove('key');
```

每个插件有独立的存储空间，互相读不到。值统一按字符串保存。

### 终端

```js
var r = await SBZYB.term.exec('getprop ro.product.model', { timeout: 20000 });
r.ok       // boolean，是否执行成功
r.output   // stdout 文本
```

**前提**：清单里声明 `shell.exec`，并且用户在插件中心点了「授权执行命令」。
满足这两条之后，每条命令仍会弹确认框，除非用户勾了「以后不再询问」。

### 其它

```js
var info = await SBZYB.app.info();
// { versionName, versionCode, packageName, pluginId }

var lic = await SBZYB.license.isPremium();
// { premium: false } —— 只读，插件无法自行解锁

await SBZYB.log('调试信息');   // 需要 log 权限，写入 logcat（tag: SBZYB-Plugin）
```

---

## 权限

| 权限 | 授予方式 | 说明 |
|---|---|---|
| `ui.toast` | 无需声明 | 弹轻提示 |
| `ui.dialog` | 无需声明 | 弹对话框 |
| `ui.theme` | 声明即可 | 修改强调色 / 深浅色 / 风格 |
| `storage` | 声明即可 | 插件私有键值存储 |
| `log` | 声明即可 | 写 logcat |
| `net` | 声明 + **用户授权** | 不授权时插件完全断网 |
| `shell.exec` | 声明 + **用户授权** | 执行终端命令，默认每次确认 |
| `window.overlay` | 声明 + **用户授权** | 悬浮窗，尺寸/边距由宿主强制限制 |

`shell.exec` 是唯一需要二次授权的权限。授权按钮在插件中心的插件卡片上。

---

## 安全边界

先说清楚：**危险命令黑名单只是防误操作，不是安全沙箱。**
授权 `shell.exec` 等于把调试通道交给插件，请只安装来源可信的插件。

以下是宿主强制执行、插件绕不过去的部分：

1. **命令默认每次确认**
   确认框里显示完整命令、来源插件 id。用户拒绝就抛错，插件无法重试绕过。

2. **危险命令直接拒绝**
   包含下列片段（不区分大小写）的命令会被宿主拦下，不会到确认框：
   ```
   pm uninstall cn.sbzyb.helper
   pm clear cn.sbzyb.helper
   pm disable cn.sbzyb.helper
   rm -rf /          rm -rf /system     rm -rf /data
   enabled_accessibility_services ''     （清空无障碍列表）
   mkfs              dd if=/dev/zero
   ```

3. **付费能力只给查询**
   `license.isPremium()` 由宿主实现，插件拿到的只是一个布尔值。
   真正的功能开关在宿主代码里，插件无法通过改 JS 解锁。

4. **默认断网**
   `net` 需要用户在插件中心单独授权，未授权时 WebView 禁止加载任何网络资源。

5. **一次运行一个沙箱**
   每次运行创建独立 WebView，结束或超时（60 秒）后立即销毁。
   插件之间不共享全局状态，也没有常驻能力。

6. **安装防路径穿越**
   解压 `.sbzp` / `.zip` 时拒绝含 `..` 或绝对路径的条目。

7. **悬浮窗不是全屏遮罩**
   宿主统一渲染，最大占屏幕 45%，四边至少留 48dp，
   `FLAG_NOT_FOCUSABLE | FLAG_NOT_TOUCH_MODAL` —— 底部上滑、侧边返回、
   顶部下拉、输入法都不会被挡。音量/锁机类命令在黑名单里直接拒绝。

---

## 写第一个插件

`main.js`：

```js
function onRun() {
  return SBZYB.storage.get('count').then(function (v) {
    var n = parseInt(v || '0', 10) + 1;
    return SBZYB.storage.set('count', String(n))
      .then(function () {
        return SBZYB.ui.toast('第 ' + n + ' 次运行');
      })
      .then(function () {
        return { count: n };
      });
  });
}
```

`manifest.json`：

```json
{
  "id": "cn.sbzyb.plugin.demo",
  "name": "计数",
  "version": "1.0.0",
  "entry": "main.js",
  "permissions": ["ui.toast", "storage"]
}
```

打包安装，点「运行」，应该看到提示并且返回 `{ "count": 1 }`。

---

## 调试

- 插件里 `SBZYB.log()` 的内容会进 logcat：
  ```bash
  adb logcat -s SBZYB-Plugin
  ```
- 运行结果会显示在插件中心底部「运行结果」区块。
- 抛出的异常会被宿主捕获，以 `失败：<message>` 的形式返回，不会崩掉应用。
- 插件超时（60 秒）会被强制终止。

---

## 示例

| 插件 | 目录 | 演示 |
|---|---|---|
| 主题工坊 | [`examples/ui-theme`](examples/ui-theme) | 改主题色 + 本地存储 |
| 设备信息 | [`examples/shell-demo`](examples/shell-demo) | 终端命令 + 授权流程 |

---

## License

MIT
