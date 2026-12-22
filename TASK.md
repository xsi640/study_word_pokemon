# 单词宝可梦：美术与课程整合任务交接

更新时间：2026-12-22

## 最新交接（优先阅读）：第二至第八章主线、道馆与最终 Boss 完成（2026-12-22）

> 用户要求“把其他章节做完，并行进行，在 TASK.md 中记录开发状态”。本轮在保留第一章与现有战斗/存档规则的前提下，将第二至第八章从“仅世界入口与副本”补齐为可玩主线：每章包含城市、道馆（3 名训练家 + 馆主）、章节副本（守关 Boss + 祭坛）与徽章链，第八章增加最终 Boss 与通关结局。

### 已完成状态

- **章节数据**：新增 `src/game/data/chapter-mainline.ts`，定义第二至第八章的 `CHAPTER_MAINLINES`、`MAINLINE_BADGES`（灰色/蓝色/橙色/彩虹/粉红/赤红/深红/冠军 8 枚徽章）、`LEGACY_BADGE_ALIASES`（旧徽章中文名迁移）及章节查询辅助函数。
- **地图生成**：`src/game/data/mainline/blueprints/` 与 `compiler.ts` 为第二至第八章每章生成 9 张地图（共 63 张新地图：城市、宝可梦中心、友好商店、道馆、两条道路、副本入口、副本深处、副本核心），并在 `src/game/data/maps.ts` 合并：
  - 城市地图含宝可梦中心护士、友好商店、星界向导、居民与可见野生宝可梦，第 2–7 章另有火箭队剧情 NPC；编译器会在缺少设施 NPC 时按建筑门口补齐护士/店员，并自动生成宝可梦中心与友好商店内景及往返传送门；城市东侧副本入口需先击败本章馆主（`requireFlag = leaderFlag`）。
  - 道馆地图含 3 名道馆训练家（第八章为 3 名精英训练家）与馆主；馆主需按徽章链满足 `requiredBadges` 与训练家 `requireFlags`。
  - 章节副本含守关 Boss（击败后设置 Boss flag 并解封祭坛）与 Boss 后祭坛定点宝可梦；第八章副本 Boss「守关者·星冕」位于 `world-champion-dungeon`，配置 `finalBattle: true`。
- **章节/世界状态**：`src/game/data/chapters.ts`、`src/game/data/vocabulary.ts` 将第二至第八章状态改为 `playable`，世界定义由 `CHAPTER_MAINLINES` 生成，城市/道馆/副本均挂接对应章节整册 `[1..10]` 词池，并生成 8 个星界世界入口。
- **副本入口与返回**：`src/game/data/maps.ts` 为第二至第八章城市放置东侧副本入口（馆主徽章门禁）与洞窟道具，并在章节副本核心补齐返回城市的传送门。
- **探索与战斗接入**：
  - `src/game/scenes/WorldScene.ts`：道馆馆主使用 `gym` 模式，章节副本 Boss 使用 `boss` 模式，训练家/火箭队/最终 Boss 分别传入正确的 `badgeId`、`requireFlags`、`flagsOnWin` 与 `finalBattle` 快照；护士治疗记录 `lastCenter`。
  - `src/game/scenes/BattleScene.ts`：`finishWin` 支持章节徽章、`flagsOnWin` 与最终 Boss；道馆胜利提示使用徽章中文名；击败最终 Boss 时写入 `gameCleared` 与 `endingPending`，并显示“关都冠军诞生！”通关结局。
  - `src/game/core/game-state.ts`：读取存档与战斗快照时把旧徽章中文名归一化为新徽章 ID，兼容旧存档。
  - `src/game/types.ts`、`src/game/ui/ui-manager.ts`：地图面板显示“后续章节 · 关都道馆之旅”状态卡片（已开放/已通关），第二至第八章地图的标题、当前章节路线、区域横幅与提示文案按当前章节动态展示；结局弹窗按 `gameCleared`、章节徽章与下一章动态生成文案。
- **音频与测试**：`src/game/core/audio-tracks.ts` 将 7 张道馆地图映射为 `gym` 音乐（城市地图保持 `route`，避免破坏既有音乐断言）；`test/smoke.mjs` 在既有冒烟测试中补充第二至第八章配置校验（地图存在性、徽章链、训练家/馆主/Boss flag、终点入口门禁、词池、最终 Boss `finalBattle` 与 8 枚徽章/别名），并更新地图顺序、音乐映射、章节状态与 HUD 断言。
- **文档**：同步更新 `README.md`、`docs/game-design.md` 的章节状态表、可玩范围、星界传送、主线结构、Boss/副本与已知边界描述。

### 验证记录

- `npm run build` 通过（仅有既有 Vite 主包体积提示）。
- `BASE_URL=http://127.0.0.1:5191 npm run test:e2e` 通过：输出 `OK: mainline gates, layered grass walk, typed answers, visible wild spawns, pokeball-only catch, trainer team battles, party XP, city center/mart facilities, Center coin training and free healing, controlled world-map travel, map-scene music, music/SFX settings, settings/overlay stack, multi-textbook selection with main-textbook priority, no-audio question and dex degradation, textbook-isolated multi-player saves, save migration/backup recovery, Mt. Moon dungeon boss, rare encounters, Mewtwo altar catch and persistence`，包含本轮新增的第二至第八章配置/门禁/词池/最终 Boss 校验。
- `BASE_URL=http://127.0.0.1:5191 npm run test:chapters` 通过：逐章驱动第二至第八章馆主前置拒绝、道馆战快照、胜利后徽章/馆主 flag/endingPending、徽章结局弹窗与 `endingPending` 清理；第八章额外验证最终 Boss 快照（boss 模式、`finalBattle`、4 只宝可梦、守关 Boss）、`gameCleared` 与“关都冠军诞生！”通关结局。
- `node --check test/smoke.mjs`、`node --check test/chapters.mjs` 通过。

### 边界与风险

- 第二至第八章复用现有战斗、答题、存档与探索框架；自动化已覆盖章节配置/门禁/词池/最终 Boss 标记、既有冒烟流程，以及逐章馆主门禁、道馆战、徽章结局与第八章最终 Boss 通关结局；但未逐章对全部剧情 NPC、副本路径与画面观感做完整人工通关验收，章节内具体坐标与对话观感仍建议实机抽查。
- 章节之间没有陆路道路，需要通过星界传送往返；城市、道馆与副本在同一章内通过地图出入口连接。
- 第八章首次击败冠军青绿获得冠军徽章时先显示第八章完成结局，随后击败最终 Boss 守关者·星冕再显示“关都冠军诞生！”通关结局；这是当前实现行为。
- 本轮改动文件：`src/game/data/chapter-mainline.ts`（新增）、`src/game/data/mainline/`（新增编译器、schema、helpers、validate 与第二至第八章蓝图）、`src/game/data/maps.ts`、`src/game/data/chapters.ts`、`src/game/data/vocabulary.ts`、`src/game/core/audio-tracks.ts`、`src/game/core/game-state.ts`、`src/game/types.ts`、`src/game/scenes/WorldScene.ts`、`src/game/scenes/BattleScene.ts`、`src/game/ui/ui-manager.ts`、`test/smoke.mjs`、`test/chapters.mjs`（新增）、`package.json`、`README.md`、`docs/game-design.md`、`TASK.md`；未执行提交、推送或新建分支。

## 上一轮交接：4 位主角独立背面 Q 版立绘接入探索（2026-12-21）

> 用户已生成小智、小霞、小遥、小悠 4 位主角的背面原图，要求处理后接入游戏。本轮未再生成任何人物图，只将现有 4 张原图处理为 `public/q-portraits-back/` 下的 640×800 透明 PNG，并接入探索角色向上待机/行走帧；未提交、未推送。

### 已完成状态

- 背面立绘资源：
  - 新增 `public/q-portraits-back/trainer_red.png`、`trainer_misty.png`、`trainer_may.png`、`trainer_brendan.png`，均为 640×800 RGBA 透明 PNG，角色与正面立绘基线对齐；原图保留在 `docs/q-character-concepts/`（用户生成素材）。
  - 映射：`hero_red` → `trainer_red_back`；`hero_may` → `trainer_may_back`；`hero_brendan` → `trainer_brendan_back`；`npc_misty`、`npc_girl` → `trainer_misty_back`，共 5 套探索图集使用背面 Q 版立绘。
- `src/game/art/trainer-art.ts`：新增 `TRAINER_BACK_PORTRAIT_KEYS`、`TrainerBackPortraitKey`、`backPortraitUrl()`、`trainerBackPortraitTextureKey()`、`ensureTrainerBackPortraits()`；正面 14 张立绘逻辑保持不变。
- `src/game/scenes/PreloadScene.ts`：预加载阶段追加上述 4 张背面立绘，纹理 key 为 `trainer_*_back`。
- `src/game/art/character-art.ts`：
  - 帧 1（向上待机）与帧 5/6（向上行走）在对应背面立绘存在时，改用 `trainer_*_back` 作为源图，并沿用连续网格背向步态形变驱动抬脚、迈步、摆臂、肩部摆动与躯干起伏。
  - 其余 10 套 NPC 图集背面继续使用 `chibi-art.ts` 程序化背面视图。
  - 正面立绘缺失时整套图集回退到程序化绘制；仅背面立绘缺失时，5 套主角/小霞系图集的背面帧回退到程序化背面，正面与其他方向仍使用 Q 版正面立绘。
  - `texture.customData` 新增 `backSourcePortrait` 与 `usesQBackPortrait`，保留原 `sourcePortrait`、`usesQPortrait`。
- `test/smoke.mjs`：
  - 断言 4 张背面纹理按 `trainer_*_back` 加载为 640×800 `IMG` 并实际发出请求。
  - 断言恰好 5 套图集 `usesQBackPortrait=true`、其余 10 套为程序化背面；Q 版背面帧 1/5/6 与程序化背面参考图可见像素差异 ≥50%，程序化背面差异 ≤0.2%。
  - 新增“正面与背面同时缺失”和“仅背面缺失”两组拦截加载测试，校验分层回退正确。
  - 保留 15 套图集 9 帧边界、不透明像素、步态差异、正背差异与运行时向上帧 5/6 断言。
- 文档：同步更新 `README.md`、`docs/game-design.md` 中 4 位主角背面立绘来源、5 套 Q 版背面图集与分层回退说明。

### 验证记录

- `npm run build` 通过，仅有既有 Vite 主包 chunk 大于 500 kB 的提示。
- `$env:BASE_URL='http://127.0.0.1:5240'; npm run test:e2e` 通过，覆盖 4 张背面立绘加载、5 套 Q 版背面图集、10 套程序化背面及两组分层回退测试。
- 运行时检查：正面立绘请求 14 张、背面立绘请求恰好 4 张；页面控制台与 `pageerror` 均为空；Q 版背面与程序化参考差异 77.63%–97.37%，程序化背面 0%–0.01%；步态差异均 ≥9.09%，正背差异均 ≥64.37%。
- 实机探索截图（4 位主角新建档案进入真新镇，均长按 `ArrowUp` 截取，截取时 `facing=up`、正在播放帧 5/6、无弹窗/对话、无页面报错）：
  - 2×2 总览：`docs/screenshots/q-back-exploration.png`
  - 单张：`docs/screenshots/q-back-exploration/red.png`、`misty.png`、`may.png`、`brendan.png`
  - 透明棋盘格立绘预览：`docs/screenshots/q-back-portraits-preview.png`

### 边界与风险

- 仅小智、小霞、小遥、小悠 4 位主角拥有独立背面立绘；其余 10 套 NPC 背面仍为程序化绘制，与 Q 版静态立绘风格存在差异。
- 左侧与右侧仍使用正面立绘的网格步态近似，尚无独立绘制的侧面多视角素材。
- 自动测试与像素统计无法替代人工审美验收；截图已尽量选取真新镇开阔路面展示背面行走，最终观感仍需用户查看截图或浏览器实机确认。
- 本轮改动文件：`public/q-portraits-back/*`、`src/game/art/trainer-art.ts`、`src/game/art/character-art.ts`、`src/game/scenes/PreloadScene.ts`、`test/smoke.mjs`、`README.md`、`docs/game-design.md`、`TASK.md` 及上述截图；未回滚或修改无关改动，未执行提交、推送或新建分支。

## 上一轮交接：向上行走切换为背向 Q 版视图（2026-12-21，已由顶部方案转为独立背面立绘）

> 用户反馈“向上走时，应该背过去”。本轮将探索角色向上待机与向上行走帧改为真正的背向 Q 版视图，不露脸，同时保留迈步与摆臂动作；仅处理 `up` 方向，未提交、未推送。

### 已完成状态

- `src/game/art/character-art.ts`：
  - 在九帧顺序（0/1/2 待机，3/4 下走、5/6 上走、7/8 左走）与 `1152×192` 图集尺寸不变的前提下，帧 1（向上待机）与帧 5/6（向上行走）改为调用 `drawChibiSprite(..., 'back', pose)` 绘制背向 Q 版视图，不再使用正面立绘网格形变。
  - 帧 0/3/4/7/8 仍使用正面 Q 版立绘与连续网格步态形变，帧 2 保持左侧立绘；其他方向的既有行走效果不变。
  - 静态 Q 版立绘缺失或加载失败时，整张图集仍回退到程序化 `drawChibiSprite()` 绘制，背向帧同样走该回退路径。
- `src/game/scenes/PreloadScene.ts`：无需改动；现有 `up` 动画已交替播放帧 `[5, 6]`，`WorldScene` 向上停步时已设置待机帧 `1`。
- `test/smoke.mjs`：
  - 对 15 套角色图集逐帧校验：帧 1/5/6 与 `drawChibiSprite(..., 'back', 'idle'/'stepA'/'stepB')` 参考图可见像素差异 ≤0.2%，帧 0（正面）与帧 1（背面）可见像素差异 ≥60%，防止背向帧退回正面形变。
  - 新增运行时向上长按测试：从真新镇 `(12,10)` 长按 `ArrowUp` 至少移动 3 格，断言实际交替播放帧 5/6；松键后停在背向待机帧 1。
  - 保留原有 15 套图集尺寸、来源、逐帧边界、不透明像素与步态差异 ≥9% 断言，以及右侧长按交替播放 7/8 的测试。
- 文档：同步更新 `README.md` 与 `docs/game-design.md` 中探索角色背向视图说明；上一轮交接中“无独立背面”的描述已由本节修正。

### 验证记录

