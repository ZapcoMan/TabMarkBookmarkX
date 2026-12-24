# Changelog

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
