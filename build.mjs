#!/usr/bin/env node
/* =========================================================
 * 荒岛求生 · 构建脚本（零依赖，Node 18+）
 *
 * 作用：把 src/ 下的分模块源码按清单顺序拼接、内联成
 *       一个自包含的 dist/荒岛求生.html（可直接双击打开 / 上传发布）。
 *
 * 用法：
 *   node build.mjs            # 构建
 *   node build.mjs --watch    # 监听 src/ 改动自动重建（可选）
 *
 * 约定：
 *   - 所有 JS 模块共享同一个全局作用域，按 MANIFEST 顺序拼接，
 *     因此模块之间可以直接互相调用函数 / 读取常量，无需 import。
 *   - 新模块必须登记到下面 MANIFEST 里（或用 4 位数字前缀 + 同目录自动排序）。
 * ========================================================= */
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';

const ROOT = dirname(fileURLToPath(import.meta.url));
const SRC = join(ROOT, 'src');
const DIST = join(ROOT, 'dist');
const OUT_NAME = '荒岛求生.html';

/* ---------------- 样式清单（按顺序内联进 <style>） ---------------- */
const STYLES = [
  'styles/base.css',
  'styles/panels.css',
  'styles/hud.css',
  'styles/hover.css',
  'styles/craft.css',
  'styles/bag.css',
  'styles/overlays.css',
  'styles/dayui.css',
  'styles/touch.css',
];

/* ---------------- 脚本清单（按顺序内联进 <script>） ----------------
 * 模块间靠“拼接顺序 + 函数声明提升”协作：
 *   00-core   基础工具
 *   10-data   静态数据表（物品/配方/难度/商店/结局/物件定义）
 *   20-world  世界生成、新局初始化、网格查询、存档
 *   30-render 渲染（画布原语、地形烘焙、物件绘制、玩家、主场景、主界面、CG）
 *   40-logic  游戏逻辑（状态、潮汐、交互、动作结算、火、睡眠、用物品、制作、天气、主更新、结局）
 *   50-ui     界面与输入（屏幕切换、主循环、各面板、HUD、制作面板、CG 字幕、输入监听、启动）
 * ------------------------------------------------------------------ */
const SCRIPTS = [
  'js/00-core/utils.js',

  'js/10-data/terrain.js',
  'js/10-data/items.js',
  'js/10-data/recipes.js',
  'js/10-data/diffs.js',
  'js/10-data/shop.js',
  'js/10-data/endings.js',
  'js/10-data/objdef.js',
  'js/10-data/meteor.js',
  'js/10-data/respawn.js',
  'js/10-data/shelters.js',
  'js/10-data/beasts.js',
  'js/10-data/combat.js',
  'js/10-data/raiders.js',
  'js/10-data/challenges.js',

  'js/20-world/meta.js',
  'js/20-world/gen.js',
  'js/20-world/newgame.js',
  'js/20-world/grid.js',
  'js/20-world/save.js',

  'js/30-render/canvas.js',
  'js/30-render/terrain-bake.js',
  'js/30-render/objects/index.js',
  'js/30-render/objects/nature-veg.js',
  'js/30-render/objects/nature-food.js',
  'js/30-render/objects/shore.js',
  'js/30-render/objects/structures.js',
  'js/30-render/objects/coastal.js',
  'js/30-render/objects/forest.js',
  'js/30-render/objects/wildlife.js',
  'js/30-render/objects/camp.js',
  'js/30-render/fx.js',
  'js/30-render/player.js',
  'js/30-render/player-sprite.js',
  'js/30-render/raiders.js',
  'js/30-render/scene.js',
  'js/30-render/menu-scene.js',
  'js/30-render/cg-scene.js',

  'js/40-logic/state.js',
  'js/40-logic/guide.js',
  'js/40-logic/chest.js',
  'js/40-logic/respawn.js',
  'js/40-logic/meteor.js',
  'js/40-logic/shelter.js',
  'js/40-logic/combat.js',
  'js/40-logic/beasts.js',
  'js/40-logic/wild.js',
  'js/40-logic/raiders.js',
  'js/40-logic/tide.js',
  'js/40-logic/targeting.js',
  'js/40-logic/actions.js',
  'js/40-logic/fire.js',
  'js/40-logic/sleep.js',
  'js/40-logic/use-item.js',
  'js/40-logic/craft.js',
  'js/40-logic/camp.js',
  'js/40-logic/qin.js',
  'js/40-logic/boss.js',
  'js/40-logic/weather.js',
  'js/40-logic/update.js',
  'js/40-logic/ending.js',

  'js/60-audio/audio.js',
  'js/60-audio/music.js',

  'js/50-ui/screens.js',
  'js/50-ui/loop.js',
  'js/50-ui/menu.js',
  'js/50-ui/start-screen.js',
  'js/50-ui/shop-screen.js',
  'js/50-ui/codex-screen.js',
  'js/50-ui/end-screen.js',
  'js/50-ui/hud.js',
  'js/50-ui/hover.js',
  'js/50-ui/craft-panel.js',
  'js/50-ui/attr-panel.js',
  'js/50-ui/bag-panel.js',
  'js/50-ui/help-npc.js',
  'js/50-ui/cg.js',
  'js/50-ui/game-start.js',
  'js/50-ui/input.js',
  'js/50-ui/touch.js',
  'js/50-ui/bindings.js',
  'js/50-ui/boot.js',
];

