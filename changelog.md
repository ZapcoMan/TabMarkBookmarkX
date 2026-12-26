# Changelog

## v1.249

### 新增 / 改动

- 设置「布局设置」新增「搜索框宽度设置」滑块：范围 320–800px、步进 10px、默认 580px，与「书签宽度设置」同款卡片样式；新增同步设置项 `searchBoxWidth`（默认值 580），旧用户缺省时自动回落默认值。
- 搜索框容器与输入区宽度实时响应 `searchBoxWidth`，窄屏下通过 `max-width: 100%` 自适应；搜索建议面板（历史记录与书签）宽度显式跟随搜索框，并同步适配窄屏上限。
- 新增搜索建议显示控制：建议面板仅在至少启用「历史记录建议」或「书签建议」之一且存在加载/结果时显示；两项均关闭时清空建议并隐藏面板背景，不再在搜索框下方出现空白背景条；重新开启或聚焦/输入时按当前开关重新加载。
- 补充 9 种语言（de / en / es / fr / ja / ko / zh_CN / zh_HK / zh_TW）搜索框宽度设置标题与说明文案；`storage` 单测补充 `searchBoxWidth` 默认值断言。
- 移除搜索建议下方「本次使用」搜索引擎 tabs 行及相关 `onTabClick` / `highlightedTab` 逻辑与样式，搜索建议区域布局更简洁。
- 重写 README 项目说明并归档旧版 README 至 `docs/readme-legacy.md`，原 `docs/README.md` 更名为 `docs/Project.md`；官网功能卡片补充搜索框宽度与建议开关说明，官网示意侧边栏品牌名同步为 `TabMark`。

### 修复

- 修复搜索建议列表样式错乱：标题与 URL 溢出时正确单行省略、类型标签靠右不换行、移除多余底部留白，并合并去重重复选择器。
- 修复暗色与跟随系统暗色（`auto`）主题下搜索建议列表配色：列表背景、标题、URL、分隔符、类型标签及悬停/键盘选中态颜色统一适配。
- 修复侧边栏收起后切换按钮（`>` / `<`）悬浮在主内容背景中的问题：改用兄弟选择器将按钮贴靠视口左边缘并改为右侧半圆把手，展开态保持原位置。
- 修复搜索建议开关关闭后仍残留建议背景的问题；建议加载增加序号防并发覆盖，避免快速输入时旧结果覆盖新结果。

### 性能与工程

- 版本号 `1.249` 一次同步至 `manifest.json`、`package.json`、`scripts/verify-dist.mjs`、功能提示与关于页版本回退值、官网两处版本徽章、README、旧版说明归档与 changelog；`pnpm-lock.yaml` 无根包版本行无需改动。
- 发布继续沿用 `release-node.yml`（`v*` tag 触发 pnpm frozen-lockfile 安装、typecheck、test、build、verify、打包 `TabMarkBookmarkX-v1.249.zip` 并发布 Release）；`pages.yml` 在 `site/**` 变更推送 `master` 时部署官网。
- 本次新增与修改的每个文件仍以单独提交记录（一次提交仅含一个文件），历史 `v1.248`、`v1.247`、`v1.246` tag 保持不动。

### 测试与质量

- 本地门禁：`pnpm typecheck` 通过；`pnpm test`（5 个测试文件 / 17 个用例）通过；`pnpm build` 通过；`pnpm verify` 通过（`dist/manifest.json` 版本 `1.249`、images=70、locales=9）。
- 无头 Chrome 实测搜索建议：搜索框宽度 580 / 800 / 320px 下建议面板与搜索框同宽并实时跟随；双建议开关关闭时容器 `display: none`、无多余背景；重新开启后自动恢复；窄屏下不溢出。
- 发布后通过 GitHub API 与线上地址核验 Release zip 资产、Release 正文、Actions 运行状态与 Pages 部署结果。

### 破坏性变更 BREAKING

