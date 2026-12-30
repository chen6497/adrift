# 荒岛求生

零依赖的网页版 2.5D 荒岛求生游戏（HTML5 Canvas 2D · 手绘风 · 俯视第三人称）。
源码按职责拆成多个模块放在 `src/`，由 `build.mjs` 拼接内联成单文件 `dist/荒岛求生.html`（双击即玩，也用于上传发布）。

---

## 目录结构

```
荒岛求生/
├── build.mjs                  # 构建脚本：拼接 src → dist/荒岛求生.html（含语法校验，零依赖）
├── README.md
├── CHANGELOG.md               # 更新日志（每个版本一节，最新在最上面）
├── 荒岛求生·游戏百科.md         # 游戏百科（同步到飞书云盘）
├── tools/
│   └── publish.sh             # 一键构建 + 发布到豆包网页（lark-cli）
├── tests/
│   ├── audit.mjs              # 静态一致性审查（只读扫源码，零依赖，node tests/audit.mjs）
│   ├── test_v040.mjs          # 零依赖回归测试（node 直接跑，覆盖数值 / 行为 / 文案口径）
│   ├── test_v041.mjs          # v0.41 行为回归（41 条断言：木箱取材 / 睡眠火堆 / 陨石存档直击 / 战斗引导 / UI 暂停）
│   ├── test_v042.mjs          # v0.42 行为回归（30 项：结局兜底 / 存档导入导出 / 触屏 / 指引缓存 / 精灵懒加载）
│   └── test_v043.mjs          # v0.43 行为回归（31 项：寒夜保暖 / 火燃料与 F/G / 第一夜零夜兽 / 营地成长 / 老秦委托 / Boss / 过滤器 / 战斗前摇 / 天气 / 词条）
├── dist/
│   └── 荒岛求生.html           # 构建产物（自包含单文件，勿手改；入库方便任意版本直接打开）
└── src/
    ├── index.html             # HTML 模板（含 <!-- @styles --> / <!-- @scripts --> 占位）
    ├── assets/portraits/      # 主角立绘（m/f 原图 + 缩略图，构建时内联）
    ├── styles/                # 样式
    │   ├── base.css           # 变量、按钮、通用
    │   ├── panels.css         # 全屏面板、开局面板、商店、图鉴
    │   ├── hud.css            # 游戏内 HUD
    │   ├── hover.css          # 悬停名称提示浮窗（场景物件 / 物品栏）
    │   ├── craft.css          # 制作面板
    │   ├── bag.css            # 背包 / 木箱面板 / 音频开关（v0.29）
    │   ├── overlays.css       # 提示浮层、CG 字幕、结算
    │   ├── dayui.css          # 主菜单 + 开局设定页主题（暖砂纸 + 珊瑚橙 + 青绿）
│   └── touch.css          # 触屏虚拟摇杆 + 动作键（v0.42，仅粗指针设备显示）
    └── js/
        ├── 00-core/
        │   └── utils.js               # $ / clamp / lerp / rnd / hash2 / vnoise / fbm …
        ├── 10-data/                   # 静态数据表（改数值、加内容从这里入手）
        │   ├── terrain.js             # 地形枚举 T / 地形属性 / 抬升
        │   ├── items.js               # 物品表 ITEMS（名称、图标、属性）
        │   ├── recipes.js             # 配方表 RECIPES
        │   ├── diffs.js               # 难度 DIFFS / 角色 CHARS
        │   ├── shop.js                # 生存点商店 SHOP_ITEMS / 解锁项
        │   ├── endings.js             # 结局 ENDINGS
        │   ├── objdef.js              # 场景物件定义 OBJ_DEF（名称、动词、耗时、阻挡）
        │   ├── respawn.js             # 可再生资源刷新冷却表 RESPAWN_CD（游戏分钟）
        │   ├── shelters.js            # 庇护所等级表 SHELTERS（挡寒 warm 4/6/9/12、耐久/抗风/材料）+ 原址升级差额表 SHELTER_UPGRADES + 风力配置
        │   ├── challenges.js          # v0.43 挑战词条 CHALLENGES（无火夜/陨石雨/猛兽潮/禁熟食）与 challengeObj() 归一化
        │   ├── beasts.js              # 夜间野兽表 BEASTS（狼/野猪/豹/熊/虎 权重·伤害）+ 18s/10%/19–05 点/3.4 格驱兽常量
        │   └── combat.js              # 战斗与属性：武器 WEAPONS（6 种伤害/出手耗时）、可战斗动物 WILD_ANIMALS（野猪/花斑蛇血量）、五维属性 ATTR_DEFS（初始 10 / 上限 20）、行动成长表
        ├── 20-world/                  # 世界与存档
        │   ├── meta.js                # 元存档（生存点、解锁、图鉴）
        │   ├── gen.js                 # 岛屿生成、潮间带、资源密度
        │   ├── newgame.js             # 开局初始化（玩家、背包、物件、天气）
        │   ├── grid.js                # 网格查询 / 行走 / 碰撞
        │   └── save.js                # 存档读写
        ├── 30-render/                 # 渲染（只画不改状态）
        │   ├── canvas.js              # 画布、DPR、基础绘图原语（poly/circ/ell/line…）
        │   ├── terrain-bake.js        # 地形预烘焙（浅滩/沙地/草地/丛林/悬崖/细节）
        │   ├── objects/               # 物件绘制注册表：每种 obj.t 一个 painter
        │   │   ├── index.js           # OBJ_PAINTERS + drawObjShape 分发 + WIND_STATE 风力时钟（amp 摆幅 / rate 速率）+ wsway() 摆幅缩放 + blobShadow / leafBlob
        │   │   ├── nature-veg.js      # 棕榈/乔木/灌木/蕨/竹/藤/菇/草/石/燧石
        │   │   ├── nature-food.js     # 野土豆/辣椒/大蒜（含作物）/香蕉/木瓜/清热草/蜂巢
        │   │   ├── shore.js           # 蟹/虾/蛤/搁浅鱼/浮木/贝壳/水塘/游鱼/沉船
        │   │   ├── structures.js          # 营火/窝棚/竹棚/竹屋/石木屋/废墟/洞穴/泥灶/竹槽/盐池/风干架/鱼笼/套索/木箱（开盖态）+ 庇护所耐久条
        │   │   ├── camp.js                # v0.43 营地新建筑画法：木工台 / 营地灯（带光晕）/ 大晾晒架（挂鱼槽）/ 海水过滤器
        │   │   ├── coastal.js         # 海岸带：露兜树/马鞍藤/海滨莎草/盐地碱蓬/红树林/牡蛎礁/藤壶礁/海龟蛋窝/海龟/海鸟栖息地
        │   │   ├── forest.js          # 森林高地：槟榔/蒲葵/榕树/铁木/柚木/冷杉/栎树/桦树/矮柳/越橘/苔藓/地衣
        │   │   └── wildlife.js        # 野生动物：花斑蛇/野猪/草蜥/壁虎/蝴蝶/独角仙/蚁丘/寄居蟹/海星/海胆/石莼/马尾藻
        │   ├── fx.js                  # 火焰等特效
        │   ├── player.js              # 主角（漫剧风 · 男 / 女两套形象 · 三向视图 + 两段 IK 步态 + 走/跑；步幅由 p.ampS 控制）
        │   ├── scene.js               # 游戏主场景 renderGame（镜头阻尼跟随 + 前瞻、迷雾淡入）
        │   ├── menu-scene.js          # 主界面动态背景
        │   └── cg-scene.js            # 开场 CG：暴风雨沉船 → 醒来
        ├── 40-logic/                  # 玩法逻辑
        │   ├── state.js               # G / KEYS / 时间换算 / 背包增删与 20 格上限 / toast / 物件增删 / 伤害浮字 addFloat
        │   ├── chest.js               # 木箱存取逻辑（chestDeposit / chestWithdraw，30 格上限）
        │   ├── respawn.js             # 可再生资源全局刷新（respawnTick：按 G.gm 到点恢复 / 原地重生）
        │   ├── shelter.js             # 风力重掷 / 庇护所耐久风损 / 坍塌与拆除留废墟 / 废墟回收 / 旧档迁移
        │   ├── combat.js              # 战斗与属性成长：五维属性/上限、武器切换与伤害、20% 效果拔群、野猪/花斑蛇多回合打斗、T 锻炼
        │   ├── beasts.js              # 夜间野兽袭击：概率翻倍判定 / 五兽随机 / 无火撞门 / 睡梦中惊醒与扑咬 / 火堆驱兽（v0.21 咬人接入暴击/闪避/体魄减伤）
        │   ├── tide.js                # 潮汐涨退、潮间带拾取物、鱼笼结算
        │   ├── targeting.js           # 附近的火/庇护所、生病判定、目标选择、F 键交互
        │   ├── actions.js             # finishAction：砍伐/采集/挖掘/建造等动作结算
        │   ├── fire.js                # 生火（镁棒/打火机/摩擦）、烹饪
        │   ├── sleep.js               # 在庇护所睡觉（含夜间野兽判定：无火时模拟撞门，被撞塌则半夜惊醒挨咬）
        │   ├── use-item.js            # 使用/食用物品、时间格式化
        │   ├── craft.js               # 制作配方校验与产出（含可放置设施选址）
        │   ├── weather.js             # 天气切换、跨日结算（v0.43 连晴 3 天干旱 / 连雨 3 天山洪浑浊与恢复）
        │   ├── camp.js                # v0.43 庇护所原址升级（Y）/ 木工台打磨武器 / 营地灯安神防蚊 / 大晾晒架 3 槽风干
        │   ├── qin.js                 # v0.43 老秦六日委托（QIN_TASKS，每日限交一次）→ 海水过滤器蓝图
        │   ├── boss.js                # v0.43 潮脊巨兽（Boss 三招前摇、整数格移动与碰撞桶同步、掉海晶滤芯）与海水过滤器产水
        │   ├── update.js              # updateGame 主更新（加减速移动/生存消耗/动作/时间）
        │   └── ending.js              # 结局判定
        └── 50-ui/                     # 界面、输入与启动
            ├── screens.js             # 当前屏幕、showScreen
            ├── loop.js                # 主循环 frame
            ├── menu.js                # 主菜单刷新
            ├── start-screen.js        # 开始挑战面板（难度/时长/岛屿大小/丰富度…）
            ├── shop-screen.js         # 生存点商店
            ├── codex-screen.js        # 图鉴
            ├── end-screen.js          # 结局结算
            ├── hud.js                 # 游戏内 HUD + 结算统计（doTally）
            ├── hover.js               # 鼠标悬停显示名称（场景物件命中 + 物品栏提示）
            ├── craft-panel.js         # 制作面板
            ├── bag-panel.js           # 背包面板（B）/ 木箱面板 / 侧面板互斥与暂停
            ├── attr-panel.js          # 角色 · 属性面板（V 打开：五维属性条 + 武器切换 + 当前武器伤害）
            ├── cg.js                  # CG 字幕与状态机
            ├── game-start.js          # startGame：进入游戏
            ├── input.js               # 键盘按键、失焦处理、倍速按钮
            ├── touch.js               # 触屏虚拟摇杆 + 动作键（v0.42）
            ├── bindings.js            # 各按钮事件绑定
            └── boot.js                # 启动初始化与首帧
        └── 60-audio/                  # 音频（纯 WebAudio 合成，无外部音频文件）
            ├── audio.js               # SND 引擎：音效 SFX_DEFS / 环境音（浪·雨·风·火）/ 开关与解锁
            └── music.js               # MUSIC：6 套动态配乐（menu/day/night/combat/cg/end）与步进调度
```