- `npm run build` 通过，仅有既有 Vite 主包 chunk 大于 500 kB 的提示。
- `$env:BASE_URL='http://127.0.0.1:5240'; npm run test:e2e` 通过，覆盖图集背向像素校验与运行时向上帧 5/6、停步帧 1 校验。
- 逐角色测量 15 套图集：背向帧与参考图仅 0–1 像素差异，正面帧 0 与背面帧 1 可见像素差异 80.66%–95.99%，背向行走帧 5/6 差异 6.89%–11.25%，全部 9 帧无裁切。
- 探索场景向上行走截图：`docs/screenshots/upward-walk.png`。

### 边界与风险

- 背向视图由 `chibi-art.ts` 程序化绘制，风格与正面 Q 版静态立绘略有差异；自动测试只能验证确实切换为背向且保持步态，最终观感仍需用户在浏览器中确认。
- 左侧与右侧仍使用正面立绘的网格步态近似，尚无独立绘制的侧面多视角素材。
- 本轮改动文件：`src/game/art/character-art.ts`、`test/smoke.mjs`、`README.md`、`docs/game-design.md`、`TASK.md` 及截图 `docs/screenshots/upward-walk.png`；未回滚或修改上一轮音乐与步态改动，未执行提交、推送或新建分支。

## 上一轮交接：探索角色迈步与摆臂行走动画（2026-12-21，背面描述已被顶部方案修正）

> 用户反馈探索移动时人物像“移动的纸片”，要求行走时有真正走动效果。本轮在不引入新素材和依赖的前提下，将 15 个探索角色 key 的九帧图集从整张立绘平移/旋转/缩放，升级为基于 Q 版立绘的连续网格步态形变；未提交、未推送。

### 已完成状态

- `src/game/art/character-art.ts`：
  - 保留 14 张 640×800 Q 版立绘来源、15 个角色 key 映射、`1152×192` 图集、9 帧顺序（0/1/2 待机，3/4 下走、5/6 上走、7/8 左走）与程序化回退路径，图集尺寸和 `WorldScene` 调用方式不变。
  - 行走帧改用 5×8 连续网格顶点变形（2 倍超采样 + 三角形纹理映射）：分别为正面、背面、左侧配置身体起伏、躯干摆动、头部反向轻摆/侧倾、前倾、肩部摆动、抬脚/迈步、摆臂与手臂外展幅度；待机帧保留原立绘，行走帧不再是对整张立绘做统一位移、旋转或缩放。
  - 当时仍以正面立绘为基底做方向近似，没有独立绘制的背面/侧面立绘；后续已由顶部交接改为向上使用程序化背向视图，左右仍为正面立绘近似。静态立绘缺失或加载失败时仍回退到 `drawChibiSprite()` 程序化图集。
- `src/game/scenes/PreloadScene.ts`：`down`/`up`/`left` 三个行走动画改为直接交替两张步态帧（`[3,4]`、`[5,6]`、`[7,8]`），`frameRate: 12`，长按连续移动时持续迈步，松键后由 `WorldScene` 回到待机帧。
- `test/smoke.mjs`：
  - 在原有 15 套图集尺寸/来源/逐帧边界/不透明像素断言之外，新增下半身最佳平移补偿后像素差异断言（每对步态帧 ≥9%），防止退化为整张纸片平移。
  - 长按移动测试新增运行时帧采样，断言右侧移动期间实际交替播放步态帧 7/8，且跨格不停止动画、松键后停止。
- 文档：同步更新 `README.md` 与 `docs/game-design.md` 中的探索角色九帧生成和动画说明。

### 验证记录

- `npm run build` 通过，仅有既有 Vite 主包 chunk 大于 500 kB 的提示。
- `$env:BASE_URL='http://127.0.0.1:5240'; npm run test:e2e` 通过，覆盖原有全部冒烟流程及新增步态差异与运行时交替帧断言。
- 额外逐帧检查 15 个角色图集：9 帧均在 128×192 边界内无裁切；3/4、5/6、7/8 在下半身平移补偿后差异均超过测试阈值 9%，待机帧结构不变。
- 本轮临时检查脚本已清理。

### 边界与风险

- 自动测试和像素/轮廓检查只能验证形变幅度、无裁切和运行时帧交替，不能代替人工审美验收；最终行走观感仍需用户在浏览器中长按方向键确认。
- 当前方向差异来自对同一张正面 Q 版立绘的网格步态形变和轻微倾斜，不是独立绘制的背面/侧面多视角动画；若后续需要真正四向转身与侧面轮廓，需补充多视角素材。
- 本轮改动文件：`src/game/art/character-art.ts`、`src/game/scenes/PreloadScene.ts`、`test/smoke.mjs`、`README.md`、`docs/game-design.md`、`TASK.md`；未触碰上一轮音乐改动和其他无关未跟踪文件，未执行提交、推送或新建分支。

## 上一轮交接：现成欢快背景音乐替换（2026-12-21）

> 用户希望背景音乐更欢快，并明确允许直接使用现成背景音乐。本轮将上一轮的原创 Web Audio 合成配乐替换为 13 首 Kevin MacLeod（incompetech.com）现成授权曲目（CC BY 4.0），继续保持本地离线打包、26 种音效实时合成、探索与战斗按场景切换，以及朗读压低和隐藏暂停。未提交、未推送。

### 已完成状态

- `public/audio/music/`：新增 13 首现成 MP3（约 61 MB），覆盖标题、城镇、道路、森林、洞窟、室内、道馆、野生/训练家/火箭队/道馆/Boss 战斗与收服检定；文件内容未二次剪辑，仅统一为 kebab-case 文件名。
- `src/game/core/audio-tracks.ts`：改为现成曲目元数据与许可定义；导出 `MUSIC_LICENSE`、`TRACKS`、`musicTrackForMap()`、`musicTrackForBattle()`，每首记录曲名、文件、BPM、时长、氛围、说明与单曲增益；保留标题 `Life of Riley`、城镇 `Happy Alley`、道路 `Carefree`、森林 `Enchanted Valley`、洞窟 `Dreamy Flashback`、室内 `Cheery Monday`、道馆 `Glitter Blast`、五种战斗模式与收服 `Fluffing a Duck` 的独立映射。
- `src/game/core/audio-manager.ts`：移除旧合成配乐调度与残留音色代码；改为按需创建 `HTMLAudioElement` + `MediaElementAudioSourceNode` + 独立 `GainNode`，接入原有 `master` 总线和压缩器，支持循环播放、曲目切换、关闭后暂停与重新开启继续播放、标签页隐藏暂停/返回恢复，以及朗读时压低音乐；保留全部 26 个 Web Audio 合成音效、环境音与独立音效总线。
- `src/game/ui/ui-manager.ts`、`src/styles.css`：设置页更新为现成授权音乐说明，新增 `#music-credits` 署名区块，展示 Kevin MacLeod、incompetech.com、CC BY 4.0、曲库与许可链接及 13 首曲名。
- `test/smoke.mjs`：删除旧合成曲谱结构断言，改为校验 13 首曲目元数据、唯一曲名与文件名、许可字段、本地 MP3 存在且非空；运行时依次切换 13 首曲目并验证最终 `town` 播放且 `AudioContext` 为 `running`；设置页测试校验署名文本与许可链接、关闭音乐后暂停与重新开启后恢复；保留 26 个音效、地图与五种战斗模式映射及战斗/收服切换断言。
- 文档：重写 `docs/audio-design.md`（来源许可、13 首曲目表、选曲思路、播放架构、26 种音效与验证边界），同步更新 `README.md` 与 `docs/game-design.md`。

### 验证记录

- `npm run build` 通过，仅有既有 Vite 主包 chunk 大于 500 kB 的提示。
- `$env:BASE_URL='http://127.0.0.1:5240'; npm run test:e2e` 通过，覆盖完整既有冒烟流程及本轮音乐、署名、静音暂停/恢复与音效断言；测试服务已停止。
- `git diff --check` 无空白错误，仅有 LF/CRLF 转换提示。

### 边界与风险

- 自动测试只能验证素材存在、元数据、许可字段、场景映射、播放状态与设置交互，无法替代人耳试听；13 首曲目的实际听感、音量平衡和场景契合度仍需在浏览器中确认。
- 本轮改动文件：`README.md`、`TASK.md`、`docs/game-design.md`、`docs/audio-design.md`（新增）、`public/audio/music/*.mp3`（新增）、`src/game/core/audio-manager.ts`、`src/game/core/audio-tracks.ts`、`src/game/scenes/BattleScene.ts`、`src/game/ui/ui-manager.ts`、`src/styles.css`、`test/smoke.mjs`；未触碰无关未跟踪文件，未执行提交、推送或新建分支。

## 上一轮交接：电影化 RPG 配乐与音效升级（2026-12-21，已被顶部现成音乐方案取代）

> 用户反馈现有背景乐“不够好听”，要求参考《博德之门 3》《光与影：33 号远征队》《巫师 3》等世界级 RPG 的配乐方向，探索与战斗音乐要明确区分，音效同步升级。本轮仍坚持原创 Web Audio 合成与离线运行，不引入参考作品旋律、采样或版权音频，不新增依赖。未提交、未推送。
>
> 历史说明：该轮的合成配乐已被顶部现成授权曲目方案替换；合成音效、环境音与场景映射继续保留，下方验证记录仅对应当时状态。

### 已完成状态

- `src/game/core/audio-tracks.ts`：重写为 13 首原创曲目（`title`、`town`、`route`、`forest`、`cave`、`indoor`、`gym`、`battle`、`battle-trainer`、`battle-rocket`、`battle-gym`、`battle-boss`、`catch`），每首 16 小节 × 256 步、四声部均有事件且 BPM 互不重复；主奏覆盖弦乐、圆号、铜管、合唱、长笛、竖琴、鲁特琴、钢琴、钟音，增加 6 种混响空间；`musicTrackForBattle()` 按野外/训练家/火箭队/道馆/Boss 五种模式区分战斗曲目。
- `src/game/scenes/BattleScene.ts`：战斗按 `snapshot.mode` 选择对应曲目；恢复未完成收服进度、投球与进入收服流程切换到 `catch`；收服失败或进度重置恢复对应模式基础战斗曲；返回探索后由 `WorldScene` 恢复地图曲目。
- `src/game/core/audio-manager.ts`：重写弦乐/圆号/铜管/合唱/拨弦/键盘/低音/管弦鼓组合成；鼓组改为定音鼓、大鼓、皮革鼓、手鼓、镲、木梆、铃鼓、小钹与扫频过渡；26 个既有音效 ID 全部保留并改为木质、拨弦、皮革鼓、弓弦、铜管、合唱、竖琴、镲与风声质感；新增按空间缓存的程序化卷积混响，保留交叉淡入与旧节点清理。
- `test/smoke.mjs`：断言 13 首曲目、256 步、16 小节、四声部事件、BPM 与配器多样性、五种战斗模式映射；运行时依次播放 13 首曲目与 26 个音效，验证野外/训练家/Boss 战曲目、收服切入 `catch`、收服失败恢复 `battle`、成功后保持 `catch`、返回探索恢复 `route`。
- 文档：新增 `docs/audio-design.md`（原创边界、参考来源、13 首曲目表、配器与混响、26 个音效方向、验证与听感限制），同步更新 `docs/game-design.md` 与 `README.md`。

### 验证记录

- `npm run build` 通过，仅有既有 Vite 主包 chunk 大于 500 kB 的警告。
- `BASE_URL=http://127.0.0.1:5234 npm run test:e2e` 通过，覆盖全部既有冒烟流程及新增音乐/音效断言。
- `git diff --check` 无空白错误，仅有 LF/CRLF 转换提示。

### 边界与风险

- 自动测试只能验证曲目结构、场景映射、播放切换与运行稳定性；CLI 环境无法实际试听，最终听感是否“接近商业 RPG 水准”需用户在浏览器中确认，后续可根据反馈继续调整旋律、配器与混音。
- 本轮改动文件：`README.md`、`docs/game-design.md`、`docs/audio-design.md`（新增）、`src/game/core/audio-manager.ts`、`src/game/core/audio-tracks.ts`、`src/game/scenes/BattleScene.ts`、`test/smoke.mjs`；未触碰无关未跟踪文件，未执行提交、推送或新建分支。

## 上一轮交接：战斗与收服单词自动朗读修复（2026-12-21）

> 用户反馈“单词战斗时，现在没有播放单词读音了，这个不能去掉！”。本轮恢复训练家战斗与收服检定的单词自动发音，并保留 Q 版训练家探索场景改动；未提交、未推送。下方 2026-12-17 历史记录中的“无本地音频不显示入口 / 不使用系统语音合成”描述已被本轮策略取代。

### 已完成状态

- 新增 `src/game/core/pronunciation.ts`：统一提供 `speechTextFor()`、`pronunciationFileFor()`、`localPronunciationFileFor()`、`hasSystemSpeech()` 与 `canSpeakWord()`。旧外研社词条仍按词条 ID 命中 `public/audio/words/` 本地音频；其他教材词条按规范化词形复用旧外研社同词形音频，未覆盖时使用浏览器 `SpeechSynthesis` 系统英文语音。
- `src/game/core/quiz-engine.ts`：听音题优先选择有本地音频的候选；只要题目池中至少一个词具备本地音频或系统语音接口，就保持听音题，不再因 english58.com 教材无本地音频而直接降级。
- `src/game/ui/ui-manager.ts`：删除重复发音工具并接入统一模块；新增英文系统语音选择、异步 voices 等待、背景音乐压低、错误处理与定时器/事件清理。训练家战斗（`battle`）与收服检定（`catch`）题目进入后自动朗读当前单词，听音题同样自动朗读；提交答案后在反馈区自动回放，题目喇叭、学习面板和图鉴均按实际可发音能力显示。
- `test/smoke.mjs`：新增假 `SpeechSynthesis` 与假 `Audio` 断言，覆盖新教材词条的听音题保持、战斗首次自动朗读及反馈回放、收服题优先复用旧本地音频、系统语音接口缺失时听音题降级为看中文写英文、以及完全无发音能力时隐藏入口且不弹失败 toast。
- `README.md`、`docs/game-design.md` 已同步本地音频优先、同词形复用、系统英文语音、战斗/收服自动朗读与真实降级条件。
- Q 版训练家探索改动保持不变：14 张静态立绘、15 套探索图集与真新镇 / 1 号道路 / 常磐森林探索截图仍在工作区；截图位于 `docs/screenshots/q-trainer-scenes/08-exploration-pallet.png`、`09-exploration-route1.png`、`10-exploration-forest.png`，`docs/screenshots/world.png` 同步为探索画面。

### 验证记录

- `npm run build` 通过，仅有既有 Vite 主包 chunk 大于 500 kB 的警告。
- `BASE_URL=http://127.0.0.1:5234 npm run test:e2e` 通过，包含战斗/收服自动朗读与反馈回放、本地音频同词形复用、系统语音回退、无发音能力静默降级及原有全部冒烟流程。

### 边界与风险