- 无。新增设置项 `searchBoxWidth` 默认 580px 兼容现有布局；仅移除搜索建议下方的「本次使用」快捷引擎 tabs 行（仍可通过搜索框左侧图标切换与设置页管理搜索引擎），无需迁移数据。

### 边界 / 未实测

- 真实 Chrome/Edge 加载 `dist/` 后的宽度滑块拖动、搜索建议在浅色/深色/自动主题与侧边栏中的视觉表现需人工最终确认；本次仅完成类型检查、单元测试、构建、产物校验与无头 Chrome 组件级复现。
- GitHub Pages 依赖仓库 `Settings → Pages → Source = GitHub Actions`；若未开启，Pages 工作流可能失败。
- 官网 `site/` 本次仅更新版本徽章与功能文案，未做真实浏览器整页视觉走查。

## v1.248

### 新增 / 改动

- 设置「布局设置 → 界面元素显示 → 显示欢迎语」新增「自定义欢迎语」开关与模板输入框：开启后可输入整句欢迎语模板，支持 `{greeting}`（按时间显示早上好/下午好/晚上好）与 `{name}`（用户名）变量，例如 `{greeting}, {name}!`；模板非空时按渲染结果显示，留空时回退默认欢迎语。
- 关闭自定义欢迎语时显示「自定义用户名」输入框：仅替换默认欢迎语「时段问候, 用户名!」中的用户名，时段问候前缀保持不变；留空时优先沿用旧 `localStorage.userName`，最后回退默认 `Sowhale`，兼容历史用户数据。
- 新增同步设置项 `enableCustomWelcomeMessage`、`customWelcomeMessage`、`welcomeUserName`，并在 `src/utils/welcome.ts` 抽离欢迎语模板与用户名解析纯函数；欢迎语时段问候按分钟刷新，点击欢迎语改名仍可用并同步写入 `chrome.storage.sync` 与 `localStorage`，开启自定义整句时点击不触发改名弹窗。
- 补齐 9 种语言（de / en / es / fr / ja / ko / zh_CN / zh_HK / zh_TW）欢迎语自定义设置文案；为设置页输入框、标签与提示补充浅色、深色与 `prefers-color-scheme: auto` 样式。
- 扩展「设置 → 关于」的「源代码」链接更新为 `https://github.com/ZapcoMan/TabMarkBookmarkX`，「官方网站」链接与显示地址更新为 `https://zapcoman.github.io/TabMarkBookmarkX/`；`README.md`、`docs/README.md`、`docs/migration-v1.246.md` 补充本项目仓库地址并修正上游地址来源表述，保留上游项目 TabMark-Bookmark-New-Tab 的致谢与归属。
- 新标签页左侧书签树标题简化为 `TabMarkX`；官网首屏与页脚版本徽章、README 版本行与 `verify` 注释同步更新为 `1.248`。

### 修复

- 修复浅色主题（`data-theme="light"` 以及 `auto` 跟随系统浅色）下点击必应壁纸、预设壁纸或上传壁纸后新标签页背景不变化的问题：将 `body.has-wallpaper` 壁纸背景规则通用化并在浅色/深色/自动主题统一生效。
- 修复新标签页左侧文件夹树在 Vue 嵌套 `li` 结构下样式错乱的问题：外层 `li` 改为分组容器，仅高亮当前 `.folder-item` 行，修正文件夹名省略号、展开箭头定位、子列表缩进与激活态波及子级的问题，并适配暗色主题。
- 调整侧边栏文件夹项缩进，补充展开按钮 `role`、`aria-label` 与行 `title` 可访问性属性。

### 性能与工程

- 欢迎语解析逻辑抽离为无副作用的纯函数，设置读取继续走 `SYNC_KEYS` 自动同步并在缺省时由 `SYNC_DEFAULTS` 兜底；无新增运行时依赖。
- 发布流程继续使用 `release-node.yml`：`v*` tag 触发 pnpm frozen-lockfile 安装、类型检查、单元测试、构建与产物校验，从 `changelog.md` 顶部段落提取 Release 正文并上传 `TabMarkBookmarkX-<tag>.zip`；`pages.yml` 在 `site/**` 变更推送 `master` 时部署官网。
- 版本号 `1.248` 一次同步至 `manifest.json`、`package.json`、`scripts/verify-dist.mjs`、功能提示与关于页版本回退值、官网两处版本徽章、README 与 changelog；历史 `v1.247`、`v1.246` 基线 tag 保持不动。