## 构建与调试

```bash
node build.mjs            # 构建 → dist/荒岛求生.html（自动 node --check 语法校验）
node build.mjs --watch    # 可选：监听 src/ 改动自动重建
node tests/audit.mjs      # 静态一致性审查（只读扫源码，有不一致则非 0 退出）
node tests/test_v040.mjs  # 全量回归（72 条断言，日志写到系统临时目录 adrift_test_v040.log）
node tests/test_v041.mjs  # v0.41 行为回归（41 条断言，日志写到系统临时目录 adrift_test_v041.log）
node tests/test_v042.mjs  # v0.42 行为回归（30 项断言）
node tests/test_v043.mjs  # v0.43 行为回归（31 项断言，建议连跑 2~3 次确认无随机波动）
```

- 所有 JS 模块共享同一个全局作用域，由 `build.mjs` 里的 `SCRIPTS` 清单**按顺序拼接**进同一个 `<script>`，模块间直接调用函数/常量，不需要 import。
- **新增 JS 文件后必须登记到 `build.mjs` 的 `SCRIPTS` 里**（样式登记到 `STYLES`）。
- 产物始终是单文件 `dist/荒岛求生.html`，可直接在浏览器打开调试，也供 `tools/publish.sh` 上传。

## 版本控制（Git）

