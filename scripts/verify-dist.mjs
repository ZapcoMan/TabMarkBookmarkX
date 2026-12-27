import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(process.cwd());
const dist = join(root, 'dist');
const errors = [];

function fail(message) {
  errors.push(message);
}

function assertFile(relativePath, label) {
  const full = join(dist, relativePath);
  if (!existsSync(full)) fail(`${label} 不存在: dist/${relativePath}`);
  return full;
}

const manifestPath = join(dist, 'manifest.json');
if (!existsSync(manifestPath)) {
  fail('缺少 dist/manifest.json，请先执行 pnpm build');
} else {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  if (manifest.version !== '1.249') fail(`dist/manifest.json 版本应为 1.249，实际 ${manifest.version}`);
  if (manifest.version !== pkg.version) fail(`manifest (${manifest.version}) 与 package.json (${pkg.version}) 版本不一致`);
  if (manifest.manifest_version !== 3) fail('manifest_version 必须为 3');
  const newtab = manifest.chrome_url_overrides?.newtab;
  if (!newtab) fail('manifest 缺少 chrome_url_overrides.newtab');
  else assertFile(newtab, '新标签页入口');
  const sidePanelPath = manifest.side_panel?.default_path;
  if (!sidePanelPath) fail('manifest 缺少 side_panel.default_path');
  else assertFile(sidePanelPath, '侧边栏入口');
  const worker = manifest.background?.service_worker;
  if (!worker) fail('manifest 缺少 background.service_worker');
  else assertFile(worker, 'Service Worker');
  for (const script of manifest.content_scripts ?? []) {
    for (const js of script.js ?? []) assertFile(js, '内容脚本');
  }
  const requiredPermissions = ['bookmarks', 'favicon', 'storage', 'history', 'tabGroups', 'sidePanel', 'commands', 'tabs'];
  for (const permission of requiredPermissions) {
    if (!(manifest.permissions ?? []).includes(permission)) fail(`缺少权限: ${permission}`);
  }
  if (!(manifest.optional_permissions ?? []).includes('management')) fail('缺少可选权限: management');
  if (!manifest.commands?.open_side_panel) fail('缺少快捷键命令 open_side_panel');
}

for (const locale of ['de', 'en', 'es', 'fr', 'ja', 'ko', 'zh_CN', 'zh_HK', 'zh_TW']) {
  const file = join(dist, '_locales', locale, 'messages.json');
  if (!existsSync(file)) fail(`缺少国际化文件: _locales/${locale}/messages.json`);
}

const imagesDir = join(dist, 'images');
if (!existsSync(imagesDir)) {
  fail('缺少 dist/images 目录');
} else {
  let count = 0;
  const walk = (dir) => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) walk(full);
      else count += 1;
    }
  };
  walk(imagesDir);
  if (count < 60) fail(`dist/images 资源数量不足，仅 ${count} 个`);
  else console.log(`verify: images=${count} locales=9`);
}

if (errors.length > 0) {
  console.error('dist 校验失败：');
  for (const error of errors) console.error(` - ${error}`);
  process.exit(1);
}
console.log('dist 校验通过：manifest 1.249、入口、内容脚本、i18n 与图片资源均完整');
