# Changelog

## v1.247

### 新增 / 改动

- 项目品牌正式更名为 **TabMarkBookmarkX**：更新 `manifest.json`、`package.json`、界面标题与 Logo、关于页面、内容脚本及 9 种语言文案；`README.md` 与 `docs/README.md` 写明本项目基于上游项目 [TabMark-Bookmark-New-Tab](https://github.com/Alanrk/TabMark-Bookmark-New-Tab) 二次开发完成，并记录取自「设置 → 关于 → 源代码」的上游地址。
- 新增 `site/` 自包含静态官网：首屏 Hero、功能 Bento、安装指南、上游与链接说明、深浅主题自适应与响应式布局；官网首屏与页脚展示 `v1.247`，并保存官方站点地址 `https://zapcoman.github.io/TabMarkBookmarkX/`。
- 新增 `.github/workflows/pages.yml`：`master` 分支下 `site/**` 变更或手动 `workflow_dispatch` 时，通过 GitHub Actions 部署 `site/` 到 GitHub Pages。
- 新增 `.github/workflows/release-node.yml`：推送 `v*` tag 触发 pnpm frozen-lockfile 安装、类型检查、单元测试、构建、产物校验，并打包 `TabMarkBookmarkX-<tag>.zip` 发布 GitHub Release。
- 设置中心移除「赞赏 / 支持我们」入口：移除设置侧栏 `donate` 标签及对应赞赏面板（微信赞赏二维码、查看赞赏列表链接、感谢文案）。

### 修复

- 版本号 `1.247` 一次同步至 `manifest.json`、`package.json`、`scripts/verify-dist.mjs`、关于页与功能提示版本回退值、官网版本徽章、README 及本 changelog。
- 历史中早期 3 个批量图片迁移提交已拆分为逐文件单文件提交，`v1.246` 基线附注 tag 保持指向 `4a20e96` 不变。

### 性能与工程

- 官网仅使用静态 HTML 与单文件原生 CSS，无运行时脚本、无外部 CDN/字体请求；资源全部采用相对路径，兼容 GitHub Pages 项目子路径部署。
- Release 工作流使用 `pnpm install --frozen-lockfile` 并执行完整本地门禁，Release 正文从本文件顶部段落提取，避免 runner 读取附注 tag 失败。

### 测试与质量

- 本地门禁：`pnpm typecheck` 通过；`pnpm test`（4 个测试文件 / 12 个用例）通过；`pnpm build` 通过；`pnpm verify` 通过（`dist/manifest.json` 版本 `1.247`、images=70、locales=9）。
- 提交规范：本次新增与修改的每个文件均以单独提交记录（一次提交仅含一个文件）。
- 发布核验：推送 `github` remote 后通过 GitHub API 与线上地址核验 Release zip 资产、Release 正文、Actions 运行状态与 Pages 部署结果。

### 破坏性变更 BREAKING

- 扩展与页面显示名称由 TabMark 更名为 TabMarkBookmarkX；内部 `chrome.storage` / `localStorage` key、消息 action 与用户书签数据保持兼容，无需迁移。
- 设置中心不再提供赞赏/支持我们入口。

### 边界 / 未实测

- GitHub Pages 需由仓库管理员在仓库 `Settings → Pages → Build and deployment → Source` 选择 “GitHub Actions” 后才能部署成功；开启前 Pages 工作流可能因 `configure-pages` 失败。
- 真实 Chrome/Edge 加载 `dist/` 的交互、官网浏览器视觉渲染与自定义域名等需人工确认；上游站点与相关外链的可访问性未在本地实测。

## v1.246

### 新增 / 改动

- 同步扩展版本号至 `1.246`：`manifest.json`、`package.json`、`package-lock.json`、`README.md`。
- 建立 `v1.246` 基线快照，作为后续 Vue 3 + TypeScript 重写的对照锚点。

### 修复

- 暗色模式下设置页具体设置项卡片（含「链接打开方式」「搜索设置」「悬浮球设置」等）背景仍为浅色导致文字不可读：在 `src/styles.css` 为通用 `.setting-option` 增加暗色背景、悬停背景与文字颜色覆盖。

### 测试与质量

- 基线版本同步做静态复核（版本落点 grep 检查）；本项目此阶段尚无构建与自动化测试脚本，未运行构建 / 单测。
- 本次仅本地提交并打附注 tag，未执行推送、Release 与 Pages 流程（仓库无远端）。

### 边界 / 未实测

- 暗色设置项样式修复需在 Chrome/Edge 重新加载扩展后人工目测确认。

### Vue 3 + TypeScript 重写

- 全量代码迁移为 Vue 3 SFC + TypeScript + Vite + `@crxjs/vite-plugin`，包管理与依赖库切换为 pnpm / `sortablejs` / `qrcode` / `lodash-es`。
- 新增 `src/shared`（类型、存储、消息、i18n、图标、搜索引擎）、`src/stores`（设置、主题、书签、搜索、快捷链接、壁纸、UI）、`src/composables`（打开方式、拖拽、虚拟滚动、手势、功能提示）、`src/components` 与 `src/tests`。
- 保留全部旧 `chrome.storage.sync/local` 与 `localStorage` key、`chrome.runtime` 消息 action、`_locales` 9 种语言与样式加载顺序；修复 `getDefaultBookmarkId` 未声明变量、`lastViewedFolder` 读写存储区不一致等问题。
- 清理未引用的 `onboarding.js`、`navigation-handler.js`、`default-icon.png`、重复 `src/_locales/zh_CN` 与旧 `package-lock.json`。
- 质量门禁：`pnpm typecheck`、`pnpm test`（4 个测试文件）、`pnpm build`、`pnpm verify`。
- 边界：扩展真实浏览器加载与交互需在 `chrome://extensions` 加载 `dist` 人工确认；自动填充 AI 站点输入框等站点相关行为随站点 DOM 变化可能失效。