工程根目录是一个 Git 仓库（默认分支 `main`），每个版本对应一个注释标签 `vX.Y`（最新 `v0.43`），`dist/荒岛求生.html` 一并入库，切到任意标签都能直接打开那一版的成品。

- 远程仓库：`origin` → `https://github.com/chen6497/adrift.git`（GitHub 私有），本地 `main` 已跟踪 `origin/main`。
- 每轮打完标签后同步远端：`git push --follow-tags`（或 `git push origin main vX`）。

```bash
git status                        # 看哪些文件改了
git log --oneline --decorate      # 看提交历史与标签
git diff                          # 看未提交的改动
git show v0.16 --stat             # 看某一版改了哪些文件
git switch -c fix/xxx v0.16       # 从某一版拉出分支改 bug
git checkout -- <file>            # 丢弃某个文件的未提交改动
```

**每轮迭代的固定流程**：

1. 改 `src/` → `node build.mjs` 构建 → 浏览器自测；
2. 更新 `CHANGELOG.md`（顶部加新版本一节）与 `荒岛求生·游戏百科.md`（并同步飞书）；
3. `git add -A && git commit -m "feat: vX — 一句话说明"`；
4. `git tag -a vX -m "vX — 一句话说明"` 打标签（发版时再 `bash tools/publish.sh`）。

