# ToolHub

本地优先的生产力工具合集。

## 工具列表

| 路径 | 工具 |
|---|---|
| `/id-number` | 身份证号生成（农历按需加载） |
| `/id-verify` | 身份证批量校验 / 解析 |
| `/bank-number` | 银行卡号生成 |
| `/bank-verify` | 银行卡批量 Luhn 校验 |
| `/mobile` | 手机号生成 / 校验 |
| `/uscc` | 统一社会信用代码生成 / 校验 |
| `/json` | JSON 美化 / 压缩 |
| `/xml` | XML 美化 / 压缩 / 树视图 |
| `/yaml` | YAML ↔ JSON |
| `/base64` | Base64 互转 |
| `/url` | URL 编解码 / Query / 结构解析 |
| `/hash` | Hash 摘要（MD5 / SHA） |
| `/jwt` | JWT 解析（不验签） |
| `/id-gen` | UUID / NanoID / 雪花 ID |
| `/regex` | 正则测试（高亮 / 替换） |
| `/timestamp` | 时间戳 / 时区互转 |
| `/diff` | 文本对比（并排对齐 + 字符级高亮） |
| `/qrcode` | 二维码美化（码点/码眼/Logo）+ 批量 + 解码 |
| `/password` | 随机密码生成（字符集/长度/批量） |
| `/iban` | IBAN 生成 / 校验 |
| `/interest-calc` | 单利复利计算器 |
| `/naming` | 八字起名 / 测名 |

## 快捷操作

- `⌘/Ctrl + K`：全局搜索工具
- 首页 `/`：聚焦搜索框
- 首页数字键 `1–9`：直达对应工具
- 生成/校验结果支持复制与导出 CSV

## 开发

```bash
npm install
npm run dev
```

网页开发服务器仍是 Vite 默认端口。桌面开发由 Tauri 把 Vite 固定到 `1420`。

## 桌面客户端

安装包在 [GitHub Releases](https://github.com/ipeijin/toolhub/releases)。

同一套 React 界面，用 Tauri 2 包成 Windows、macOS、Linux 桌面应用。打包配置在 `src-tauri/`，三种系统的安装包目标都已打开（`bundle.targets: all`）。在哪一个系统上执行构建，就产出该系统的安装包；不能在 macOS 上直接编出 Windows / Linux 包。

```bash
# 需要 Rust（https://rustup.rs）以及各平台的原生构建工具。
# 脚本会自动把 ~/.cargo/bin 加进 PATH，终端没 source rustup 也能构建。
npm run desktop        # 开发
npm run desktop:build  # 当前系统的安装包，输出在 src-tauri/target/release/bundle
```

| 系统 | 额外依赖 | 产物 |
|---|---|---|
| macOS | Xcode Command Line Tools | `.app` / `.dmg` |
| Windows | Visual Studio Build Tools（C++）、WebView2（安装包可自动引导安装） | `.exe`（NSIS）/ `.msi` |
| Linux | `libwebkit2gtk-4.1-dev`、`libgtk-3-dev`、`libayatana-appindicator3-dev`、`librsvg2-dev`、`patchelf`、`build-essential` | `.deb` / `.rpm` / `.AppImage` |

桌面端和网页的差异：路由使用 hash，刷新子页面不会丢；导出文件走系统保存对话框；外链用系统浏览器打开；复制走系统剪贴板。文件拖拽仍交给页面自己处理。桌面端不加载统计脚本。

## 可选配置

`.env` 已被忽略，不会进入仓库。需要网页统计时，复制 `.env.example` 为 `.env`，填入自己的 `VITE_GA_MEASUREMENT_ID`（`G-` 开头）。留空则不加载统计、不请求第三方统计服务。

`deploy/nginx.conf` 是静态站点示例，域名、证书和目录都是占位符，部署前改成自己的。

## 许可证

[MIT](LICENSE)。

## 说明

生成结果仅供软件测试与开发联调，禁止用于违法用途。