- 系统英文语音依赖浏览器与操作系统提供的 `SpeechSynthesis` 声音；若接口存在但没有可用英文声音，可能提示朗读失败。旧外研社词条及可复用同词形的本地音频不受此影响。
- 本轮未修改或回滚 Q 版训练家相关未提交改动、既有未跟踪文件与无关模块；未执行提交、推送或新建分支。

## 上一轮交接：Q 版训练家立绘接入探索场景（2026-12-21）

> 当前游戏方案采用以宝可梦官方角色立绘为基底生成的 Q 版静态立绘。2026-12-18 的 `qstyle` A/B/C/D 程序化候选已被用户否定，未接入游戏；下方保留为历史记录。
> 2026-12-21 本轮未执行提交或推送，改动仅在工作区等待用户确认。

### 已完成状态

- `public/q-portraits/` 现有 14 张透明 640×800 Q 版训练家静态立绘：提交 `d6ce840` 的 12 张，加上本轮新增的 `trainer_clerk.png`、`trainer_man.png`。`trainer-art.ts` 的 `TRAINER_PORTRAIT_KEYS` 已扩至 14，`PreloadScene.preload()` 通过 `ensureTrainerPortraits()` 全量加载，选角卡、继续游戏档案头像与战斗训练家立绘继续复用。
- `src/game/art/trainer-art.ts` 提供 `ensureTrainerPortraitFallbacks()`；`PreloadScene.create()` 在静态图加载失败、纹理缺失时注册 640×800 程序化 Canvas 回退纹理，保留原 `chibi-art.ts` 绘制与尺寸兼容。
- `src/game/art/character-art.ts` 将 15 个探索角色 key 映射到 14 张 Q 版立绘（`CHARACTER_PORTRAIT_BY_KEY`，其中 `npc_girl` 复用 `trainer_misty`）；读取已加载 IMG 立绘的透明包围盒，归一化到 128×192 单帧，并用轻量位移、旋转、缩放与上下浮动生成 9 帧探索图集。保留原纹理 key、1152×192 图集尺寸、`y=172` 基线与 `WorldScene` 调用方式；`texture.customData` 记录 `sourcePortrait` 与 `usesQPortrait`。静态立绘缺失或加载失败时回退到原 `drawChibiSprite()` 程序化图集。
- `src/game/scenes/PreloadScene.ts` 在 `preload()` 加载 14 张 Q 版立绘，在 `create()` 生成探索图集并注册训练家立绘回退。
- `test/smoke.mjs` 新增断言：14 张 `trainer_*` 资源请求 `/q-portraits/<key>.png` 并加载为 640×800 `<img>`；选角卡 4 张 `.hero-portrait` 指向静态立绘；15 套探索图集均标记 `usesQPortrait=true` 且记录正确 `sourcePortrait`，逐帧尺寸/边界/不透明像素有效；`WorldScene` 玩家与 NPC 使用 Q 版纹理；拦截全部 `/q-portraits/*.png` 时训练家立绘与探索图集均回退到程序化 Canvas。
- `README.md`、`docs/game-design.md` 已同步 14 张立绘、15 个探索角色映射、探索图集生成方式与失败回退，以及个人非公开使用说明。
- 新增探索截图（1280×720）：`docs/screenshots/q-trainer-scenes/08-exploration-pallet.png`（真新镇，玩家、妈妈、大木博士）、`docs/screenshots/q-trainer-scenes/09-exploration-route1.png`（1 号道路，玩家、小茂、短裤小子与野生宝可梦）、`docs/screenshots/q-trainer-scenes/10-exploration-forest.png`（常磐森林，玩家、5 个 NPC 与野生宝可梦）；`docs/screenshots/world.png` 已更新为真新镇探索画面。

### 验证记录

- `npm run build` 通过，仅保留既有 Vite 主包 chunk 大于 500 kB 的警告。
- `BASE_URL=http://127.0.0.1:5232 npm run test:e2e` 通过，覆盖原有全部冒烟流程与上述新增 Q 版探索图集、纹理来源和回退断言。
- 截图脚本经真实新游戏流程进入探索场景后捕获：3 张探索截图均为 1280×720；玩家纹理为 `hero_red`→`sourcePortrait=trainer_red` 且 `usesQPortrait=true`，真新镇、1 号道路、常磐森林的 NPC 分别使用对应 Q 版纹理；截图时无控制台错误、页面错误、对话、题目、弹窗或区域横幅，玩家位于视口内。临时截图脚本已清理。
- 当前执行模型不能读取图片做人工审美判断：尺寸、资源加载、DOM、渲染纹理与交互已验证，最终 Q 版探索观感仍需用户查看截图或实机确认，不能将自动检查视为人工视觉验收。

### 边界与风险

- 探索角色的 9 帧画面来自同一张正面 Q 版立绘经轻量位移、旋转、缩放与浮动，不是独立绘制的背面/侧面或逐帧行走动画；若用户对方向变化或步态观感有要求，需要另行制作多视角资源。
- `src/game/art/qstyle/` 保留为未接入的实验代码，不要接入或删除；其中 A/B/C/D 方案已被用户否定。
- 新立绘以宝可梦官方角色立绘为基底生成，仅适合个人非公开使用；来源图位于未跟踪的 `searched-images/`。
- 工作区中的 `.serena/`、`.workbuddy/`、`searched-images/`、`docs/character-styles-preview.miora`、根目录中文 `.miora` 及 `test/_*` 为既有未跟踪文件，不要清理、覆盖或提交。
- 除非用户明确要求，否则不要执行提交、推送或新建分支。

## 历史交接（2026-12-18，已被上方 2026-12-21 收尾取代）：Q 版人物方案演进

> 本节保留 2026-12-18 的方案演进与当时验证记录；当前状态以上方 2026-12-21 交接为准。
> `src/game/art/qstyle/` 仍是不接入游戏的实验代码。2026-12-18 曾按用户要求提交推送；2026-12-21 本轮未提交。

### 本轮进展（2026-12-18）：Q 版主角立绘已接入训练家头像与战斗纹理

- 用户否定程序化 A/B/C/D 候选图与新生成的通用训练家概念图，要求以宝可梦**主角官方立绘**为基底转 Q 版并接入游戏看到效果。
- 最终以赤红/小智等官方角色图为基底，用图像生成转出 16 张 Q 版概念图，放于 `docs/q-character-concepts/`（赤红正面/奔跑、小遥、小霞、小刚、大木博士、小茂、妈妈、护士乔伊、武藏、小次郎、布兰登、捕虫少年、店员、短裤小子、路人男性）。
- 已处理 12 张为透明背景 640×800 立绘：`public/q-portraits/trainer_*.png`（浏览器 Canvas 边缘 flood-fill 抠背景 + 裁切缩放）。概念图原文件保留在 `docs/q-character-concepts/`。
- **代码改动（最小）**：
  - `src/game/art/trainer-art.ts`：`trainerPortraitDataUri` 改为返回新立绘 URL；`ensureTrainerPortraits` 改为在 preload 阶段用 `scene.load.image` 按原 12 个 `trainer_*` 纹理 key 加载新图；保留 `createFallbackPortraitCanvas` 作为程序化回退。
  - `src/game/scenes/PreloadScene.ts`：`ensureTrainerPortraits(this)` 从 `create()` 移到 `preload()`。
  - 12 个纹理 key、640×800 尺寸、UI `<img src>` 用法与战斗场景 `this.add.image(key)` 调用方式均保持不变。
- **验证**：`tsc -b` 与 Vite 生产构建通过（仅既有 chunk 警告；`dist/` 清空受环境 safe-delete 拦截，改用 `--outDir dist-check --emptyOutDir false` 验证后移入被忽略的 `dist/_buildverify/`）；`BASE_URL=http://127.0.0.1:5199 npm run test:e2e` 全通过；无头浏览器确认选角页 4 张新头像（小智/小霞/小遥/小悠）均 640×800 加载成功且视觉正确，Phaser `trainer_*` 纹理来源为 IMG（新图，像素含红帽/肤色），控制台错误 0。
- **范围边界**：本次只替换训练家立绘（选角卡、继续游戏头像、战斗训练家立绘）；**地图行走角色仍是旧程序化 Q 版图集**（`chibi-art.ts`/`character-art.ts`），因为 AI 静态立绘无法直接生成 9 帧行走动画，未改动。
- **版权**：新立绘以官方角色图为基底生成，仅适合个人非公开使用；来源图下载在 `searched-images/`（工具产物）。

### 历史进展（2026-12-18）：候选图导出与验收（已被上方新方案取代）

- 用户本轮指令“先做 2”，即交接文档“下一步”第 1–2 项：先导出可见候选图并做轻量检查。已在不接入游戏、不改业务代码、不调用本地视觉模型、仅用无头 Playwright Chromium 的前提下完成。
- **新增交付文件**（首次创建，未替换任何游戏内截图）：
  - `docs/character-styles-preview.png`（2152×1210）：四列 A/B/C/D 对比预览板，每列用各自 `profile.paper` 底色，含风格标题、tagline、特性、红色全身立绘与 5 位角色（小霞/小遥/小刚/大木博士/捕虫少年）通用性小图。
  - `docs/character-styles/A.png`、`B.png`、`C.png`、`D.png`（各 720×1000）：四套风格独立候选图，含全身立绘与角色小图。
- **生成方式**：Vite dev server 页面内动态 `import('/src/game/art/qstyle/{renderer,styles}.ts')` 与 `chibi-art.ts`，`drawQPortrait` 绘到 640×800 透明画布，按 alpha 包围盒自适应缩放后合成到候选图，避免 B/D 风格 `minY=0` 触顶被裁切。生成脚本为临时文件 `test/_render_qstyle_preview.mjs`，不提交。
- **验收结果**：4 张独立图均 720×1000、预览板 2152×1210；控制台错误与页面错误均为 0；人物 alpha 包围盒完整、无裁切；白色贴纸边像素 D=4907 / A=229（约 21 倍），确认 D 风格模切白边真实存在；已逐张目检预览板及 A/B/D 独立图，四套风格视觉语言差异明显（A 高光大眼立体、B 睫毛虹膜赛璐璐、C 豆豆眼淡彩、D 星芒眼白边），无造型破损或明显越界。
- **仍未完成**：用户尚未挑选风格；未把任何 `qstyle` 接入 `character-art.ts`／`trainer-art.ts` 或游戏场景；未重拍 README／设计文档截图；未针对 `qstyle` 重跑 e2e。下一步是按用户反馈迭代或在选定后接入。

### 当前任务目标

- 用户对上一版游戏内 Q 版人物仍不满意，要求参考宝可梦系列及其他优秀 Q 版作品重做人物造型，先给出几套候选让他们挑选。
- 用户最新指令是：“你不用完整绘制完成，直接给我几个 Q 版人物的图，让我看就行。”因此当前优先交付应是可直接查看的几张候选图，不是完整动画系统、背面动作或游戏接入。
- 用户还明确要求：“你直接给我看，不要去自己部署小模型。”禁止部署、加载或调用本地视觉模型；不要使用用户的 Chrome，只能使用无头浏览器（如 Playwright 自带 Chromium）或纯 Canvas 导出。

### 已完成的工作

- 之前会话已经交付并接入一版程序化 Q 版人物：`src/game/art/chibi-art.ts`，通过 `character-art.ts` 和 `trainer-art.ts` 供地图角色、NPC、选角头像与训练家立绘使用。该版是当前游戏实际运行的版本，不是本轮新建的 `qstyle`。
- 本轮新增独立的四风格实验绘制模块 `src/game/art/qstyle/`：
  - `paint.ts`（198 行）：Canvas 绘制基础工具和颜色工具。
  - `styles.ts`（426 行）：定义四套风格配置、几何适配、调色板和渲染器接口。四套风格为 A `letsgo`（Let’s Go 手办／亮面渐变）、B `crystal`（晶灿动画／赛璐璐）、C `cafe`（咖啡馆棉花糖／扁平淡彩豆豆眼）、D `sticker`（口袋贴纸／高饱和星芒眼与白色模切边）。
  - `renderer.ts`（2432 行）：基于 `ChibiLook` 的头身、头发、五官、服装、背包、手臂、姿态及道具的完整 Canvas 绘制实现；导出 `Q_STYLE_RENDERERS`、`createQStyleRenderer`、`drawQSprite`、`drawQPortrait`。
- `renderer.ts` 已补齐头部合成、躯干、四肢、背包、围裙、围巾、茶杯、写字板、捕虫网、肖像姿态（标准／挥手／叉腰／插兜／抱臂／写字板／捕虫网／茶杯／交握）和地图道具姿态，并实现 D 风格的白色贴纸轮廓偏移绘制。
- 本轮最后一次代码改动后运行 `npm run build` 成功（TypeScript 类型检查和 Vite 生产构建均通过，仅有既有的主包 chunk 大于 500 kB 警告）。
- 本轮未生成任何候选图文件，未修改游戏业务文件；交接后重跑 `npm run build` 与 `BASE_URL=http://127.0.0.1:5201 npm run test:e2e` 均通过，但这两项检查不会实际导入或渲染 `qstyle`。

### 尚未完成的工作

- 尚未生成用户真正想看的 Q 版人物候选图，也没有可供用户挑选的预览板或图片链接。
- 尚未在浏览器中运行 `qstyle/renderer.ts`，未确认 Canvas 运行期是否抛错，未检查四套风格实际画面、人物比例、道具位置、白色描边、透明背景与导出尺寸。
- 尚未让用户选风格，也未将任何 `qstyle` 风格接入 `character-art.ts`、`trainer-art.ts` 或游戏场景。
- 尚未基于新风格重拍 README／设计文档截图，未更新 README 或 `docs/game-design.md`。
- 尚未针对 `qstyle` 重跑 `npm run test:e2e`。

### 修改过的主要文件及修改目的

- `src/game/art/qstyle/paint.ts`（新增，已提交）：四风格共用的 Canvas 路径、渐变、渐变填充和颜色调节工具。
- `src/game/art/qstyle/styles.ts`（新增，已提交）：四套 Q 版风格的几何、调色板、描边、眼睛与发型规则，以及 `QStyleRenderer` 接口。
- `src/game/art/qstyle/renderer.ts`（新增，已提交）：四风格人物绘制器主体。本轮在此文件完成躯干、道具、手臂姿态、头部合成、`drawFigureWithBorder` 以及对外导出。此前会话已留下该文件前半部分；本轮仅追加、修正该实验模块，未触碰业务代码。
- 以下为更早会话的成果，不是本轮新增；按用户“提交推送”要求，与 `qstyle` 一并纳入本次提交：
  - 已修改并提交：`README.md`、`TASK.md`、`docs/game-design.md`、`docs/screenshots/*.png`（10 张）、`src/game/art/character-art.ts`、`src/game/art/world-art.ts`、`src/game/scenes/BattleScene.ts`、`src/game/scenes/PreloadScene.ts`、`src/game/scenes/WorldScene.ts`、`src/game/ui/ui-manager.ts`、`src/styles.css`。
  - 新增并提交：`src/game/art/chibi-art.ts`、`src/game/art/ground-art.ts`、`src/game/art/trainer-art.ts`、`src/game/art/qstyle/`。
  - 仍未跟踪、未提交的本地文件（不要删除或提交）：`.serena/`、`test/_ascii_preview.mjs`、`test/_battle_before.png`、`test/_img_ascii.py`、`test/_preview_portrait_red.png`、`test/_preview_sprite_red.png`、`test/_render_preview.mjs`、`test/_title_before.png`、`test/_vision.py`。

