# TabMarkBookmarkX

<div align="center">

![Vue 3](https://img.shields.io/badge/Vue-3.5.13-42b883?logo=vue.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7.2-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7.x-646cff?logo=vite&logoColor=white)
![Manifest](https://img.shields.io/badge/Manifest-V3-4285f4?logo=googlechrome&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-12.30.1-f69220?logo=pnpm&logoColor=white)
![Version](https://img.shields.io/badge/Version-1.250-4F46E5)
![Tests](https://img.shields.io/badge/Tests-38%20passed-success)
![License](https://img.shields.io/badge/License-MIT-yellow)

**把你的书签文件夹变成每天都会打开的新标签页**

[快速开始](#-快速开始) • [主要功能](#主要功能) • [项目结构](#-项目结构) • [测试说明](#-测试说明) • [开源协议](#-开源协议)

</div>

---

## 📋 项目简介

TabMarkBookmarkX 将收藏夹变成新标签页，让你收藏的书签一目了然、整洁高效，快速直达你最需要的网站和资源。搭配智能 AI 搜索，更快找到你想要的答案。支持 Chrome 和 Edge。

> **二次开发说明**：本项目 **TabMarkBookmarkX** 是基于上游项目 **TabMark-Bookmark-New-Tab** 二次开发完成的，感谢上游作者的贡献。
>
> - 本项目仓库：https://github.com/ZapcoMan/TabMarkBookmarkX
> - 上游项目地址：https://github.com/Alanrk/TabMark-Bookmark-New-Tab
> - 本项目在上游版本基础上使用 Vue 3 + TypeScript + Vite 进行了重写，并进行了个性化调整。

> 项目官网（GitHub Pages）: https://zapcoman.github.io/TabMarkBookmarkX/

> 上游项目网站：www.ainewtab.app

![MacBook Air 13_ - 5@1x](https://github.com/user-attachments/assets/bb4f9996-902c-4b69-8a7f-4c2b2e219ffc)

### ✨ 核心特性

- 📑 **书签新标签页**：按文件夹集中展示常用书签，支持拖拽排序与侧边栏树状文件夹视图
- 🔍 **AI 与对比搜索**：聚合豆包、Kimi、秘塔、felo、ChatGPT 与 Google、Bing 等搜索入口，`Ctrl/⌘ + Enter` 一键跨引擎对比搜索结果
- 🗂️ **侧边栏与悬浮球**：`Alt/Command + B` 唤起浏览器侧边栏，悬浮球随时快速搜索与打开书签
- 🎨 **主题与壁纸**：浅色、深色、跟随系统三档主题，内置渐变背景、10 张预设壁纸、必应壁纸与本地壁纸上传
- 👋 **自定义欢迎语**：支持 `{greeting}` / `{name}` 模板变量整句自定义，或单独设置用户名
- 📏 **宽度与建议可调**：布局设置支持书签宽度、卡片高度、容器宽度与搜索框宽度（320–800px），建议列表随搜索框同步伸缩，历史记录与书签建议可独立开关
- 🔒 **本地隐私存储**：设置、书签与壁纸数据仅保存在浏览器本地，不经过任何第三方服务器
- 🌐 **9 种语言界面**：de / en / es / fr / ja / ko / zh_CN / zh_HK / zh_TW
- 🧩 **Manifest V3 扩展**：支持 Chrome 与 Edge，包含书签右键菜单、二维码分享、快捷键与滚轮切换等细节

### 🛠️ 技术栈

| 分类 | 技术 |
|------|------|
| **核心框架** | Vue 3.5, TypeScript 5.7, Pinia 3 |
| **构建与扩展** | Vite 7, @crxjs/vite-plugin 3, Manifest V3 |
| **浏览器 API** | chrome.bookmarks, storage, history, sidePanel, tabGroups, management, favicon, tabs, commands |
| **测试与校验** | Vitest 3, vue-tsc, scripts/verify-dist.mjs |
| **官网与发布** | 静态 HTML/CSS（`site/`）, GitHub Pages, GitHub Actions, GitHub Release zip |
| **包管理** | pnpm 12.30.1（Node.js 22） |

---

## 🚀 快速开始

### ⚡ 方式一：安装 Release 版本（推荐）

1. 打开 [GitHub Releases](https://github.com/ZapcoMan/TabMarkBookmarkX/releases/latest)，下载最新的 `TabMarkBookmarkX-v*.zip`。
2. 解压下载的压缩包。
3. 在 Chrome 打开 `chrome://extensions`（Edge 打开 `edge://extensions`），开启右上角「开发者模式」。
4. 点击「加载已解压的扩展程序」，选择解压后的目录；加载完成后打开新标签页即可使用。

> 当前 Edge 与 GitHub 版本：`1.250`；Chrome 商店版本暂时无法更新（原因见 [docs/readme-legacy.md](docs/readme-legacy.md)）。

### 💻 方式二：从源码构建（开发模式）

#### 前置要求

- Node.js 22+
- pnpm 12.30.1
- Chrome 或 Edge 114+（侧边栏 `sidePanel` API 需要）

#### 安装依赖并构建

```bash
pnpm install          # 安装依赖
pnpm dev              # 开发模式（Vite + CRXJS）
pnpm typecheck        # vue-tsc 类型检查
pnpm test             # vitest 单元测试
pnpm build            # 类型检查并构建到 dist/
pnpm verify           # 校验 dist 产物与版本号 1.250
```

在 Chrome/Edge 打开 `chrome://extensions`，开启开发者模式后加载 `dist/` 目录即可。

---

## 主要功能

**将书签设置为新标签页**：安装拓展后，可以选择常用的书签文件夹。右键点击，选择"将书签设为主页"，即可在新标签页中快速打开选中路径书签文件夹。支持书签拖拽排序，侧边栏树状文件夹视图让你直观管理书签文件夹，快速找到所需内容；

**丰富的书签上下文菜单**：支持复制书签url、生成二维码、一键打开书签文件夹内所有书签；

**侧边栏书签**：在任意网页按下 Alt/Command + B，即可打开浏览器侧边栏，快速访问书签和搜索功能。

**悬浮球功能**：在任意网页右上方点击悬浮球，显示搜索快捷链接和默认设置的书签，助力高速浏览网页；

**AI智能搜索**：在新标签页直接使用 AI 搜索，快速访问豆包、Kimi、秘塔、felo、ChatGPT 等，还支持 Google、Bing 等经典搜索引擎；支持书签、历史记录的搜索；

**对比搜索**：在新标签页搜索框按下Cmd/Ctrl + Enter可以一键在所有搜索引擎中搜索搜索引擎中查找同一内容，对比不同结果，助你找到最佳答案；在任意网页选中文字后通过点击侧边栏或快捷键（Alt + 1-7 打开对应搜索，Cmd/Ctrl + Enter 打开全部搜索）高效启动搜索；

**自定义新标签页**：支持暗黑模式和壁纸随心换：提供 10 张精选预设壁纸，支持本地上传，个性化新标签页；

**自定义欢迎语**：在「设置 → 布局设置 → 界面元素显示」中可开启自定义欢迎语整句模板（支持 `{greeting}` 时段问候与 `{name}` 用户名变量），或关闭自定义时单独设置用户名；未设置时沿用默认「时段问候, 用户名!」，深浅主题与 9 种语言均适配；

**浏览器功能快捷方式**：展示浏览器历史记录、下载、密码管理、拓展管理的快捷链接；

---

## 📁 项目结构

```text
TabMark-Bookmark-New-Tab/
├── 📄 README.md                    # 项目说明（本文件）
├── 📄 changelog.md                 # 版本发布记录
├── 📄 LICENSE                      # MIT 许可证
├── 📄 manifest.json                # Manifest V3 扩展清单
├── 📄 package.json                 # 依赖与脚本配置
├── 📄 pnpm-lock.yaml               # pnpm 锁文件
├── 📂 docs/                        # 开发、迁移、发布与旧版说明
│   ├── Project.md                  # 文档索引与发布说明
│   ├── migration-v1.246.md         # 原生 JS → Vue 3 + TypeScript 对照文档
│   └── readme-legacy.md            # 旧版 README 内容归档
├── 📂 site/                        # 静态官网（GitHub Pages 源）
│   ├── index.html
│   ├── styles.css
│   ├── .nojekyll
│   └── assets/                     # 官网 Logo、图标与 favicon
├── 📂 public/                      # 扩展静态资源
│   ├── images/                     # 图标、壁纸与搜索站点 Logo
│   └── _locales/                   # 9 种语言文案
├── 📂 scripts/
│   └── verify-dist.mjs             # dist 产物完整性校验脚本
├── 📂 src/
│   ├── newtab/                     # 新标签页入口
│   ├── sidepanel/                  # 侧边栏入口
│   ├── background/                 # Service Worker（消息、侧边栏、标签页）
│   ├── content/                    # 内容脚本（悬浮球与侧边栏导航）
│   ├── components/                 # 主界面、书签、布局与设置组件
│   ├── composables/                # 组合式函数
│   ├── stores/                     # Pinia 状态模块
│   ├── shared/                     # 类型、存储、i18n、消息与搜索常量
│   ├── utils/                      # 书签、颜色、图片、二维码与欢迎语工具
│   ├── styles/                     # 应用样式（output/styles/sidepanel）
│   └── tests/                      # Vitest 单元测试
└── 📂 .github/workflows/           # GitHub Actions
    ├── ci.yml                      # push / PR 校验门禁（typecheck→test→build→verify）
    ├── pages.yml                   # 官网部署到 GitHub Pages
    └── release-node.yml            # v* tag 触发的 Release 构建与发布
```

---

## 🧪 测试说明

项目使用 Vitest 提供单元测试，覆盖欢迎语模板解析、搜索引擎、存储兼容、颜色处理、书签工具、URL 安全校验、设置校验与侧边栏导航状态机等模块。

| 测试文件 | 用例数 | 覆盖内容 |
|---------|-------|---------|
| `src/tests/welcome.test.ts` | 5 | 欢迎语模板变量、用户名优先级、默认回退与长度截断 |
| `src/tests/search-engines.test.ts` | 5 | 搜索引擎 URL、分类与自定义模板协议校验 |
| `src/tests/storage.test.ts` | 3 | 同步设置 key 兼容性与默认值 |
| `src/tests/colors.test.ts` | 3 | 颜色提取与对比度工具 |
| `src/tests/bookmarks.test.ts` | 4 | 书签处理工具、节点转换与扁平索引 |
| `src/tests/url-safety.test.ts` | 7 | URL 协议白名单、绕过防护与 sidepanel 参数拼接 |
| `src/tests/settings-validation.test.ts` | 5 | 同步设置类型、范围与数组结构校验 |
| `src/tests/nav-state.test.ts` | 6 | 侧边栏导航历史状态机（追加/截断/限长/步进） |
| **总计** | **38** | **✅ 100% 通过** |

**快速运行：**

```bash
pnpm typecheck        # vue-tsc 类型检查
pnpm test             # 运行全部单元测试（8 个测试文件 / 38 个用例）
pnpm build            # 类型检查并构建到 dist/
pnpm verify           # 校验 dist 产物与版本号 1.250
```

Release 工作流同样执行上述门禁，并校验 `dist/manifest.json` 版本与 i18n / 图片资源完整性。

---

## 📖 文档与资源

| 文档 / 入口 | 说明 |
|------------|------|
| [项目官网](https://zapcoman.github.io/TabMarkBookmarkX/) | 产品特性、安装指南与上游致谢 |
| [GitHub Releases](https://github.com/ZapcoMan/TabMarkBookmarkX/releases) | 版本下载与 Release 说明 |
| [changelog.md](changelog.md) | 完整版本发布记录 |
| [docs/Project.md](docs/Project.md) | 文档总览、GitHub Pages 设置与版本发布说明 |
| [docs/migration-v1.246.md](docs/migration-v1.246.md) | 原生 JS 扩展向 Vue 3 + TypeScript 重写的功能与协议对照 |
| [docs/readme-legacy.md](docs/readme-legacy.md) | 旧版 README 内容归档（商店版本说明、使用教程、开发构建与旧版协议说明） |
| [LICENSE](LICENSE) | MIT 开源许可证 |

---

## ❓ 常见问题

### 1. 如何打开侧边栏？

在任意网页按 `Alt + B`（macOS 为 `Command + B`），或点击浏览器工具栏的扩展图标；也可以按住 `Alt` 点击网页右侧悬浮球。侧边栏 API 需要 Chrome/Edge 114+，若快捷键无效可在 `chrome://extensions/shortcuts` 检查是否被占用。

### 2. 为什么 Chrome 商店版本不是最新？

由于 Chrome 商店新条款不允许扩展同时修改新标签页和搜索功能，Chrome 商店版本暂时无法更新（当前仍为 `1.243`）；请下载 GitHub Releases 中的最新版本或使用 Edge 版本（`1.250`）。详细说明见 [docs/readme-legacy.md](docs/readme-legacy.md)。

### 3. 设置与书签数据会上传到服务器吗？

不会。设置、壁纸与用户数据仅保存在浏览器 `chrome.storage` / `localStorage` 中，不经过项目自建服务器；使用 AI 搜索时会正常跳转到对应搜索引擎站点。

### 4. 如何自定义欢迎语？

打开「设置 → 布局设置 → 界面元素显示 → 显示欢迎语」，开启「自定义欢迎语」后可填写整句模板，支持 `{greeting}`（按时间显示早上好/下午好/晚上好）与 `{name}`（用户名）变量，例如 `{greeting}, {name}!`；关闭自定义时可单独设置用户名，留空则沿用默认欢迎语。

---

## 🤝 贡献指南

1. Fork 本仓库
2. 创建特性分支：`git checkout -b feature/AmazingFeature`
3. 提交更改：`git commit -m "feat: 描述你的改动"`
4. 推送分支：`git push origin feature/AmazingFeature`
5. 提交 Pull Request

---

## 📄 开源协议

本项目采用 [MIT License](./LICENSE) 开源。

> 说明：上游项目仓库（https://github.com/Alanrk/TabMark-Bookmark-New-Tab ）未包含许可证文件。本项目中的原创代码与文档以 MIT 协议发布；源自上游的代码、素材及名称相关权利仍归上游作者所有，使用时请同时尊重上游项目的相关声明。

---

## 📞 联系方式

- 项目仓库：https://github.com/ZapcoMan/TabMarkBookmarkX
- 问题反馈：[GitHub Issues](https://github.com/ZapcoMan/TabMarkBookmarkX/issues)
- 项目官网：https://zapcoman.github.io/TabMarkBookmarkX/
- 上游项目：https://github.com/Alanrk/TabMark-Bookmark-New-Tab

---

*最后更新时间：2026-12-27*
*最新版本：v1.250 — 安全加固（URL 协议白名单、background 消息校验、iframe sandbox）、侧边栏加宽与书签树性能优化、设置与壁纸修复、测试扩容与 CI 门禁，详见 [changelog.md](changelog.md)*
