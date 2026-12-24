# TabMarkBookmarkX - 你的书签,值得被重新看见

> **二次开发说明**：本项目 **TabMarkBookmarkX** 是基于上游项目 **TabMark-Bookmark-New-Tab** 二次开发完成的，感谢上游作者的贡献。
>
> - 上游项目地址（扩展「设置 → 关于 → 源代码」中的链接）：https://github.com/Alanrk/TabMark-Bookmark-New-Tab
> - 本项目在上游版本基础上使用 Vue 3 + TypeScript + Vite 进行了重写，并进行了个性化调整（如移除设置中的赞赏入口）。

## 项目官网（GitHub Pages）: https://zapcoman.github.io/TabMarkBookmarkX/

> 上游项目网站：www.ainewtab.app

TabMarkBookmarkX 将收藏夹变成新标签页，让你收藏的书签一目了然、整洁高效，快速直达你最需要的网站和资源。搭配智能 AI 搜索，更快找到你想要的答案。支持 Chrome 和 Edge。

![MacBook Air 13_ - 5@1x](https://github.com/user-attachments/assets/bb4f9996-902c-4b69-8a7f-4c2b2e219ffc)

## 请注意由于chrome 商店新的条款要求，拓展不允许同时修改新标签页和搜索功能，故chrome 商店版本暂时无法更新

- chrome 商店版本：1.243（实际为 1.241 版本，为 1.242 版本回滚）
- Edge版本：1.247
- GitHub 版本：1.247

## 主要功能

**将书签设置为新标签页**：安装拓展后，可以选择常用的书签文件夹。右键点击，选择"将书签设为主页"，即可在新标签页中快速打开选中路径书签文件夹。支持书签拖拽排序，侧边栏树状文件夹视图让你直观管理书签文件夹，快速找到所需内容；

**丰富的书签上下文菜单**：支持复制书签url、生成二维码、一键打开书签文件夹内所有书签；

**侧边栏书签**：在任意网页按下 Alt/Command + B，即可打开浏览器侧边栏，快速访问书签和搜索功能。

**悬浮球功能**：在任意网页右上方点击悬浮球，显示搜索快捷链接和默认设置的书签，助力高速浏览网页；

**AI智能搜索**：在新标签页直接使用 AI 搜索，快速访问豆包、Kimi、秘塔、felo、ChatGPT 等，还支持 Google、Bing 等经典搜索引擎；支持书签、历史记录的搜索；

**对比搜索**：在新标签页搜索框按下Cmd/Ctrl + Enter可以一键在所有搜索引擎中搜索搜索引擎中查找同一内容，对比不同结果，助你找到最佳答案；在任意网页选中文字后通过点击侧边栏或快捷键（Alt + 1-7 打开对应搜索，Cmd/Ctrl + Enter 打开全部搜索）高效启动搜索；

**自定义新标签页**：支持暗黑模式和壁纸随心换：提供 10 张精选预设壁纸，支持本地上传，个性化新标签页；

**浏览器功能快捷方式**：展示浏览器历史记录、下载、密码管理、拓展管理的快捷链接；


### 使用教程
https://cooing-loganberry-b74.notion.site/TabMark-Bookmark-New-Tab-7a083a74f84e4bb48345e389c1e53717

### 开发与构建（Vue 3 + TypeScript）

项目已使用 Vue 3 + TypeScript + Vite + CRXJS 重写，使用 pnpm 管理依赖（开发文档见 `docs/`）：

```bash
pnpm install          # 安装依赖
pnpm dev              # 开发模式（Vite + CRXJS）
pnpm typecheck        # vue-tsc 类型检查
pnpm test             # vitest 单元测试
pnpm build            # 类型检查并构建到 dist/
pnpm verify           # 校验 dist 产物与版本号 1.247
```

在 Chrome/Edge 打开 `chrome://extensions`，开启开发者模式后加载 `dist/` 目录即可。

### 官网静态页与 GitHub Pages 设置

官网源码位于 `site/`，为自包含静态 HTML/CSS（无构建步骤、无外部 CDN 依赖），由 `.github/workflows/pages.yml` 在 `master` 分支 `site/**` 变更时自动部署；推送 `v*` tag 则由 `.github/workflows/release-node.yml` 执行类型检查、测试、构建、校验并发布包含 `dist` zip 的 GitHub Release。

首次启用 GitHub Pages 的步骤（需仓库管理员在 GitHub 网页操作）：

1. 打开仓库 `Settings → Pages`；
2. 在 `Build and deployment` 中将 `Source` 选择为 **GitHub Actions** 并保存；
3. 向 `master` 推送 `site/` 变更，或在仓库 `Actions` 页面手动运行 `Deploy site to GitHub Pages`（支持 `workflow_dispatch`）；
4. 等待 workflow 完成后访问官网：https://zapcoman.github.io/TabMarkBookmarkX/ ；
5. 如需自定义域名，可在 `Settings → Pages → Custom domain` 填写域名并配置 DNS，同时更新 `site/` 中的站点链接。

### 反馈建议

**微信交流群**

<img src="https://raw.githubusercontent.com/Alanrk/blogimg/main/IMG_4528.JPG" width="300" />

**赞赏码**

如果你觉得这个项目对你有帮助，可以请我喝杯咖啡~

<img src="https://raw.githubusercontent.com/Alanrk/blogimg/main/IMG_4250.JPG" width="300" />


邮箱：hello@ainewtab.app