### 当前实现思路和重要技术决策

- `qstyle` 是独立于已接入游戏的 `chibi-art.ts` 的实验渲染器：复用 `chibi-art.ts` 的 `ChibiLook` 类型、`CHIBI_LOOKS`／`resolveChibiLook` 角色定义，不修改既有数据接口。
- `QStyleProfile` 决定头身比例、五官位置、描边粗细、着色模式、眼睛类型（toy／anime／bean／star）、头发风格、调色模式与贴纸白边；`makeQPalette` 和 `resolveQGeometry` 把同一份角色定义映射成四套明显不同的视觉语言。
- `renderer.ts` 用统一的 `Brush` 保存 Canvas、角色、几何、调色板和视角；主绘制顺序为 `drawBackpackBase → drawLegs → drawSkirt → drawTorso → drawApron → drawBackpackOver → drawSatchel → drawScarf → arms → drawHead`。
- 人物局部坐标以脚底约 `y=0` 为基准：头部中心约 `y=-113`，躯干顶部约 `y=-75`，腰约 `y=-55`，下摆约 `y=-39`；头部绘制函数内部已处理侧视偏移，外层不要重复平移。
- D `sticker` 风格在最终绘制时先以 `silhouette = true` 按 8 个方向偏移绘制白色剪影，再绘制正常人物，以形成模切贴纸白边。`drawLimbStroke` 已改为手动设置渐变 `strokeStyle`，避免把 `CanvasGradient` 传给只接受字符串的 `stroke()`。
- 推荐生成候选图的流程（尚未执行）：启动本地 Vite（可用 `npx vite --port 5199 --host 127.0.0.1 --strictPort`），用无头 Playwright Chromium 打开页面，在页面中动态 `import('/src/game/art/qstyle/styles.ts')`、`import('/src/game/art/qstyle/renderer.ts')`、`import('/src/game/art/chibi-art.ts')`，在 Canvas 调用 `drawPortrait`／`drawSprite` 后导出 `toDataURL('image/png')`；预览板建议用四列 A/B/C/D、顶部风格标题、中间 `red` 或各代表角色立绘、底部 `misty`／`may`／`brock`／`oak`／`bugcatcher` 小图。不同风格必须用各自 `profile.paper` 背景并保持列间留白。
- 候选图计划输出位置（尚未创建）：`docs/character-styles-preview.png` 及 `docs/character-styles/A.png`、`B.png`、`C.png`、`D.png`；不要在本轮未经用户选择就替换游戏内截图。

### 已知问题、错误和风险

- **未验证代码**：`src/game/art/qstyle/*` 是未被任何入口导入的实验代码。它通过了 `tsc`／`npm run build` 的静态编译检查，工作区的 `npm run test:e2e` 也已通过，但测试没有导入或渲染 `qstyle`；仍没有 `qstyle` 浏览器运行结果、截图证据或视觉验收。不能声称四套风格已经可交付或视觉达标。
- 当前游戏实际运行版本仍是 `chibi-art.ts`；打开游戏不会看到 `qstyle`，因此 `qstyle` 当前对用户不可见。必须先导出候选图给用户看，不能以“已写好渲染器”代替交付。
- `qstyle` 的手臂／道具路径（尤其捕虫网、写字板、茶杯、抱臂和 D 风格白色轮廓）没有经过画面目检；Canvas 渐变、剪裁、剪影偏移在运行期可能存在越界、遮挡或造型丑的问题，需要导出后检查。
- 交接和提交前测试时，`5199` 端口仍被占用，未确认占用进程归属，不要假定该服务可用或擅自终止；本轮测试改用 `5201` 并在测试结束后停止。未产生新的预览输出或临时服务日志。
- 早期会话记录中出现 `test/_vision.py` 等临时文件；用户明确禁止自行部署小模型，不应运行该脚本或类似本地模型方案；这些来源不明的临时文件也不要删除、提交或改动。
- 项目源码、文档与截图已提交；工作区仅剩 `.serena/` 和 `test/_*` 等本地临时或工具文件。`git diff --check` 已通过；不要执行 `git reset`、`git checkout --`、`git clean` 或清理这些未跟踪文件。
- 主包 chunk 大于 500 kB 是 Vite 既有体积警告，与 `qstyle` 运行无关，但未来若接入应确认未显著恶化。

### 历史下一步（2026-12-18，已不适用）

1. **先交付可见候选图**：在不接入游戏、不改业务代码的前提下，导出 A/B/C/D 四套风格的人物图与 `docs/character-styles-preview.png`，让用户直接查看并选择。建议每套至少给出正面全身肖像，另附少量不同角色验证通用性。
2. **做轻量程序化与视觉检查**：确认 PNG 存在、尺寸符合预期、透明图 alpha 包围盒不触边、四套配色／轮廓明显不同、D 风格存在白色贴纸边；用无头 Chromium 检查控制台／页面错误。若当前环境能查看图片，务必逐张目检人物脸、比例、道具和边缘；若不能，如实说明，不要编造视觉验收。
3. **根据用户反馈迭代候选**：只针对被指出的造型问题修 `qstyle/renderer.ts`／`styles.ts`，完成后重新导出并给用户看；在用户选定前不做游戏内替换。
4. **用户选定后再接入**：明确选中的风格或混合特征，最小改动接进 `character-art.ts`／`trainer-art.ts`（或抽取共享入口），保留现有纹理 key、尺寸、帧布局和存档兼容，不破坏已认可的场景与 UI。
5. **接入后完整验证**：`npm run build`、启动本地服务后 `npm run test:e2e`（注意用 `BASE_URL` 指定端口），检查游戏内地图、战斗、选角和继续游戏头像；同步更新 `README.md`、`docs/game-design.md`、必要时重拍 `docs/screenshots/`。
6. 本次提交与推送已按用户明确授权完成；之后仍仅在用户要求时提交、推送或建分支，不顺手清理旧临时文件。

### 历史注意事项（2026-12-18）

- 用户当前只想先“看图”，不要把任务扩大成完整动画、三视角打磨或上线部署；先给少量高质量候选，再等用户挑选。
- 用户对美术要求很高，且此前已明确否定星露谷／像素风和上一版粗糙人物；不要降低到几何表情图或旧素材复用。
- 所有视觉候选必须可追溯到实际 Canvas 输出；不得伪造图片、截图、测试结果或审美验收。
- `qstyle` 依赖的 `chibi-art.ts` 与当前高分辨率场景、Q 版人物、文档和截图均已提交到 `main`；在其他机器继续时拉取 `main` 即可，本地临时文件无需带走。
- 相关命令：`npm install`；`npm run build`；`npx vite --port 5199 --host 127.0.0.1 --strictPort`；无头 Playwright 建议使用独立 Chromium，不要使用用户 Chrome。

## 最新一轮：人物统一为 Q 版（2026-12-18）

### 目标与实现

- 用户认可高分辨率绘本／纸艺场景后，明确要求把人物改成 Q 版。本轮保持 `ground-art.ts`、`world-art.ts`、`battle-art.ts`、标题页和 UI 风格不动，只重做人物表现。
- 新增 `src/game/art/chibi-art.ts`：原创程序化 Canvas 绘制统一 Q 版人物，采用大头、短身、短手短脚、大眼、圆润五官与柔和暖墨描边；支持 15 套地图角色/NPC 造型、正／背／左侧三视角与两步行走帧，以及 12 位训练家立绘的挥手、叉腰、抱臂、写字板、捕虫网、茶杯等姿态。
- `src/game/art/character-art.ts` 重写为 `chibi-art.ts` 的薄封装，保留 `CHARACTER_TEXTURE_KEYS`（15 个 key）、`128×192` 帧尺寸、`y=172` 基线、`1152×192` 图集与 9 帧顺序；不改变 `WorldScene.ts` 的 0.55 缩放、独立阴影与草丛穿行逻辑。
- `src/game/art/trainer-art.ts` 重写为薄封装，保留 `TRAINER_PORTRAIT_KEYS`（12 个 key）、`640×800` 透明画布、Data URI 缓存与 `ensureTrainerPortraits()` 接口；选角卡、继续游戏玩家档案头像和战斗训练家立绘统一使用 Q 版造型。
- 同步更新 `README.md` 与 `docs/game-design.md` 的视觉说明；重拍 `docs/screenshots/` 全部 10 张 1280×720 截图，使文档展示新的 Q 版人物。

### 改动文件

- 人物美术：`src/game/art/chibi-art.ts`（新增）、`src/game/art/character-art.ts`、`src/game/art/trainer-art.ts`。
- 文档与截图：`README.md`、`docs/game-design.md`、`TASK.md`、`docs/screenshots/` 下 10 张 PNG。
- 未改动已认可的场景、建筑、战斗背景相关逻辑，也未回滚工作区中其他已有改动。

### 验证

- `npx tsc --noEmit --pretty false` 通过；`npm run build` 通过，仅保留既有主包 chunk 大于 500 kB 的 Vite 提示。
- `BASE_URL=http://127.0.0.1:5197 npm run test:e2e` 通过，覆盖主线门禁、草丛穿行、答题、野生收服、训练家战、存档、多教材、多玩家隔离、月见山副本、Boss 与超梦祭坛持久化等全部既有路径。
- 无头 Playwright（不调用用户 Chrome、不影响用户浏览器配置）检查：15 套角色图集均为 `1152×192`、各 9 帧；12 张训练家立绘均为 `640×800` 且四角 alpha 为 0；角色图集逐帧 alpha 包围盒均未触碰 128×192 帧边界；4 张选角卡头像与继续游戏档案头像正常加载；控制台错误与页面错误均为 0。
- 检查角色选择、继续游戏、真新镇探索、训练家战斗等实际画面并生成临时验收图；10 张文档截图由独立无头浏览器重拍。
- 当前执行模型不支持读取图像输入，无法对 Q 版观感做最终人工审美判断；以上自动验证只能确认造型代码、尺寸、透明边界和界面布局正确，视觉观感请在实机中确认。
- 本轮未执行 `git commit`、未推送、未新建分支；临时检查脚本与验收图已清理。

## 最新一轮：原创高分辨率矢量绘本美术升级（2026-12-18）

### 目标与实现

- 用户要求放弃星露谷式、像素画风，将场景与人物升级为高分辨率矢量／绘本插画观感。
- 采用原创程序化 Canvas 高分辨率抗锯齿绘制，不引入外部版权素材；不是简单放大旧图集，也不在运行时加载旧 `public/world`、`public/trainers` 或 `public/overworld/little_girl.png`。
- 探索地表由 `ground-art.ts` 按每张地图生成一张连续高分辨率纹理（`GROUND_SCALE = 2`，LRU 缓存 3 张），绘制草地、森林、花甸、高草、道路、院落、水面、岩石、洞窟与室内；移除旧像素瓦片拼接的视觉依赖。
- `world-art.ts` 升级为 56 个高分辨率纹理和 6 类 600×430 独立建筑（住宅、研究所、宝可梦中心、友好商店、道馆、博物馆），以及树木、花草、岩石、路牌、灯、洞窟、祭坛、星界装置等环境道具。
- `character-art.ts` 升级为 15 套 128×192、9 帧角色/NPC 图集，统一缩放 0.55、基线 172/192，保留双层草丛穿行与阴影；`WorldScene.ts` 改用连续地表和统一角色比例。
- 新增 `trainer-art.ts`：12 位 640×800 原创训练家立绘，用于战斗、角色选择与继续游戏头像；`BattleScene.ts` 以 200×250 展示训练家立绘，`ui-manager.ts` 与 `styles.css` 改用立绘 Data URI 头像，并移除 `image-rendering: pixelated`。
- 同步更新 `README.md`、`docs/game-design.md` 与 `TASK.md` 的美术、目录与视觉说明；历史素材保留在仓库中但标明为历史资源。

### 改动文件

- 美术与场景：`src/game/art/character-art.ts`、`src/game/art/world-art.ts`、`src/game/art/ground-art.ts`（新增）、`src/game/art/trainer-art.ts`（新增）、`src/game/scenes/PreloadScene.ts`、`src/game/scenes/WorldScene.ts`、`src/game/scenes/BattleScene.ts`。
- UI 与文档：`src/game/ui/ui-manager.ts`、`src/styles.css`、`README.md`、`docs/game-design.md`、`TASK.md`。
- 截图：重拍并覆盖 `docs/screenshots/` 全部 10 张 1280×720 PNG（`title`、`world`、`map`、`dungeon`、`boss`、`altar`、`wild`、`battle`、`question`、`study`）。

### 验证

- `npx tsc --noEmit --pretty false` 通过；`npm run build` 通过，仅保留既有主包 chunk 大于 500 kB 的警告。
- `BASE_URL=http://127.0.0.1:5193 npm run test:e2e` 通过，覆盖主线门禁、草丛穿行、答题、野生收服、训练家战、存档、多教材、多玩家隔离、月见山副本、Boss 与超梦祭坛持久化等路径。
- 无头 Playwright 截图脚本逐场景执行 DOM／场景断言，10 张截图全部生成、控制台错误与页面错误均为 0；关键校验包括地图滚动居中、真新镇连续地表 `luxe_ground_pallet`、洞窟核心 `luxe_ground_cave-core`、Boss 训练家 `trainer_rocketgrunt`、劲敌 `trainer_blue`、野生收服限制与学习面板四步流程。
- 无头几何／纹理检查：角色头像与训练家纹理为 640×800，12 个 `trainer_*` 纹理存在；地表纹理约为 2496×1536；`luxe_ground_*` 缓存不超过 3；地图切换正常；`trainer_blue` 立绘 200×250、`x=1168`、`y=350`，不遮挡卡片、命令区或 Banner。
- 对旧截图与新截图做像素统计核对：例如 `world.png` 唯一色数约由 12,639 增至 66,045、`battle.png` 由 16,241 增至 56,680，平滑过渡像素比例显著提升，支持“已脱离像素画观感”的判断。
- 当前模型不具备图像输入能力，无法进行人工视觉审美验收；尝试调用带视觉能力的执行模型均被网关以模型不可用拒绝。因此上述结果只覆盖资源、几何、交互、像素统计与运行稳定性，不能替代用户实机对“世界级”审美的最终判断。
- 本轮未执行 `git commit`、未推送、未新建分支；仓库内临时验证脚本已清理；系统临时目录中的探针目录因命令策略限制未能删除（不在仓库内），来源不明的未跟踪项未触碰。