### 测试与质量

- 本地门禁：`pnpm typecheck` 通过；`pnpm test`（5 个测试文件 / 17 个用例，新增 `src/tests/welcome.test.ts` 5 个用例与 `storage.test.ts` 默认值断言）通过；`pnpm build` 通过；`pnpm verify` 通过（`dist/manifest.json` 版本 `1.248`、images=70、locales=9）。
- 提交规范：本次新增与修改的每个文件均以单独提交记录（一次提交仅含一个文件）。
- 发布核验：推送 `github` remote 后通过 GitHub API 与线上地址核验 Release zip 资产、Release 正文、Actions 运行状态与 Pages 部署结果。

### 破坏性变更 BREAKING

- 无。新增 3 个同步设置项默认值为关闭/空字符串，原有 `showWelcomeMessage`、`localStorage.userName` 与用户名交互保持兼容，用户无需迁移数据。

### 边界 / 未实测

- 真实 Chrome/Edge 加载 `dist/` 后的欢迎语模板渲染、设置页输入框在深浅主题下的视觉效果与窗口缩放表现需人工目测确认；本次仅完成解析逻辑单测、类型检查、构建与静态产物校验。
- GitHub Pages 沿用仓库 `Settings → Pages → Build and deployment → Source = GitHub Actions` 配置；新环境需手动开启，开启前 Pages 工作流可能因 `configure-pages` 失败。
- 官网 `site/` 本次同步版本徽章与功能文案，未在真实浏览器重新做视觉走查。

## v1.247

### 新增 / 改动

- 项目品牌正式更名为 **TabMarkBookmarkX**：更新 `manifest.json`、`package.json`、界面标题与 Logo、关于页面、内容脚本及 9 种语言文案；`Project.md` 与 `docs/Project.md` 写明本项目基于上游项目 [TabMark-Bookmark-New-Tab](https://github.com/Alanrk/TabMark-Bookmark-New-Tab) 二次开发完成，并记录取自「设置 → 关于 → 源代码」的上游地址。
- 新增 `site/` 自包含静态官网：首屏 Hero、功能 Bento、安装指南、上游与链接说明、深浅主题自适应与响应式布局；官网首屏与页脚展示 `v1.247`，并保存官方站点地址 `https://zapcoman.github.io/TabMarkBookmarkX/`。
- 新增 `.github/workflows/pages.yml`：`master` 分支下 `site/**` 变更或手动 `workflow_dispatch` 时，通过 GitHub Actions 部署 `site/` 到 GitHub Pages。
- 新增 `.github/workflows/release-node.yml`：推送 `v*` tag 触发 pnpm frozen-lockfile 安装、类型检查、单元测试、构建、产物校验，并打包 `TabMarkBookmarkX-<tag>.zip` 发布 GitHub Release。
- 设置中心移除「支持我们」入口：移除设置侧栏 `donate` 标签及对应面板内容。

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
- 设置中心不再提供「支持我们」入口。

### 边界 / 未实测

- GitHub Pages 需由仓库管理员在仓库 `Settings → Pages → Build and deployment → Source` 选择 “GitHub Actions” 后才能部署成功；开启前 Pages 工作流可能因 `configure-pages` 失败。
- 真实 Chrome/Edge 加载 `dist/` 的交互、官网浏览器视觉渲染与自定义域名等需人工确认；上游站点与相关外链的可访问性未在本地实测。

## v1.246

### 新增 / 改动

- 同步扩展版本号至 `1.246`：`manifest.json`、`package.json`、`package-lock.json`、`Project.md`。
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
