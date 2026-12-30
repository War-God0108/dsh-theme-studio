# dsh-theme-studio — DeepSeek Harness 主题与背景工作台

为 DeepSeek Harness（官方 Windows 桌面端 `DeepSeek Harness.exe` 与浏览器版 `dsh web`）从零重写的全新主题与背景插件。

## 与旧版（dsh-web-bg / dsh-web-bg-2）的区别

| 维度 | 旧版 v1 / v2 | 新版 dsh-theme-studio |
|---|---|---|
| 架构 | DOM 启发式扫描 + `MutationObserver` + 诊断通道直写 YAML | 零启发式、零探针、原生 `ctx.theme` overrideTokens + 单层透明玻璃 CSS |
| 主题系统 | 无（只能换壁纸/纯色） | 9 套精选预设（4 深 + 4 浅 + 官方默认）+ 明暗模式切换 + 自定义强调色 |
| 本地图片存储 | 塞进 `cordis.patch.yml` 的 MB 级 base64 | 独立二进制文件存于 `~/.dsh/theme-studio/assets/`，配置文件始终轻巧 |
| 设置持久化 | 依赖 `configForms` 或手工正则改 YAML | 独立 `~/.dsh/theme-studio/config.json` 原子写入 + `localStorage` 首帧防闪烁 |
| 设置入口 | 挤在「通用」页里的一行控件 | 独立的「设置 → 主题与背景」工作台页面，带实时迷你预览 |
| 模糊边缘与布局陷阱 | 模糊四周发虚、`filter` 破坏 `position: fixed`、多层 alpha 叠黑 | 模糊层自动外扩防白边、绝不在布局祖先加 `filter`/`backdrop-filter`、仅在侧边栏/内容列各涂一层底色 |

## 功能亮点

- **精选主题预设**：深邃极光、星夜紫雾、松烟竹影、炭黑琥珀、晴空晨雾、暖纸书卷、樱花初雪、青瓷薄雾，以及「官方默认」一键回退。
- **灵活背景来源**：主题自带多层渐变壁纸、本地图片上传/拖拽图库（PNG/JPG/WebP/GIF/AVIF ≤12MB）、网络图片 URL、自定义双色渐变（含 6 套快捷配色）、纯色、纯配色模式。
- **实时预览与调校**：内容区透明度、侧边栏透明度、壁纸透明度、背景模糊、遮罩压暗、边框质感、明暗模式、强调色覆写，拖动即看效果并自动防抖保存。
- **双端兼容**：通过官方稳定的 `connection.fetch.register` HTTP 路由（`/api/theme-studio/*`）通信，同时兼容 Windows 桌面端与 `dsh web`。

## 安装

```bash
# 默认安装到 desktop profile（官方桌面端）
node install.mjs

# 安装到 web profile（浏览器版 dsh web）
node install.mjs --profile web

# 预览操作
node install.mjs --dry-run
```

安装完成后**完全退出并重启 DSH**，打开左下角「设置 → 主题与背景」即可使用。

> 如之前安装过 `dsh-web-bg` 或 `dsh-web-bg-2`，建议先卸载旧版（`node ../dsh-web-bg-2/install.mjs --uninstall`），避免旧的背景层叠加。

## 卸载

```bash
node install.mjs --uninstall
```

重启 DSH 即恢复原样。如需一并清理已上传壁纸与配置，手动删除 `~/.dsh/theme-studio/` 目录即可。

## 运行测试

```bash
node --test test/theme-studio.test.mjs
```

## 目录结构

```
dsh-theme-studio/
├── package.json              # 插件清单与 dsh.bundle.patch 声明
├── cordis.patch.yml          # 自动挂载补丁
├── lib/
│   ├── index.js              # Host 半端：配置原子读写 + 独立壁纸库 HTTP API
│   └── client.js             # Client 半端：9 套主题 + 背景渲染 + 独立设置页
├── install.mjs               # 幂等安装/卸载脚本（自动备份）
├── test/theme-studio.test.mjs# 自动化测试套件
└── README.md
```