## 最新一轮：全界面原创温暖绘本风统一（2026-12-18）

### 目标与实现

- 将整个游戏统一为原创温暖绘本质感的手绘冒险风格，氛围参考《塞尔达传说：织梦岛》，但不复用其角色、地图轮廓、图标或素材。
- 全界面采用统一暖色板：羊皮纸 `#f4e8c8`、象牙纸 `#fff8e8`、纸边 `#ecd29e`、暖墨 `#3b342c` / `#342b24`、次级文字 `#675b4f`、海盐青 `#4b9ea6`、草甸绿 `#749c57`、陶土红 `#c85f4a`、旧木金 `#d5a649`、木色 `#9a6a3f` 与暖砂石 `#cbb894`。
- 标题页、世界探索户外氛围、战斗场景、战斗特效、题目面板、学习面板、反馈区、HUD、对话、教材选择、图鉴、背包、商店、训练、旅行、结局及移动端样式均改用暖纸、木色与柔和阴影，移除硬黑粗描边、硬偏移阴影、漫画斜条/波点和科技紫蓝配色。
- 保留现有玩法、数据、数量、文案与 E2E 选择器；保留精细手绘冒险地图弹窗及世界传送卡，并将其配色同步到暖纸/木色主题。
- 美术资产进一步替换为原创程序化手绘实现：
  - `title-art.ts`：1600×900 海岸小镇 SVG 标题插图，含海面、灯塔、小镇、植被、云层与暖色光感。
  - `character-art.ts`：15 套原创角色/NPC 图集，每套 576×96、9 帧 64×96（下/上/左待机与行走步帧）；小霞也可播放行走动画。
  - `world-art.ts`：56 个注册纹理，192px 源尺寸地形图块（草地、高草、花甸、水面、道路、石地、洞穴、室内共多种变体）、树木、花、岩石、路牌、灯、洞穴、祭坛、星界装置，以及房屋/研究所/宝可梦中心/友好商店/道馆/博物馆 6 类 600×430 独立建筑。
  - `battle-art.ts`：`route`、`forest`、`cave`、`gym`、`lab` 5 套 2560×1440 原创战斗场景。
- 修复洞穴内外层绘制提前 `return` 导致只画第一个图块的问题；`playHeroFacing` 统一支持新图集动画。
- `main.ts` 探测软件渲染器（SwiftShader / llvmpipe 等）时自动选择 `Phaser.CANVAS`，硬件 WebGL 环境继续 `Phaser.AUTO`；无头测试环境世界场景由约 10 FPS 提升至 60 FPS 级。

### 改动范围

- 主题与覆盖层：`src/styles.css`、`src/game/ui/ui-manager.ts`。
- 新增程序化美术：`src/game/art/title-art.ts`、`src/game/art/character-art.ts`、`src/game/art/world-art.ts`、`src/game/art/battle-art.ts`。
- Phaser 场景与氛围：`src/main.ts`、`src/game/scenes/TitleScene.ts`、`src/game/scenes/WorldScene.ts`、`src/game/scenes/world-atmosphere.ts`、`src/game/scenes/BattleScene.ts`。
- 战斗特效、角色与属性色板：`src/game/scenes/battle-effects/`、`src/game/art/svg.ts`、`src/game/data/species.ts`。
- 文档：`README.md`、`TASK.md`、`docs/game-design.md`。

### 验证

- `npm run build` 通过；Vite 仅有既有的主包 chunk 大于 500 kB 警告。
- `BASE_URL=http://127.0.0.1:5192 npm run test:e2e` 通过，覆盖主线门禁、草丛与移动、连续行走、答题、野生收服、训练家战、宝可梦中心/商店与特训、受控地图传送、音乐/音效、设置叠层、多教材选择与降级、多玩家存档隔离、迁移恢复、月见山副本、稀有遭遇与超梦祭坛持久化。
- 无头 Playwright 美术检查通过：标题 SVG 1600×900、桌面/移动无横向溢出；56 个 WORLD_ART 纹理齐全，6 类建筑互异且为 600×430；角色图集 576×96、帧 64×96；5 套战斗纹理 2560×1440，五套战斗场景均可激活；console/pageerror 为 0。
- 无头浏览器自动回退 Canvas（`renderer.type === 1`），标题和世界场景均无渲染错误。
- 使用临时 Playwright 脚本抽查 1280×720 标题页、教材选择、世界探索、冒险地图和训练家战斗，以及 390×844 移动端标题、教材选择、世界探索和地图；截图生成正常，控制台与页面无错误。临时脚本与截图验证后清理，未提交。
- 本轮未重拍 `docs/screenshots/` 中既有玩法截图；当前风格实现已覆盖实际运行画面。由于验证模型无法进行人工图像审美判断，截图仅用尺寸、资源加载、DOM 布局、像素采样与自动化交互证据验证，最终视觉观感仍需用户实机确认。
- 已知限制：战斗受击染色 `setTint` 在 Canvas 回退下不生效，由镜头、位移、闪光和粒子效果补偿；5 套 2560×1440 战斗纹理内存占用约 75MB，在低内存设备上可后续改为按需压缩。
- 本轮未提交、未推送。

## 最新一轮：English58 教材接入与文档同步（2026-12-17）

### 教材与数据

- 新游戏教材选择页共 **12 张教材卡**：**11 套来自 english58.com 的教材**（小学 4 套、初中 3 套、高中 4 套），另保留 **1 套旧“外研社（兼容）”课程**（`legacy-waiyanshe`）。
- 11 套 english58.com 教材共 **68 册、404 个单元**；抓取报告统计到 **14,491 条 manifest 行**与 **5,623 个全局去重词条**。english58.com 公布词数为 **15,311**，两者统计口径不同。
- 数据来源为 `http://english58.com`；抓取脚本为 `scripts/fetch-english58-textbooks.mjs`，生成数据为 `src/game/data/english58-textbooks.ts`（不要手工修改），抓取报告为 `docs/english58-crawl-report.json`。教材内容权利归各出版方；未下载官网远程音频，也未复制出版社封面，游戏内封面为自制 CSS/SVG 几何图案。
- 11 套 english58.com 教材按各自真实的册与 Unit 组织，不强行套用旧外研社的 Module 编号；旧外研社兼容课程继续保留 8 册、80 个 Module、677 个词条及 Module 1–10 / Unit 1–2 结构兼容。
- 旧 8 套兼容 bank 词库共 8,190 个词条，仅用于旧存档兼容，不在新游戏教材选择页显示。
- `src/game/data/textbook-banks.ts` 仅承载旧兼容 bank；`src/game/data/textbooks.ts` 统一管理旧外研社、兼容 bank 与 11 套 english58.com 教材的查询、选择校验与主教材优先排序；`src/game/data/vocabulary.ts` 继续作为旧外研社兼容词库。

### 教材选择与玩家隔离

- “新的冒险”流程为：输入玩家名称 → 选择主人公 → 选择教材 → 进入游戏。
- 教材支持多选，至少选择一本，并指定一本已选教材作为主教材；新游戏默认选中 `e58-rjxx2024`（人教版 PEP）。教材选择在新建玩家时确定，随玩家档案保存并与其他玩家隔离。
- 出题、地图词池、单词图鉴与掌握数统计均按当前玩家的教材选择生成：主教材优先，其余按已选顺序加入，并按词条 ID 去重；多教材图鉴标明所属教材。
- 存档内部版本为 **v4**（`SAVE_VERSION = 4`）；v1–v3 通过逐版本迁移链升级，旧存档迁移保留 `legacy-waiyanshe`（旧外研社兼容）单教材默认值，旧存档键与玩家索引兼容。

### 数据缺失降级

- 旧外研社兼容课程保留 677 个词条的本地音频与英文释义，仅前 22 个旧词带音标、例句和中文例句。
- 11 套 english58.com 教材未下载官网远程音频，没有本地音频与英文释义；其中 **3,624 条带例句**、**1,047 条无音标**，缺失字段保持为空，不伪造。
- 无本地音频的词条不显示可播放入口；english58.com 词条无本地音频，题目池完全没有音频时“听音填空”自动降级为“看中文写英文”（看中文填空）。无英文释义时不显示 `English clue`；缺少例句时语境题降级为中文释义填空；图鉴、学习面板与反馈区不渲染空音标或无效播放按钮。

### 可玩范围、改动与验证

- 当前仍只有第一章 · 尼比篇拥有完整主线，可玩词池使用当前玩家所选教材的三年级上册内容；其余七章已有开放世界入口与洞穴副本可探索，完整城镇、道馆与主线仍待制作。开放世界、传送门解锁、副本/Boss 与多玩家独立进度均保持已实现状态。
- english58.com 教材接入相关文件位于工作区且尚未提交：新增 `src/game/data/english58-textbooks.ts`、`src/game/data/textbooks.ts`、`scripts/fetch-english58-textbooks.mjs`、`docs/english58-crawl-report.json`；`src/game/data/textbook-banks.ts` 保留为旧兼容 bank。其他功能与测试改动见下方各历史轮次。
- 本轮文档同步范围为 `README.md`、`TASK.md`、`docs/game-design.md`；未修改 `src/`、`test/`、`scripts/` 或数据文件。
- 本轮只做文档一致性与静态核对，未运行 npm 脚本、构建或 E2E；历史轮次的验证结果不视为本轮验证。

## Electron 桌面端与 GitHub Release（2026-12-17）

### 桌面端与打包配置

- 新增 `electron/main.cjs` 作为 Electron 主进程：通过 `app://local` 自定义协议加载 `dist/`，启用 `contextIsolation`、关闭 `nodeIntegration`、启用 `sandbox`，阻止任意外部导航并仅将 HTTP/HTTPS 链接交给系统浏览器；macOS 配置应用菜单，Windows 设置 AppUserModelId。
- 新增 1024×1024 应用图标 `build/icon.png`，用于窗口、Windows/macOS 打包图标与运行时 `resources/icon.png`。
- `package.json` 增加 `desktop`、`package:win`、`package:mac` 脚本与 electron-builder 配置：产物输出到 `release/`；Windows x64 生成 NSIS 安装版和 Portable 免安装版；macOS 生成 Intel / Apple Silicon 的 DMG 与 ZIP，采用 ad-hoc 签名（`identity: "-"`、`hardenedRuntime: false`）。
- `.gitignore` 增加 `release/`；`README.md`、`docs/game-design.md` 同步桌面端入口、下载说明、目录结构与已知边界。

### GitHub Actions 工作流

- 新增 `.github/workflows/release.yml`：推送 `v*` 标签或手动运行 `Release Desktop Apps` 时，在 `windows-latest`、`macos-latest` 并行执行 `npm ci`、同步标签版本、`npm run build` 与 `electron-builder`，上传 `.exe`、`.dmg`、`.zip`，汇总后通过 `softprops/action-gh-release@v2` 发布 GitHub Release。
- 手动触发时填写 `v0.1.0` 形式的标签；非法标签会中止工作流。工作流使用 `contents: write` 权限，Release 说明包含 Windows SmartScreen 与 macOS Gatekeeper 的提示和放行命令。

### 验证

- `npm run build` 通过（仅既有 Vite chunk 体积提示）。
- Electron 源码端、Windows `win-unpacked\Study Word Pokemon.exe` 与 Windows Portable 免安装版均完成冒烟验证：`app://local`、标题页、Canvas、`audio/words/use.wav`（200，131656 字节）、`sprites/pikachu.png`（475×475）及 `localStorage` 正常，控制台无错误。
- 本地 Windows 打包成功，生成 `release/Study-Word-Pokemon-Setup-0.1.0-x64.exe`、`release/Study-Word-Pokemon-Portable-0.1.0-x64.exe` 与 `release/win-unpacked/`。
- 已用 JSON / YAML 解析校验 `package.json` 与工作流；本轮未运行浏览器 E2E，也未在本地构建 macOS 产物。

### 已知边界

- macOS 安装包需由 GitHub Actions 的 macOS runner 实际构建；当前未配置 Apple Developer ID 签名与公证，首次打开可能需要手动放行。
- Windows 安装包未做代码签名，首次运行可能出现 SmartScreen 提示。
- 桌面端存档保存在 Electron 本机应用数据目录，与浏览器网页版存档相互独立，也不跨设备同步。
- 本轮未执行 `git commit` / `git push`，GitHub Actions 尚未在远端实际运行。

## 本地多玩家独立档案（2026-12-17）

### 玩家入口与流程

- 标题页“新的冒险”改为先输入玩家名称，再选择主人公进入游戏；名称为空、超过 12 个字符或与其他玩家重名时会被拒绝，重名检查会忽略首尾空格与大小写。
- 存在可读档案时才显示“继续冒险”；点击后打开玩家列表，按最近保存时间展示玩家名称、当前地图、主人公、徽章数、同行宝可梦数、已掌握单词数和保存时间，选择后载入对应玩家。
- 创建或切换玩家后，界面会同步该玩家的减少动效、音乐与音效设置，避免沿用上一位玩家的音频状态。

### 存档隔离与旧存档迁移

- 新增玩家索引 `word-pokemon-players-v1`（含 `-backup` 备份）与单玩家存档键 `word-pokemon-save-v1:player:<id>`（含 `-backup` 备份），索引损坏时可通过扫描玩家存档恢复。
- 每名玩家独立保存完整进度：队伍、电脑、背包、金币、徽章、地图位置、已到访地图、剧情 flag、单词掌握度、战斗快照及音乐/音效/减少动效设置。
- 首次启动发现旧单玩家存档 `word-pokemon-save-v1` 时，会自动迁移为第一位玩家档案，同时保留旧键，不静默覆盖原存档。
- 新玩家从默认状态克隆创建，不会继承当前玩家或其他玩家的进度；`resetGame()` 仅重置当前玩家存档。

### 改动文件

- `src/game/core/save-system.ts`、`src/game/core/game-state.ts`
- `src/main.ts`、`src/game/ui/ui-manager.ts`、`src/styles.css`
- `test/smoke.mjs`、`README.md`、`docs/game-design.md`、`TASK.md`

### 验证