> 提交信息前缀约定：`feat:` 新功能/新内容、`fix:` 修 bug、`art:` 美术/画风调整、`ui:` 界面交互、`docs:` 文档、`chore:` 工程杂项。

## 发布

```bash
bash tools/publish.sh     # 先 build，再 lark-cli apps +deploy 到 app_17mkmzwfq8w 并轮询到 finished
```

## 常见改动落点

| 想加什么 | 改哪里 |
| --- | --- |
| 新物品 | `10-data/items.js` 加条目（图标/名称/属性）→ 采集/掉落处 `give('id')` → 需要的话 `use-item.js` 加使用效果 |
| 新场景物件 | `10-data/objdef.js` 加定义 → `20-world/gen.js` 生成 → `30-render/objects/` 里注册 `OBJ_PAINTERS['t']` → `40-logic/targeting.js` / `actions.js` 写交互 |
| 新配方 / 可放置建筑 | `10-data/recipes.js`（可放置设施 `out` 用 `__` 前缀）→ `40-logic/craft.js` 写选址与落位 → `objdef.js` + painter |
| 新状态/新结局 | `40-logic/update.js` 结算 → `10-data/endings.js` + `40-logic/ending.js` |
| 难度/商店解锁 | `10-data/diffs.js` / `10-data/shop.js` + `50-ui/start-screen.js` |
| 改主角形象/动作 | `30-render/player-sprite.js`（按 `p.gender` 在 `FEMALE_SPRITES` / `MALE_SPRITES` 里取帧，各 73 张；素材在 `src/assets/char-f/` 与 `char-m/`，由 `build.mjs` 内联；开局性别与预览在 `50-ui/start-screen.js`） |
| 新增一个物种 / 物件 | `objdef.js` 加定义 → `gen.js` 的 `DENSITY` 或 `newgame.js` 加生成 → `objects/` 对应文件注册 painter → `actions.js` 写交互结果 →（需要时）`items.js` 加产物与 `endings.js` 加死因 |
| 改资源刷新 CD / 加可再生物件 | `10-data/respawn.js` 的 `RESPAWN_CD` 加 / 改游戏分钟数；采走会消失的物件在 `actions.js` 用 `scheduleRespawn(o)`，采空等待的用 `o.avail = false; o.regrow = G.gm + respawnCd(o.t)` |
| 改风力 / 加庇护所等级 | `10-data/shelters.js` 的 `SHELTERS`（等级、耐久、抗风系数、最低受损风力、完整材料）与 `WIND_DMG_PER_HR`；`40-logic/shelter.js` 的 `rollWind()` 改各天气风力分布；新等级需在 `recipes.js` 加 `__<type>` 配方、`craft.js` 加落位、`objdef.js` + `structures.js` 加 painter |
| 改植物随风摆动 | `30-render/objects/index.js` 的 `WIND_PLANTS` 名单（名单内用 `WIND_STATE.animT`）与 `wsway()` 摆幅缩放；`10-data/shelters.js` 的 `WIND_ANIM_RATE`（0 / 0.62 / 1.0 / 1.5）与 `WIND_ANIM_AMP`（0 / 0.42 / 0.88 / 1.75）；`scene.js` 每帧按 `G.wind` 同步 `WIND_STATE.amp/rate`，无风时 amp=0 全部回正不动 |
| 改武器 / 动物 / 属性成长 | `10-data/combat.js` 的 `WEAPONS`（伤害、出手耗时、暴击倍率）、`WILD_ANIMALS`（野猪/花斑蛇血量、`moves` 三招前摇表、伤害、毒）、`ATTR_DEFS`；`40-logic/combat.js` 的前摇 `animalCombatTick` / 破招 / 招架与 `doExercise()`；`50-ui/attr-panel.js` 属性面板 |
| 改营地设施 / 老秦委托 / Boss / 词条 | `40-logic/camp.js`（原址升级 `SHELTER_UPGRADES`、打磨、营地灯、大晾晒架）、`qin.js`（`QIN_TASKS` 6 份委托与解锁条件）、`boss.js`（`BOSS_DEF` 三招与掉落、`saltFilterTick`）、`10-data/challenges.js`（词条与分数倍率）；新增设施需同步 `objdef.js`、`recipes.js`、`craft.js`、`30-render/objects/camp.js` 和 `build.mjs`（以及测试沙箱 `files` 列表） |
| 改夜间野兽 / 概率 | `10-data/beasts.js` 的 `BEASTS`（权重 / 咬人 / 撞棚 / 精神伤害）与 `BEAST_CHECK_SEC` / `BEAST_START_CHANCE` / `BEAST_NIGHT_START` / `BEAST_NIGHT_END` / `BEAST_FIRE_RADIUS`；`40-logic/beasts.js` 的 `beastTick()`（醒着判定）、`simulateSleepNight()`（关门睡觉模拟）、`beastBitePlayer()`（咬人 / 竹矛减伤 / 接入 `calcAnimalAttack` 暴击与闪避）；`scene.js` 的 `G.beastFx` 画袭击反馈 |
| 加音效 / 改配乐 | `60-audio/audio.js` 的 `SFX_DEFS` 加一个合成配方（振荡器 / 噪声），在触发处调用 `sfx('名字')`；环境音在 `audioFrameUpdate`；`60-audio/music.js` 的 `MUSIC.tracks` 改各曲目音符 / 鼓点 |
| 改背包容量 / 木箱 | `40-logic/state.js` 的 `BAG_CAP`（20）、`40-logic/chest.js` 的 `CHEST_CAP`（30）、`10-data/recipes.js` 的 `chest` 配方；木箱交互与面板在 `50-ui/bag-panel.js`，容量闸门在 `40-logic/actions.js` 的 `actionBagGate()` |
| 改伤害浮字 | `40-logic/state.js` 的 `addFloat()` / `updateFloats()`（时长 / 上浮 / 数量上限），绘制在 `30-render/scene.js` 的 5a 浮动数字段；触发点在 `combat.js` / `beasts.js` / `use-item.js` |
| 改界面样式 | `src/styles/*.css` |