/* ---------------- 主角立绘（内联为 data URL，单文件也能直接显示） ---------------- */
const PORTRAITS = [
  ['m', 'assets/portraits/m.jpg'], ['mT', 'assets/portraits/m_thumb.jpg'],
  ['f', 'assets/portraits/f.jpg'], ['fT', 'assets/portraits/f_thumb.jpg'],
];
function portraitsJs() {
  const obj = {};
  for (const [k, rel] of PORTRAITS) {
    const p = join(SRC, rel);
    obj[k] = existsSync(p) ? 'data:image/jpeg;base64,' + readFileSync(p).toString('base64') : '';
  }
  return 'const PORTRAIT_IMG = ' + JSON.stringify(obj) + ';\n';
}

/* ---------------- 男女主精灵帧（各 73 张透明 PNG，内联为 data URL） ---------------- */
function spritesJs(varName, dirName) {
  const dir = join(SRC, 'assets', dirName);
  const obj = {};
  if (existsSync(dir)) {
    for (const name of readdirSync(dir).sort()) {
      if (!name.endsWith('.png')) continue;
      obj[name.slice(0, -4)] = 'data:image/png;base64,' + readFileSync(join(dir, name)).toString('base64');
    }
  }
  return `const ${varName} = ` + JSON.stringify(obj) + ';\n';
}
function charSpritesJs() {
  return spritesJs('FEMALE_SPRITES', 'char-f') + spritesJs('MALE_SPRITES', 'char-m');
}

/* ---------------- 工具 ---------------- */
function read(rel) {
  const p = join(SRC, rel);
  if (!existsSync(p)) { console.error('[build] 缺少源文件: src/' + rel); process.exit(1); }
  return readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
}

function build() {
  const t0 = Date.now();
  const tpl = read('index.html');
  if (!tpl.includes('<!-- @styles -->') || !tpl.includes('<!-- @scripts -->')) {
    console.error('[build] src/index.html 缺少 <!-- @styles --> 或 <!-- @scripts --> 占位'); process.exit(1);
  }

  const css = STYLES.map(rel => `/* ===== ${rel} ===== */\n${read(rel).trim()}\n`).join('\n');
  const jsParts = SCRIPTS.map(rel => {
    const code = read(rel);
    const lines = code.split('\n').length;
    return { rel, lines, code: `\n/* ===== ${rel} (${lines} 行) ===== */\n${code.trim()}\n` };
  });
  const js = `'use strict';\n` + portraitsJs() + charSpritesJs() + jsParts.map(p => p.code).join('');

  let html = tpl.replace('<!-- @styles -->', `<style>\n${css}</style>`)
                .replace('<!-- @scripts -->', `<script>\n${js}</script>`);

  /* 语法校验：把拼好的脚本抽出来 node --check */
  const m = html.match(/<script>\n([\s\S]*?)<\/script>/);
  if (!m) { console.error('[build] 未找到内联 <script>'); process.exit(1); }
  const tmp = join(tmpdir(), 'hdsq_build_check.js');
  writeFileSync(tmp, m[1], 'utf8');
  try {
    execFileSync(process.execPath, ['--check', tmp], { stdio: 'pipe' });
  } catch (e) {
    console.error('[build] 语法错误：\n' + (e.stderr || e.stdout || e.message).toString());
    process.exit(1);
  }

  mkdirSync(DIST, { recursive: true });
  const out = join(DIST, OUT_NAME);
  writeFileSync(out, html, 'utf8');

  const totalLines = jsParts.reduce((a, p) => a + p.lines, 0);
  const bytes = Buffer.byteLength(html, 'utf8');
  console.log(`[build] OK  ${SCRIPTS.length} 个 JS 模块 / ${STYLES.length} 个 CSS / 共 ${totalLines} 行 JS`);
  console.log(`[build] 输出  dist/${OUT_NAME}  ${bytes} bytes  (${Date.now() - t0} ms)  node --check 通过`);
  return out;
}

build();

if (process.argv.includes('--watch')) {
  const { watch } = await import('node:fs');
  let timer = null;
  const onChange = () => { clearTimeout(timer); timer = setTimeout(() => { try { build(); } catch (e) { console.error(e.message); } }, 120); };
  watch(join(SRC, 'styles'), { recursive: true }, onChange);
  watch(join(SRC, 'js'), { recursive: true }, onChange);
  watch(join(SRC, 'index.html'), onChange);
  console.log('[build] watching src/ ...');
}