- `npm run build` 通过（仅既有 Vite chunk 体积提示）。
- 在独立端口 `5195` 运行 `BASE_URL=http://127.0.0.1:5195 npm run test:e2e` 通过。
- 冒烟测试新增多玩家端到端覆盖：空名称、超长名称、重名（含首尾空格）校验，创建“小明”和“小红”，修改首位玩家完整状态与设置后创建第二位玩家，验证第二位玩家使用默认状态且不泄漏设置/音频状态，玩家列表摘要与恢复、两位玩家切换后的进度隔离及首位玩家存储未被破坏，以及旧单玩家存档迁移且旧键保留。

### 已知边界

- 多玩家指同一浏览器内的本地独立档案，不是联机多人；没有云端存档、导入导出或跨设备同步。
- 本轮未执行 `git commit` / `git push`。

## 城镇与世界入口副本扩展（2026-12-17）

### 地图与入口

- 保留月见山原有 4 张副本图（`cave`、`cave-depths-1`、`cave-depths-2`、`cave-core`），新增 10 张独立副本地图：真新镇 `pallet-cavern`、常磐市 `viridian-cavern`、尼比市 `pewter-mine`，以及 7 个世界入口各 1 张 `world-*-dungeon`。`DUNGEON_MAP_IDS` 统一登记 14 张副本图。
- 每张新副本均为 26×16 洞窟地图，包含独立入口洞穴 prop、进入 portal、返回 portal、探险队员提示、Boss、祭坛、稀有野生遭遇表和章节/世界登记；`MAP_ORDER`、`MAP_MUSIC`、`mapModule()`、战斗洞窟主题和章节词池均已同步。
- 章节词池：真新后山 · 翠影洞窟 Module 1；常磐试炼洞窟 Module 2–3；尼比后山 · 古代矿坑 Module 6–8；7 个世界副本使用对应世界 Module 1–10。
- 月见山原有“深层 · 一层 → 深层 · 二层 → 深层 · 核心”、守关者·岩渊与 Lv.70 超梦祭坛保持不变；读懂洞窟石板后的入口门禁不变。

### 城镇与世界副本一览

| 入口 | 副本 | 守关 Boss | 祭坛宝可梦 |
| --- | --- | --- | --- |
| 真新镇 | 真新后山 · 翠影洞窟 | 巡林者·青岚 | 迷你龙 Lv.12 |
| 常磐市 | 常磐试炼洞窟 | 试炼官·岚牙 | 飞天螳螂 Lv.16 |
| 尼比市 | 尼比后山 · 古代矿坑 | 矿坑守卫·铁岩 | 化石翼龙 Lv.20 |
| 华蓝世界 | 华蓝水镜洞窟 | 守关者·潮汐 | 暴鲤龙 Lv.25 |
| 枯叶世界 | 枯叶雷鸣矿道 | 守关者·雷砧 | 电击兽 Lv.30 |
| 玉虹世界 | 玉虹花影石窟 | 守关者·花岚 | 椰蛋树 Lv.34 |
| 浅红世界 | 浅红蛮荒兽穴 | 守关者·赤鬃 | 袋兽 Lv.38 |
| 红莲世界 | 红莲熔岩古窟 | 守关者·焰岳 | 火焰鸟 Lv.50 |
| 石英世界 | 石英极寒冰窟 | 守关者·霜穹 | 急冻鸟 Lv.55 |
| 冠军世界 | 冠军星辉秘境 | 守关者·星冕 | 梦幻 Lv.70 |

### Boss、祭坛与奖励

- 守关 Boss 沿用 `action: 'boss'`：仅玩家按 `E` 主动挑战，不可收服或逃跑；击败后奖励 1000 金币与 4 倍经验，并写入各自的 `*BossDefeated` flag。冠军星辉秘境 Boss 为 4 只宝可梦，其余新副本 Boss 为 3 只。
- 祭坛沿用 `requireFlag` 封印与 `staticSpeciesId` 定点遭遇，Boss 击败后解封；祭坛收服采用 6 题精灵球检定，仅收服成功写入各自的 `*Caught` flag，失败、逃跑或使宝可梦逃走都不会标记为已捕获。
- 表现层沿用洞穴主题：新副本使用洞窟音乐 `'cave'`，战斗场景使用洞窟竞技场主题与 Boss 规则文案，世界场景通过 `DUNGEON_MAP_IDS` 识别副本地图与祭坛。

### 改动文件

- `src/game/types.ts`、`src/game/data/maps.ts`、`src/game/data/chapters.ts`
- `src/game/core/audio-tracks.ts`、`src/game/core/battle-engine.ts`、`src/game/core/game-state.ts`、`src/game/core/progression.ts`
- `src/game/scenes/WorldScene.ts`、`src/game/scenes/BattleScene.ts`、`src/game/ui/ui-manager.ts`
- `test/smoke.mjs`、`README.md`、`TASK.md`、`docs/game-design.md`

### 验证

- `npm run build` 通过（仅既有 Vite chunk 体积提示）。
- 在独立端口 `5194` 运行 `BASE_URL=http://localhost:5194 npm run test:e2e` 通过。
- 冒烟测试新增 `expectedDungeons` / `dungeonChecks`：覆盖 10 处入口洞穴与往返 portal 关联、进入与返回落点可站立、Boss/祭坛从入口可达、坐标/flag/等级/物种配置、至少 3 只 Boss 队伍、稀有遭遇、章节词池与世界登记；同时校验 20 个新增 Boss/祭坛 flag 全局唯一。
- 已知边界：新增 10 张副本均为单层核心洞窟，未制作多层连续地图；后续七章完整主线剧情仍待制作。本轮未执行 `git commit` / `git push`，等待用户明确指令。

## 月见山深层副本与超梦祭坛（2026-12-17）

### 地图与稀有遭遇

- 新增三张连续副本地图：`cave-depths-1`（月见山深层 · 一层）、`cave-depths-2`（深层 · 二层）、`cave-core`（深层 · 核心），地图顺序、章节登记与洞窟音乐映射均已同步。
- 读懂月见山洞窟石板（`caveTabletRead`）后，洞窟西侧 `(3,10)` 通往深层一层的入口解封；一层、二层与核心之间可往返探索。
- 深层遭遇表包含快龙系、乘龙、卡比兽、吉利蛋、耿鬼、大岩蛇等高价值稀有野生宝可梦，配合守关 Boss 的 4 倍经验奖励，可提供大量经验。
- 词池：深层一层与二层使用 Module 4，核心使用 Module 1–4 复习。

### 守关 Boss 与超梦祭坛

- 核心新增守关 Boss“守关者·岩渊”（`cave-boss`，`action: 'boss'`）：小拳石 Lv.14、大嘴蝠 Lv.15、钻角犀兽 Lv.16，仅玩家按 `E` 主动触发，不可收服或逃跑。
- 击败 Boss 奖励 1000 金币与 4 倍经验，结算标题为“副本 Boss 击破！”，并写入 `caveDungeonBossDefeated`。
- 核心远古祭坛位于 `(13,3)`：Boss 战前被封印，只显示封锁对话；击败守关者后解除封印，可定点遭遇 Lv.70 超梦。
- 超梦祭坛使用 `mode: 'wild'` 与 6 题精灵球收服检定；`catchOnlyFlags: ['mewtwoCaught']` 仅在收服成功时写入，失败、逃跑或使其逃走都不会标记为已收服。收服成功后超梦加入队伍或电脑，并奖励 30 金币。
- `BattleSnapshot.catchOnlyFlags` 已纳入战斗快照存档与清洗逻辑，刷新页面后 Boss 击败、超梦收服与位置状态均可恢复。
- 表现层同步：深层地图使用洞窟音乐，战斗场景显示深层洞窟主题与 Boss 规则文案，世界场景绘制深层洞窟瓦片与祭坛。

### 验证

- `npm run build` 通过（仅既有 Vite chunk 体积提示）。
- 在独立端口 `5194` 运行 `BASE_URL=http://localhost:5194 npm run test:e2e` 通过。
- 冒烟测试新增覆盖：深层稀有遭遇表、深层入口门禁、未击败 Boss 时祭坛封锁、Boss 战队伍/奖励/禁收服禁逃跑/flag、祭坛 Lv.70 超梦遭遇、收服失败不写标记、6 题收服成功与 30 金币奖励、刷新后进度持久化，以及已收服祭坛再次交互不再开战。

## 开放世界与星界世界传送（2026-12-17）

### 世界入口与传送解锁

- 真新镇 `(16,12)` 新增星界装置（`waygate`）；面向装置按 `E`、空格或互动按钮后写入 `worldTeleportUnlocked` 并立即存档，装置由暗灰状态切换为紫青色发光状态。
- 未解锁前地图面板中的“星界传送 · 开放世界”全部锁定；直接调用 `travelToWorld()` 也不会修改当前地图、`visitedMaps`、flag 或存档。
- 解锁后可在 `M` 地图面板传送到 8 个世界入口：尼比世界（真新镇入口，完整第一章可玩）与华蓝、枯叶、玉虹、浅红、红莲、石英、冠军世界入口（可探索、收服与向导对话，完整主线剧情待制作）。
- 新增 7 张 26×16 世界入口地图，包含向导 NPC、路牌、野生遭遇表与对应教材词池；音频映射为 `route`，HUD、到访记录和存档恢复沿用现有流程。
- 当时 `SAVE_VERSION` 保持 3（当前为 v4）；旧存档缺少 `worldTeleportUnlocked` 时视为未解锁。原有 6 张城镇/宝可梦中心快速传送卡片保持不变。

### 验证

- `npm run build` 通过（仅 Vite chunk 体积提示）。
- 在端口 `5190` 运行 `BASE_URL=http://127.0.0.1:5190 npm run test:e2e` 通过。
- 冒烟测试新增星界传送覆盖：未解锁时 8 张世界卡片与直接调用均被拦截；互动启动装置后立即存档；解锁后可传送至华蓝世界入口 `(13,12)`，HUD、到访记录、音乐与存档同步更新；浏览器刷新后当前世界与解锁状态保留。

## 全宝可梦图鉴与《Let’s Go，皮卡丘！》出现地（2026-12-17）

### 宝可梦与属性

- `src/game/data/pokemon-catalog.ts` 收录《宝可梦 Let’s Go，皮卡丘！》全部 153 只宝可梦：关都 #001–151，以及美录坦 #808、美录梅塔 #809。
- 每只宝可梦使用官方全国图鉴编号、中文/英文名和官方属性；`src/game/data/species.ts` 使用完整官方 18 属性克制表，双属性按两个防守属性依次相乘。
- 每只宝可梦均有至少 4 个不重复的单词招式，且招式效果可被 `resolveMoveEffect()` 解析；等级进化表整理为 52 条本作可用的等级进化，石头、交换、糖果等非等级进化只写入说明，不为不存在的后代关系添加进化项。
- `public/sprites/` 已补齐 153 张对应立绘 PNG，原有 12 张未覆盖。

### 出现地与地图

- 每只宝可梦均标注《Let’s Go，皮卡丘！》的出现地、方式、等级范围和必要说明，区分陆地/水面/特殊/定点/礼物/宝可梦笛子/进化/版本限定/特殊获得。
- 皮卡丘：真新镇礼物 Lv.5；常磐森林陆地 Lv.3–6。超梦：华蓝洞窟 B1F 定点 Lv.70；三圣鸟为定点 Lv.50；卡比兽在 12/16 号道路使用宝可梦笛子 Lv.34。
- 梦幻（Poké Ball Plus / 官方活动）、美录坦（Pokémon GO / GO Park / Pokémon HOME）与伊布版限定凯罗斯均不伪造野外位置；美录梅塔标注由美录坦使用 400 颗糖果进化。
- 第一章各地图的可见遭遇表按本作调整并校验权重合计 100：删除 1 号道路错误皮卡丘与常磐森林深处错误超音蝠，皮卡丘在常磐森林需击败森林火箭队后出现。

### 宝可梦图鉴与验证

- `Q` 打开独立宝可梦图鉴，展示全部 153 只，支持中文名/英文名/图鉴号搜索和全部/已捕获/已发现/关都/特殊筛选；详情展示立绘、属性、状态、单词招式、出现地/方式/等级、补充说明与进化信息。`Tab` 继续打开单词图鉴。
- `npm run build` 通过。
- 在干净端口 `5193` 运行 `BASE_URL=http://127.0.0.1:5193 npm run test:e2e` 通过；测试新增 153 只唯一性与全图鉴覆盖、官方属性抽样、招式解析、出现地/进化/遭遇表校验，以及 `Q` 宝可梦图鉴渲染与皮卡丘常磐森林搜索的端到端断言。
- 当时可玩 Boss 为尼比道馆馆主小刚（小拳石 Lv.10、大岩蛇 Lv.12），道馆入口需通过洞窟石板与三名训练家门禁；月见山深层副本与守关者·岩渊已在后续一轮补齐，第一章核心祭坛击败守关者后可额外定点遭遇并收服 Lv.70 超梦。官方图鉴栖息地信息保持不变，超梦仍标注为华蓝洞窟 B1F 定点 Lv.70。

## 草地行走与第一章节奏延长（2026-12-10）

### 星露谷式草丛反馈

- `WorldScene` 不再用一张 `tallgrass` 覆盖整格，而是保留草地底层，并在每个 `G` 格生成 14 根程序化草叶。
- 草叶按前后两层绘制：后层 depth 为 `py - 2`，前层为 `py + 12`，玩家 depth 为 `py`，因此人物会自然地走进草丛、被前层草叶遮挡。
- 进入草丛时，草叶沿移动方向压倒，约 420ms 后回弹；人物站在格内时草叶会轻微摇摆。
- 每一步会产生 3–5 片草屑粒子和一对短暂脚印，形成类似《星露谷物语》的穿草反馈。
- 草丛移动仍不会随机遇敌；野生宝可梦继续以地图可见实体存在，只能用精灵球收服。
- “单词足迹”只在进入 `G` 草格时累计，每 12 步触发一次键盘填空题；奖励按 15 金币、伤药、精灵球轮换。

### 第一章门禁链

第一章从原来的短流程延长为 13 场必经战，顺序如下：

1. 1 号道路劲敌小茂，标记 `rivalDefeated`。
2. 常磐市火箭队，标记 `rocketViridianDefeated`。
3. 2 号道路捕虫少年阿武，标记 `route2GuardDefeated`，解锁森林北口。
4. 常磐森林捕虫少年小林，标记 `forestScoutDefeated`。
5. 常磐森林短裤小子阿健，标记 `forestRangerDefeated`。
6. 常磐森林捕虫少年，标记 `forestBugDefeated`。
7. 常磐森林火箭队，标记 `forestRocketDefeated`；四人全部战败后森林北口才放行。
8. 月见山洞窟火箭队侦察兵，标记 `caveScoutDefeated`。
9. 月见山洞窟火箭队小兵，标记 `rocketCaveDefeated`。
10. 调查月见山单词石板，写入 `caveTabletRead`；石板在两场洞窟战完成前会拦住调查。
11. 尼比道馆两名学徒，标记 `gymTrainer1Defeated`、`gymTrainer2Defeated`。
12. 尼比道馆研究员，标记 `gymTrainer3Defeated`。
13. 馆主小刚，标记 `brockDefeated`；此前必须已读石板并击败三名道馆训练家。