## 生态分区（v0.8 起）

| 区域 | 植物 | 动物 / 资源 |
| --- | --- | --- |
| 潮间带 · 浅滩 | 红树林（气根附生牡蛎） | 石莼、马尾藻、海星、海胆、寄居蟹、牡蛎礁、青蟹/海虾/蛤蜊/搁浅鱼 |
| 沙滩 | 椰子树、露兜树、马鞍藤、海滨莎草、盐地碱蓬 | 海龟与海龟蛋窝、海鸟栖息地（鸟粪/羽毛）、藤壶礁、贝壳、浮木 |
| 草地 | 蒲葵、槟榔树、野香蕉、野木瓜、矮柳、越橘丛 | 草蜥、蝴蝶、独角仙、蚁丘、野花、蝴蝶、蚊虫（傍晚丛林） |
| 丛林 | 榕树、铁木、柚木、竹丛、藤蔓、蕨丛、野蜂巢 | 花斑蛇（可多回合打斗，会咬伤中毒）、野猪（可多回合打猎，推荐带竹矛）、壁虎、蝴蝶、蚁丘、独角仙 |
| 高地 · 岩地 | 冷杉、栎树、桦树、越橘、苔藓、地衣 | 草蜥、壁虎、岩石与燧石 |

- 引火物优先级：干草 → 棕榈叶 → 树枝 → 火绒（苔藓/地衣）→ 桦树皮 → 松针 → 海鸟羽毛。
- 肥料：收获作物时自动消耗 1 份鸟粪（优先）或海藻，多收 1 份。
- 鱼饵：抓鱼时自动消耗 1 份（海星/独角仙/蚂蚁/草蜥），必中且多抓 1 条。
- 中毒：被花斑蛇咬伤后持续掉血，嚼一份清热草可解；野猪可把人撞死（新结局：蛇毒发作 / 死于野兽）。

## 约定

- 零外部依赖、原生 JS、全部内联进单文件；不引入框架和构建工具。
- 每轮改动遵循：改 `src/` → `node build.mjs` → 自测（控制台 0 报错 + 关键回归）→ 更新 `CHANGELOG.md` / 百科 → `git commit` + `git tag vX` →（要发在线版时）`bash tools/publish.sh`。