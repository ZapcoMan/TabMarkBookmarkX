# TabMarkBookmarkX 项目文档

本目录用于存放 TabMarkBookmarkX 项目的开发与迁移文档。

- 官方站点（GitHub Pages）：https://zapcoman.github.io/TabMarkBookmarkX/
- 本项目仓库：https://github.com/ZapcoMan/TabMarkBookmarkX
- 官方站点源码：`site/`（自包含静态 HTML/CSS，无构建步骤、无外部 CDN 依赖）
- 上游项目：TabMark-Bookmark-New-Tab（https://github.com/Alanrk/TabMark-Bookmark-New-Tab ），本项目基于上游项目二次开发完成，保留上游项目的致谢与归属
- 发布记录：仓库根目录 `changelog.md`
- `migration-v1.246.md`：旧版原生 JS 扩展向 Vue 3 + TypeScript + Vite + CRXJS 重写的功能与协议对照文档（v1.246 基线迁移说明；v1.247 完成品牌更名与发布配置）
- `readme-legacy.md`：根目录 `Project.md` 重写前的旧版说明归档（含 Chrome 商店版本说明、使用教程、开发构建与旧版开源协议说明）

## 官网静态页设置方法（GitHub Pages）

官网 `site/` 由 `.github/workflows/pages.yml` 部署；首次部署需要仓库管理员在 GitHub 仓库网页开启 Pages：

1. 打开仓库 `Settings → Pages`。
2. 在 `Build and deployment → Source` 中选择 **GitHub Actions** 并保存（该设置无法由本地命令代改；未开启时 `configure-pages` 步骤会失败）。
3. 将 `site/**` 变更推送到 `master`，或在仓库 `Actions` 页面手动运行 `Deploy site to GitHub Pages`（支持 `workflow_dispatch`）。
4. 等待 workflow 执行完成，访问官网：https://zapcoman.github.io/TabMarkBookmarkX/ 。
5. 如需自定义域名，在 `Settings → Pages → Custom domain` 填写域名并配置 DNS，同时更新站点与文档中的链接。

## 版本发布

推送 `v*` 附注 tag 会触发 `.github/workflows/release-node.yml`：使用 pnpm 安装依赖，依次执行类型检查、单元测试、构建与产物校验，并将 `dist/` 打包为 `TabMarkBookmarkX-<tag>.zip` 发布到 GitHub Release。Release 正文取自仓库根 `changelog.md` 顶部 `## ` 段落。

约定：后续所有设计说明、接口约定与迁移记录统一存放在 `docs/` 下，不再散落到项目根目录。