- 尼比道馆入口要求 `caveTabletRead`，因此月见山洞窟已从可选支线改为主线必经区域。
- 小刚交互同时检查 `caveTabletRead`、`gymTrainer1Defeated`、`gymTrainer2Defeated`、`gymTrainer3Defeated`。
- 地图面板已改为按 `route2GuardDefeated`、四名森林训练家、`caveTabletRead` 和三名道馆训练家显示进度。

### 本轮验证

- `npm run build` 通过，仅保留 Vite 的 chunk 大小提示。
- 在干净端口 `5190` 运行 `BASE_URL=http://127.0.0.1:5190 npm run test:e2e` 通过。
- 冒烟测试新增主线门禁断言：1 号道路劲敌门禁、2 号道路守卫、森林四标记、洞窟石板双标记、道馆石板门禁和三名道馆训练家。
- 冒烟测试新增草丛断言：存在程序化草格、每格 14 根草叶、前后分层，以及移动后产生压倒偏移。

## 当前任务目标

在现有“单词宝可梦”单机网页游戏上做美术与角色升级：

- 解决程序绘制地图、手绘 SVG 人物“不好看”的问题。
- 使用宝可梦 GBA / FireRed 相关素材替换地图人物、训练家立绘和户外场景表现。
- 提供四名可选主人公：小智、小霞、小遥、小悠。
- 保持现有玩法不变：轻探索、地图上可见的野生宝可梦互动遇敌、键盘输入答题攻击、精灵球收服、训练家/火箭队战、道馆、山洞、实时存档。
- 保留初代/火红叶绿式城镇、道馆和火箭队剧情。项目为家庭自用；教材词表来源、版权与自制封面说明见顶部最新一轮。

## 历史代码与 Git 状态（2026-12-10）

> 以下为 2026-12-10 美术升级阶段的状态，当前分支、提交与工作区状态请以实际 `git status` / `git log` 为准。

- 仓库根目录：`C:\Users\ZCG04000345\orca\workspaces\study_word_pokemon\study`
- 最新提交：`bf35884 feat: add museum building and varied terrain tiles`，`origin/main` 指向同一提交。
- 当前分支：`Codex/study`。
- 本轮门前落点、NPC 标签、移动端竖屏样式、键盘输入答题、可见野生宝可梦和精灵球收服改动位于工作区，尚未提交。
- 本轮改动文件：`src/game/types.ts`、`src/game/data/vocabulary.ts`、`src/game/core/quiz-engine.ts`、`src/game/ui/ui-manager.ts`、`src/game/scenes/WorldScene.ts`、`src/game/scenes/BattleScene.ts`、`src/game/data/maps.ts`、`src/styles.css`、`test/smoke.mjs`、`README.md`、`TASK.md`。
- 历史美术升级、素材和交接文档提交见 `git log`；历史参考素材仍在文件末尾列出。

## 旧外研社兼容词库整合（历史，2026-12-10）

> 以下是旧外研社 8 册兼容词库的初始整合记录；当前新游戏选择页共 12 张教材卡（11 套 english58.com 教材 + 1 套旧外研社兼容课程），旧 8 套兼容 bank 仅用于旧存档兼容，详见顶部“最新一轮：English58 教材接入与文档同步”。

### 教材来源与规模

- 教材 PDF 位于原项目 `docs/` 目录：外研社《义务教育教科书·英语（一年级起点）》三年级上册至六年级下册，共 8 册。
- 每册 10 个 Module，共 80 个 Module；词表按 Module 汇总，每个 Module 保留 Unit 1、Unit 2 标题。
- 共抽取 677 个词条，释义缺失 0。各册词数：三上 81、三下 102、四上 114、四下 78、五上 78、五下 72、六上 61、六下 91。
- 抽取校验文件：`test/artifacts/curriculum-extracted.json`；不要把 PDF、临时解析文件或 `test/artifacts/` 提交进仓库。

### 数据模型

- `src/game/data/vocabulary.ts` 新增 `WORDS`、`WORD_MAP`、`CURRICULUM_MODULES`、`CURRICULUM_STAGES`、`TOTAL_WORD_COUNT`、`TOTAL_MODULE_COUNT`、`idsForModules()` 等导出。
- `WordEntry` 增加 `grade`、`term`、`module`、`unitTitles`、`order`、`bookLabel`、`chapterId`；`example`、`exampleZh` 改为可选。
- 旧 22 个词 ID 保持兼容，继续使用原存档键；其余词 ID 使用课程位置，例如 `g3b-m1-quiet`。
- 新词没有可靠音标或例句时不伪造；语境题没有例句时降级为中文释义填空题，反馈区也不显示空音标或空例句。

### 剧情分布

- 当前只开放第一章“尼比篇”（三年级上册）：
  - `route1`：Module 1
  - `viridian`：Module 2
  - `route2`：Module 3
  - `cave`：Module 4
  - `forest`：Module 5
  - `pewter`：Module 6–8
  - `centerPewter`：Module 9–10
  - `gym`：Module 1–10 复习
  - `pallet`、`lab`、`centerViridian`：无野外词池
- 后续七章只登记课程与规划地点，不伪装成已完成地图：三下华蓝篇、四上枯叶篇、四下玉虹篇、五上浅红篇、五下红莲篇、六上石英篇、六下冠军篇。
- 当时单词图鉴按“年级 → 学期 → Module”展示 80 个 Module、677 个旧外研社词条，并显示每个 Module 的两个 Unit 标题；当前多教材图鉴按玩家已选教材动态生成（旧外研社兼容课程按 Module 分组，english58.com 教材按官网真实册与 Unit 分组），见最新一轮。

### 本轮验证

- `npm run build` 通过。
- 使用干净端口 `5190` 启动 Vite，并运行 `BASE_URL=http://127.0.0.1:5190 npm run test:e2e`，通过。
- 冒烟测试新增校验：677 词、80 Module、8 册各 10 Module、ID 唯一、所有 `wordIds` 可解析、三上 10 个 Module 有剧情映射、地图词池顺序正确、无例句语境题不报错。
- 原有键盘填空、NPC 对话、可见野生宝可梦、精灵球收服、存档继续流程仍通过。

## 已完成的 P0 美术精修（2026-12-10）

### 尼比博物馆独立建筑

- 新增 `public/world/museum.png`（180×120，透明底，22 色）。
- 冷灰色石墙 + 砂岩柱、山花顶饰、双旗、拱形玻璃立面、宽石阶；与粉色屋顶的道馆形成明显区别。
- `PreloadScene` 已加载 `building_museum`，`WorldScene` 的 `museum` 样式不再复用道馆图。

### 地形重复纹理

- 新增瓦片变体：`grass_c` / `grass_d`、`water_c` / `water_d`、`tree_c`、`tallgrass_c` / `tallgrass_d`。
- 草地、树、草丛改为哈希选变体 + 随机水平翻转，不再按 `(x+y)%2` 棋盘式交替。
- 水面改用 4 张变体轮转（不翻转），避免镜像产生的锯齿接缝；`WorldScene.drawWaterEdge` 为水域边缘绘制浅色浪花带与细暗边。
- 草丛 4 张重绘为成簇野草（顶部收尖、底部暗根），消除原先竖直长条连成的“田垄”感。
- 树在地图最前排补了落地椭圆阴影，NPC 也补了与主角一致的脚下阴影。

### 建筑渲染

- 建筑改为按逻辑占位做整数倍缩放，保留像素锐利度。
- 建筑底部增加柔和投影。
- 建筑名牌改为屏幕空间标签（`setScrollFactor(0)`），每帧按相机位置更新；靠近 HUD 时自动翻到屋顶下方，不再被顶部状态栏遮住。

### 常磐市水池

- 原先只有 1 行高的水面看起来像一条相框；地图改为 2 行水域，岸线表现恢复正常。

### 门前落点与 NPC 标签

- 研究所、宝可梦中心、月见山洞窟和尼比道馆的室内入口统一落在门口内侧一格（`y=14`），不再停在离门两格的位置。
- 尼比博物馆讲解员从建筑占位内移到门前右侧 `(14,14)`，路牌移到博物馆左侧 `(8,12)`，不再被建筑图遮挡。
- 常磐森林的装饰岩石从树冠下方移到可见的草丛区域。
- NPC 名牌改为屏幕空间定位：靠近顶部 HUD 时自动翻到人物下方，横向钳制在视口内，离开视野时隐藏。
- `WorldScene` 重开时重置建筑名牌和 NPC 名牌缓存，避免场景重启后残留旧标签。

### 移动端竖屏布局

- 四选一角色卡在竖屏 `max-width: 700px` 下改为紧凑 2×2 双列，隐藏描述文字，保留头像、姓名、称号和选择按钮。
- `390×844`、`375×667`、`320×568` 三种竖屏视口均验证四张角色卡的按钮首屏可见，无需滚动即可完成选择。
- 竖屏技能按钮的顶部色条伪元素负边距与按钮内边距对齐，`scrollWidth` 不再大于 `clientWidth`，消除内部横向溢出提示。

### 键盘输入答题（2026-12-10）

- 所有题型移除选择题选项和干扰项生成，统一改为键盘输入完整英文单词或短语。
- 听力题播放发音并写出英文；中文题显示释义写英文；拼写题显示缺字母形式，但仍要求输入完整单词；语境题挖空后写英文。
- 答案比较会去掉首尾空格、忽略大小写、把连字符当作空格并合并连续空格，例如 `FAST-FOOD` 与 `fast food` 判定一致。
- 输入框自动聚焦，支持 Enter 提交；输入事件不会触发 Phaser 场景快捷键，提交后才显示答案反馈。

### NPC 对话优先与填空题交互（2026-12-10）

- 世界交互优先检查面向/相邻 NPC；NPC 存在时按 E、空格或点击按钮只会进入对话，不会触发附近的野生宝可梦。
- 没有 NPC 时才检查相邻野生宝可梦并进入“互动”，最后才检查路牌或普通调查。
- 世界交互按钮会随目标显示“对话”“互动”或“调查”，提示文字统一为“E / 空格对话或互动”。
- 题目界面增加“填空 · 输入完整英文”提示，输入框 placeholder 改为“填写英文单词或短语”。
- 题型标签改为“听音填空 / 看中文填空 / 拼写填空 / 句子填空”；战斗、收服和单词足迹分别使用对应的反馈文案。

### 可见野生宝可梦与精灵球收服（2026-12-10）

- 草丛和洞窟地板使用确定性哈希生成 2-3 个可见野生宝可梦，避开 NPC、阻挡道具、传送门、玩家格和过近格。
- 玩家不能踩到野生宝可梦所在格；走到曼哈顿距离 1 格内按 E、空格或点击宝可梦即可互动。
- 草丛移动只保留草叶晃动效果，不再按步数随机遇敌。
- 野生宝可梦不能对战，普通招式会被拒绝；玩家只能投出精灵球收服。
- 收服必须消耗 1 个精灵球并连续回答 6 道单词题；只有收服检定成功后才写入 `caughtSpecies` 并加入队伍或电脑。
- 击败后的野生宝可梦会通过战斗快照的 `flagsOnWin` 标记消失；逃跑或战斗失败不会移除它。

### 本轮验证

- `npm run build` 通过。
- `BASE_URL=http://127.0.0.1:5190 npm run test:e2e` 通过（标题、四主角、御三家、移动、战斗、答题、存档/继续游戏）。
- 2026-12-10 门前与标签修正后，`npm run build` 和端口 5192 的完整 `test:e2e` 再次通过。
- 2026-12-10 移动端样式修正后，`npm run build` 和端口 5192 的完整 `test:e2e` 再次通过。
- Playwright 移动端回归在 `390×844` 与 `844×390` 均通过：触摸移动步数 `0 → 2`、四个技能按钮、答题、答对反馈、战斗结果面板均正常。
- 移动端回归无 console/page error，无失败请求；横竖屏双向切换后文档宽度分别为 `390`/`844`，无页面横向溢出。
- 唯一测量提示为标题 Logo 的 `scrollHeight > clientHeight`，来自 `line-height: 0.92` 与描边/阴影；父容器 `overflow: visible`，不是实际裁切，非阻塞。
- 通过 Playwright 验证研究所、常磐宝可梦中心、月见山洞窟、尼比道馆、尼比宝可梦中心五个入口均落到目标地图 `(13,14)`。
- 2026-12-10 键盘输入、可见宝可梦和精灵球规则改完后，`npm run build` 与 `BASE_URL=http://127.0.0.1:5173 npm run test:e2e` 均通过。
- 冒烟测试覆盖：NPC 按 E 只打开对话且不进入战斗、交互按钮文案、填空题提示且无选择题按钮、答案归一化、可见野生宝可梦数量、草丛移动不自动开战、靠近互动进入对应野生战、野生战拒绝普通招式、存档/继续、6 题收服检定、精灵球消耗与收服成功。
- 人工截图确认：真新镇、常磐市（含水池）、1 号道路、2 号道路、尼比市（博物馆）、宝可梦中心室内、尼比道馆室内。
- 控制台无报错。

## 已完成的工作

### 主角与存档

- `PlayerCharacter` 类型已加入，取值：`red` / `misty` / `may` / `brendan`。
- 新游戏会在标题页弹出四选一角色卡，选择后写入存档并进入真新镇。
- 选择角色时同步设置显示名：小智、小霞、小遥、小悠。
- 当时存档版本从 1 升至 2（当前为 v4）。
- 旧 v1 存档兼容读取，回填 `playerCharacter: 'red'`，不会重置旧进度。
- 已实测 v1 存档迁移：金币、队伍、姓名和探索进度均保留。

### 地图人物和 NPC

- `PreloadScene` 已加载 `public/overworld/` 的 FireRed 地图人物。
- 小智、小遥、小悠使用九帧行走图，已生成 down/up/left 动画；向右使用左向帧水平翻转。
- 小霞使用三帧静态朝向：正面、背面、侧面，移动时不会误播完整行走动画。
- 主角按存档选择映射到对应 spritesheet。
- NPC 旧 sprite key 已映射到新的地图人物素材。
- 小个子 NPC 的 16px spritesheet 单独按 `16x16` 加载，修复了无效帧告警。
- 移除 NPC 上下悬浮动画，避免像素人物与地图网格脱节。

### 户外地图与建筑

- 户外地图已接入像素瓦片：草地、道路、树、草丛、水、花、洞穴地面/墙。
- 草地不再误映射为黄色道路；`g` / `f` 均以草地为底。
- 花朵改为稀疏叠加，避免整块花田平铺。
- 水面、花、草丛和建筑素材已重新处理，去掉明显岸线、底色和矩形背景。
- 建筑使用透明 PNG，按逻辑占位缩放并保留楼名、碰撞、门口与传送坐标。
- 道馆使用清理后的火红叶绿道馆正立面；尼比博物馆暂复用道馆图。
- 室内地图保留原程序绘制风格，避免用树墙等不可靠素材破坏观感；宝可梦中心、研究所和道馆已截图确认正常。
- 路牌不再错误地按 spritesheet 取帧；地图上的路牌仍由程序绘制，可正常调查。

### 战斗

- 训练家战斗快照增加 `trainerSprite`。
- 火箭队、小茂、小刚、普通训练家会显示 80x80 训练家立绘。
- 立绘位置已移到对手侧右上空白区，不再被右下角 HP 卡覆盖。
- 桌面 1280x720 和移动横屏 844x390 已截图确认无遮挡、无页面溢出。

### 响应式 UI

- 新增主人公选择卡样式，桌面为两列。
- 横屏低高度（`max-height: 500px`）使用紧凑两列布局，四名主角可同时看到并选择。
- 移动端截图确认 `844x390` 无横向或纵向滚动。

### 测试与验证

已实际执行并通过：

```bash
npm run build
BASE_URL=http://127.0.0.1:5182 npm run test:e2e
```

冒烟测试现已覆盖：

- 标题页和四名主角卡。
- 小智新游戏、D-pad 移动、选御三家。
- 1 号道路、野外战斗、答题、战斗结果。
- 刷新后继续游戏与存档恢复。
- 小霞、小遥、小悠的新游戏与存档角色字段。

额外人工验证：

- 真新镇小智、1 号道路小霞。
- 常磐市、宝可梦中心、尼比道馆、月见山洞窟。
- 小茂训练家立绘、小刚道馆战立绘。
- 桌面标题页、四选一角色页、移动横屏角色页和移动横屏战斗。
- v1 存档迁移。

## 尚未完成的工作

- 本轮门前落点与 NPC 标签微调已完成并通过构建、冒烟测试和入口落点验证；当前改动尚未提交。
- 小霞、小刚、妈妈等三帧 NPC 目前只做静态朝向，没有完整四方向行走动画。
- 部分 NPC（如旅行者、采花少女）与训练家立绘使用近似素材，并非完全对应角色。
- 室内地图仍是程序绘制，不是原作像素截图；当前属于“稳定且可读”的折中，不是完整 FireRed 室内复刻。
- 地图仍是逻辑网格上的瓦片拼贴，不是原作整张地图截图；部分区域会有重复纹理感。
- 主要门口落点和 NPC 标签已修正；仍可继续逐像素校正建筑门口与街景比例。

## 修改过的主要文件及修改目的

- `src/game/types.ts`：增加 `PlayerCharacter`、存档主角字段、战斗训练家立绘字段。
- `src/game/core/game-state.ts`：存档 v2、默认主角、v1 迁移、设置主角和显示名。
- `src/game/scenes/PreloadScene.ts`：加载地图人物 spritesheet、训练家立绘、瓦片和建筑。
- `src/game/scenes/WorldScene.ts`：按角色选人物、NPC 映射、户外瓦片、透明建筑、路牌修复、训练家立绘字段。
- `src/game/scenes/BattleScene.ts`：对手侧显示训练家立绘。
- `src/game/ui/ui-manager.ts`：标题页四选一主人公弹窗。
- `src/main.ts`：新游戏先选角色，再重置状态并写入存档。
- `src/styles.css`：主人公选择卡和移动横屏紧凑布局。
- `test/smoke.mjs`：覆盖角色选择、四名主角存档、原有战斗与继续游戏流程。
- `public/world/*.png`：清理建筑透明背景、修正地面/花草/水面素材。
- `public/world/museum.png`：新增尼比博物馆独立建筑图。
- `public/world/grass_c.png`、`grass_d.png`、`water_c.png`、`water_d.png`、`tree_c.png`、`tallgrass_c.png`、`tallgrass_d.png`：新增地形瓦片变体。
- `src/game/data/maps.ts`：常磐市水池从 1 行加宽为 2 行。
- `public/trainers/brendan.png`：补齐小悠训练家立绘。

## 当前实现思路和重要技术决策

- 保留 Phaser 3 + TypeScript + Vite，不重写引擎或场景架构。
- 保留 `26x16` 逻辑网格、碰撞、传送、NPC 和剧情触发，只替换视觉层。
- `TILE = 48`，16x16 原作瓦片按 3 倍整数缩放渲染，避免模糊。
- 九帧人物帧序：0 下、1 上、2 左；3/4 下走、5/6 上走、7/8 左走；向右水平翻转左向帧。
- 三帧人物使用静态正面/背面/侧面，不硬套九帧动画。
- 户外像素化；室内继续程序绘制。这是为稳定性做的刻意取舍，不应误认为室内像素化已完成。
- 建筑按逻辑建筑占位做整数倍缩放，保留原碰撞与门口坐标，不改成整图背景。
- 地形变体按坐标哈希选择；水面按索引轮转且不镜像，避免波纹接缝。
- 建筑名牌使用屏幕空间坐标并逐帧钳制到 HUD 之外。
- 花朵不是独立地形，而是在草地基础上按坐标稀疏叠加。
- 路牌继续由程序绘制，交互逻辑仍读取 `props` 上的 `sign` 文本。

## 已知问题、错误和风险

1. 启动开发服务器前必须确认端口没有旧进程。本轮曾遇到旧 Vite 进程占着 5181，浏览器继续执行旧代码，导致误判立绘位置和移动端布局。验证时改用干净端口 5182。
2. 小霞、小刚、妈妈等三帧素材只有正面、背面、侧面，没有完整行走循环。
3. 部分训练家/NPC 的立绘是近似复用，不是严格角色对应。
4. 室内和建筑比例是逻辑网格适配结果，个别门口、NPC 标签高度仍可继续微调。
5. 户外瓦片仍有轻微重复感，但已从 2 张同图变体扩展到 4 张真实变体；水面、草丛的条带感已消除。
6. 尼比博物馆已有独立建筑图；室内仍未像素化（见下）。
7. `public/world/` 中有一组历史参考素材已提交但未在当前地图加载，后续可用于替换或精修。

## 下一步应该做什么（按优先级）

### P0：美术精修

1. ~~为尼比博物馆准备独立建筑图~~（已完成 2026-12-10）。
2. ~~进一步减少水面、树和草丛的重复平铺感~~（已完成 2026-12-10）。
3. 如继续室内像素化，优先制作研究所、宝可梦中心、道馆三套可靠室内素材；否则维持当前程序绘制。
4. ~~逐场景微调个别 NPC 标签高度与门口落脚点~~（已完成 2026-12-10）。

### P2：角色与动画

1. 如能找到小霞、小刚、妈妈完整九帧行走图，可补齐四方向动画。
2. 替换近似立绘，确保 NPC 名称与训练家立绘对应。

### P3：回归验证

1. 每次改动后运行 `npm run build`。
2. 使用全新端口启动开发服务器，再运行 `BASE_URL=http://127.0.0.1:<port> npm run test:e2e`。
3. 重点截图：标题页、四选一、真新镇、1 号道路、宝可梦中心、洞穴、道馆、训练家战、移动横屏战斗。
4. 手工再测一次 v1 存档迁移，防止后续改动破坏旧进度兼容。

## 继续工作时需要注意的上下文

- 现有项目是 Phaser 3 + TypeScript + Vite，不要换框架重写。
- UI 语言是中文，面向小学三年级。
- 游戏按 FireRed/初代风格制作，已有火箭队、小刚道馆、月见山洞窟剧情。
- 存档使用 `localStorage`；旧单玩家键 `word-pokemon-save-v1` 与玩家存档键 `word-pokemon-save-v1:player:<id>` 兼容保留。当时内部版本为 2，当前版本为 v4，旧 v1–v3 会自动迁移。
- 旧外研社教材 PDF 在仓库根目录，不应提交；`.gitignore` 已包含 `*.pdf`。
- 本轮改动已在工作区完成验证，但尚未提交或推送；提交/推送前需用户明确确认。
- 本次未收到提交/推送指令，因此保持工作区改动，待用户确认后再提交和推送。

## 未验证或仍需人工确认的内容

- 本轮已构建、跑过完整冒烟测试，并截图验证主要场景；不再有“完全未验证”的新业务代码。
- 尚未逐张验证所有 NPC 的对白、全部训练家战和全部地图边缘。
- 已在 Playwright 模拟的 `390×844`、`375×667`、`320×568` 竖屏及 `844×390` 横屏视口验证触摸和横竖屏切换；尚未在真实 iOS/Android 设备上验证。
- 尚未验证提交后的生产部署；当前只验证了本地 Vite 开发服务和生产构建。

## 2026-12-11 教材阶段与对战规则

- 三上 Module 1–10 按地图阶段分配词池：1 号道路 Module 1、常磐市 Module 2、2 号道路 Module 3、月见山洞窟 Module 4、常磐森林 Module 5、尼比市 Module 6–8、宝可梦中心 Module 9–10、道馆 Module 1–10 复习。NPC 可用 `wordModules` 覆盖，战斗快照会保存词池和教材标签。
- 1 号道路与 2 号道路各扩展为 5 个连续场景；场景切换提示只读取并清空一次 `pendingToast`，避免重复弹出。
- 拼写题至少隐藏 50% 字母；所有题目提示同时提供中文引导和 `English clue:` 英文释义。
- 野生宝可梦不能出招，只能用精灵球收服；收服检定改为 6 道题，全部答对必定成功。
- 训练家战伤害缩放后约为 8–12 回合；妙蛙种子、小火龙、杰尼龟、皮卡丘和小拉达拥有独立招式动画。
- `npm run build` 通过。
- `BASE_URL=http://127.0.0.1:5182 npm run test:e2e` 通过，覆盖主线门禁、可见野生宝可梦、pokeball-only catch、6 题收服、训练家队伍战、经验、地图音乐、存档迁移和设置叠层。

## 当前未使用的历史参考素材

以下文件已纳入版本控制，但目前不被 `PreloadScene` 加载；可在后续美术精修中复用，确认无用后再删除：

- `public/world/city_path.png`
- `public/world/grass_plain.png`
- `public/world/gym_wall.png`
- `public/world/house_blue.png`
- `public/world/house_green.png`
- `public/world/route_path.png`
- `public/world/tree_b.png`

以下素材已实际使用并已提交，不要误删：

- `public/trainers/brendan.png`
- `public/world/tallgrass_b.png`
- `public/world/water_b.png`

## 常用命令

```bash
npm install
npm run dev -- --port 5182
npm run build
BASE_URL=http://127.0.0.1:5182 npm run test:e2e
```

如测试浏览器残留过多 headless 进程，可清理：

```bash
kill -9 $(ps -ef | rg 'chrome-linux/headless_shell' | rg -v rg | awk '{print $2}')
```

## 2026-12-17 已完成的设施与地图传送改造

### 商店和宝可梦中心：每个城市统一室内入口

- 真新镇 `pallet` 新增宝可梦中心 `centerPallet` 与友好商店 `martPallet`，均提供可进入建筑、门口 portal 与独立室内地图。
- 常磐市 `viridian` 友好商店补齐 `martViridian` 室内入口；原街头直接购买的 NPC 改为 `viridian-mart-guide` 指路向导，购买统一在室内店员处完成。
- 尼比市 `pewter` 新增友好商店 `martPewter`。
- 三城宝可梦中心与友好商店统一使用 `isIndoor: true` 和室内 `indoor` 音乐，分别配置 `nurse` / `shop` NPC 与返回城镇 portal，入口与返回落点均保证可站立。
- `MapId`、`MAPS`、`MAP_ORDER`、`audio-tracks.ts` 室内音乐映射及相关冒烟断言已同步补齐。

### 世界地图与受控快速传送

- 存档新增 `visitedMaps: MapId[]`，默认包含 `pallet`；旧存档迁移清洗合法地图并至少补入 `currentMap`，当时 `SAVE_VERSION` 保持 `3`（当前为 v4）。
- 进入地图时自动记录到访；进入宝可梦中心时同时解锁所属城市；`goToCenter()` 也会补记到访。
- 地图面板显示当前位置与已到访数量，新增快速传送卡片：已到访城镇和宝可梦中心可传送，当前位置与未到访地点禁用，并明确提示“尚未到访 / 抵达后解锁”。
- 传送只允许前往已到访目标；保留原有 `requireFlag` / `requireFlags` 剧情、森林、洞窟与道馆门禁，不提供绕过入口。
- 传送与门口 portal 复用统一场景切换流程，保存地图、落点、`lastCenter`、音乐与环境状态。

### 验证

- `npm run build` 通过；Vite 仅提示主包 chunk 大于 500 kB，属既有体积警告。
- `BASE_URL=http://127.0.0.1:5191 npm run test:e2e` 通过，覆盖三城建筑/入口/室内 NPC 与落点、旧存档 `visitedMaps` 迁移、已到访/未到访地图传送门禁、存档持久化，以及城镇/室内音乐切换。
- 本轮未提交、未推送。

## 2026-12-17 宝可梦中心经验特训

- 护士界面保留免费恢复全部宝可梦 HP 的按钮，并新增“经验特训 · 金币升级”区域，逐一列出队伍成员的等级、HP、经验、下一级所需经验与金币费用，支持多成员队伍和单成员队伍。
- 固定换算为 `1 金币 = 2 经验`，升至下一级费用为 `ceil((xpToNextLevel(level) - 当前经验) / 2)`；每次点击通过 `grantExperience` 升 1 级，沿用正常最大 HP、学招与进化规则。
- Lv.100 时禁用按钮并显示已满级；金币不足时禁用按钮并明确提示还差多少金币。升级成功立即扣除 `state.coins`、写入存档、刷新 HUD 与特训面板，并播放购买/升级音效。
- 规则位于 `src/game/core/progression.ts` 与 `src/game/core/game-state.ts`（`trainingCostForPokemon`、`xpNeededForNextLevel`、`upgradePokemonAtCenter`），当时未改动 `SAVE_VERSION`（仍为 `3`；当前为 v4）。
- `test/smoke.mjs` 使用独立存档夹具验证 5 只 Lv.1 宝可梦特训、费用公式、升级与存档持久化、窄屏布局、金币不足、Lv.100 禁用及免费治疗回归。
- `npm run build` 通过；`BASE_URL=http://127.0.0.1:5191 npm run test:e2e` 通过。
- 本轮未提交、未推送。
