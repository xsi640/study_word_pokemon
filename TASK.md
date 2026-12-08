# 单词宝可梦：美术升级任务交接

更新时间：2026-12-08

## 当前任务目标

在现有“单词宝可梦”单机网页游戏上做美术与角色升级：

- 解决当前程序绘制地图、手绘 SVG 人物“不好看”的问题。
- 使用宝可梦 GBA 相关素材替换地图人物、训练家立绘和场景表现。
- 增加可选主人公：至少小智、小霞，并建议提供小遥、小悠。
- 保持现有玩法不变：轻探索、草丛遇敌、答题攻击、收服、训练家/火箭队战、道馆、山洞、实时存档。
- 用户明确表示本项目不公开发行，不需要为当前用途处理版权限制。
- 用户要求这轮工作先暂停，今天不再实现新功能；下次从本文件继续。

## 当前代码与 Git 状态

- 仓库根目录：`/mnt/d/develop/github/xsi640/study_word_pokemon`
- 最近业务提交：`d3bb096 feat: add word Pokemon adventure demo`
- 该提交此前已推送到 `origin/main`。实际推送命令曾使用：
  `git push git@github.com:xsi640/study_word_pokemon.git main`
- 当前 tracked 业务代码没有任何未提交修改，也没有 staged 修改。
- 当前工作区只有以下未跟踪素材目录：
  - `public/overworld/`
  - `public/trainers/`
  - `public/world/`
- `TASK.md` 是本次交接新增文件；创建后应通过 `git status` 确认它和其他素材的状态。

## 已完成的工作

### 已提交的现有游戏功能

`d3bb096` 中已经具备：

- Phaser 3 + TypeScript + Vite 的 Web 游戏。
- 真新镇、研究所、1 号道路、常磐市、常磐宝可梦中心、2 号道路、月见山洞窟、常磐森林、尼比市、尼比宝可梦中心、尼比道馆。
- 选御三家、草丛遇敌、抓宝可梦、训练家战、火箭队战、馆主小刚。
- 战斗招式题、收服三题、单词图鉴、掌握度/错词权重、金币、商店、治疗。
- `localStorage` 实时存档，包含战斗中恢复与收服中断恢复。
- 桌面和移动端 UI、横屏/竖屏适配、现有冒烟测试。
- 之前已验证 `npm run build` 和 `npm run test:e2e` 通过。

这些是现有可用版本，不要把当前美术素材实验误认为已经接入游戏。

### 本轮已下载并检查的素材

`public/overworld/`：FireRed 地图人物 PNG，每帧名义尺寸 `16x32`。

- `red_normal.png`：小智，144x32，9 帧。
- `rs_may.png`：小遥，144x32，9 帧。
- `rs_brendan.png`：小悠，144x32，9 帧。
- `misty.png`：小霞，48x32，3 帧。
- `brock.png`：小刚，48x32，3 帧。
- `mom.png`：妈妈，48x32，3 帧。
- `nurse.png`：乔伊，64x32，4 帧。
- `prof_oak.png`、`blue.png`、`rocket_m.png`、`rocket_f.png`、`youngster.png`、`bug_catcher.png`、`clerk.png`、`woman_1.png` 等 NPC/训练家素材。

已确认九帧人物帧序（以 `red_normal` 为准）：

- 0：面朝下
- 1：面朝上
- 2：面朝西/左
- 3：向下走 A
- 4：向下走 B
- 5：向上走 A
- 6：向上走 B
- 7：向西走 A
- 8：向西走 B
- 向东使用向西帧水平翻转。

`misty.png`、`brock.png`、`mom.png` 等三帧素材不是完整九帧行走图，不能照搬九帧索引。小霞三帧目测为正面、背面、侧面；应做静态朝向或简单朝向切换，不能硬套完整四方向动画。

`public/trainers/`：Showdown 80x80 训练家立绘，已经下载。

- 主角可用：`red.png`、`misty.png`、`may.png`。
- 小悠立绘尚未下载到仓库；检查时曾临时下载到 `/tmp/brendan.png`，但这不是仓库资产。
- 其他可用：`brock.png`、`blue.png`、`oak.png`、`rocketgrunt.png`、`youngster.png`、`bugcatcher.png`、`nurse.png`、`mom-johto.png` 等。

`public/world/`：从 FireRed 截图中裁出的试验性地砖/建筑素材。

- 包含草地、道路、沙地、草丛、树、水、洞穴地面、道馆地面等 `16x16` 瓦片。
- 包含 `house_red`、`lab`、`center`、`mart`、`gym_pewter`、`gym_rock` 等建筑截图。
- 还包含 `public/world/interiors/` 下的室内试验瓦片/室内截图。
- **这些是半成品试验素材，尚未接入代码，且部分裁剪明显不可靠。**

### 本轮已经做过的分析

- 用图像放大检查了九帧主角和三帧 NPC 的实际朝向。
- 参考了 FireRed 真新镇、1 号道路、常磐市、尼比市、常磐森林、月见山洞窟、尼比道馆的地图截图。
- 将当前代码的 `TILE = 48`、地图 `26x16` 网格与 16x16 原作瓦片进行了对照，确定最稳妥方案是保留逻辑网格、把 16x16 素材放大到 48x48 渲染。
- 确认现有地图逻辑、碰撞、传送、NPC 坐标不应为了换成截图底图而大改。

## 尚未完成的工作

- 没有修改任何业务代码。
- 没有把 `public/overworld/` 的地图人物接入 `PreloadScene` / `WorldScene`。
- 没有增加主角选择状态、UI、存档字段和旧存档迁移。
- 没有把 `public/trainers/` 接入战斗场景。
- 没有完成地图瓦片化渲染，当前游戏仍使用 `WorldScene` 中的程序绘制建筑和地形。
- 没有做新的截图验收、构建或冒烟测试。
- 没有提交或推送本轮素材。

## 修改过的主要文件及修改目的

### 已跟踪业务文件

本轮没有修改任何已跟踪业务文件。不要误以为 `src/` 已有未提交的美术代码。

### 本轮新增的未跟踪文件

- `public/overworld/*.png`
  - 目的：FireRed 地图人物/ NPC 精灵，替代当前 SVG 小人。
- `public/trainers/*.png`
  - 目的：战斗训练家立绘、标题页角色展示、主角选择卡片。
- `public/world/*.png`
  - 目的：从原作截图裁出的试验瓦片和建筑，供后续地图像素化渲染。
- `public/world/interiors/*.png`
  - 目的：室内场景瓦片/截图试验。
- `TASK.md`
  - 目的：下一次 Agent 会话的交接说明。

## 当前实现思路和重要技术决策

### 保留 Phaser 逻辑地图

不建议直接把 FireRed 整张地图截图当背景后重写碰撞。当前游戏的地形数组、NPC 坐标、传送点和剧情触发都与 `26x16` 逻辑网格绑定，直接换截图底图很容易破坏门口、NPC、草丛和传送判定。

推荐做法：

- 保留 `TILE = 48` 的逻辑网格。
- 用 16x16 原作瓦片素材放大到 48x48 渲染。
- 建筑可以使用裁出的原作建筑图，但必须校正到逻辑建筑占位范围。
- 草地/道路/树/水/草丛等先用少量干净瓦片平铺，效果会比程序绘制更接近 GBA。

### 主角选择与存档

建议新增：

- 类型：`PlayerCharacter = 'red' | 'misty' | 'may' | 'brendan'`。
- `GameState.playerCharacter`，默认 `'red'`。
- 标题页“新的冒险”后、世界场景开始前显示四选一角色卡。
- 小智、小遥、小悠使用九帧行走图。
- 小霞使用三帧素材；建议正/背/侧静态朝向，移动时做轻微上下浮动，避免错误帧。
- 读取旧 v1 存档时必须回填 `playerCharacter: 'red'`，不能直接因为版本不同清空旧进度。

### 素材加载

必须使用：

`${import.meta.env.BASE_URL}overworld/red_normal.png`

不要硬编码 `/overworld/...`。人物加载使用 Phaser spritesheet：

`this.load.spritesheet(key, url, { frameWidth: 16, frameHeight: 32 })`

渲染时按地图 TILE 缩放。当前常见比例约为 `48 / 16 = 3` 倍；需结合 `origin(0.5, 0.9)` 调整落脚点。

### NPC 映射建议

当前 `NpcDefinition.sprite` 的旧值需要映射到新纹理 key：

- `mom` -> `mom`
- `oak` -> `prof_oak`
- `blue` -> `blue`
- `youngster` -> `youngster`
- `bugcatcher` -> `bug_catcher`
- `nurse` -> `nurse`
- `shopkeeper` -> `clerk`
- `rocket` -> `rocket_m`
- `girl` -> `woman_1` 或 `little_girl`
- `brock` -> `brock`
- `sign` 可继续使用现有程序绘制或保留 SVG，不要强行用人物素材。

### 战斗训练家立绘

现有 `BattleScene` 只有宝可梦精灵。建议在对手侧或卡牌边缘增加中小尺寸训练家立绘：

- 小刚：`brock.png`
- 火箭队：`rocketgrunt.png`
- 小茂：`blue.png`
- 普通训练家：`youngster.png` / `bugcatcher.png`

立绘不要压住 HP 卡和招式按钮。移动端尺寸要单独缩小。

## 已知问题、错误和风险

1. `public/world/` 是试验素材，不是可直接信任的成品：
   - `lab.png` 只有 147 bytes，明显是裁到了空白或错误区域。
   - `house_red.png` 裁剪边缘混入了地面/其他建筑的一部分。
   - `gym_pewter.png` 裁剪范围包含草地/树木，不能直接贴到道馆建筑上。
   - `center.png`、`mart.png` 需要重新核对边缘和透明背景。
   - `interiors/` 内有多套命名重复的试验文件（`floor`、`floorA`、`wall`、`wallA` 等），下次应清理，只保留实际使用的一套。
2. 当前 `public/world/` 截图是 RGB 非透明 PNG；建筑直接叠加会带背景色，需要重新裁切或做透明背景处理。
3. 小霞、小刚、妈妈等三帧素材没有完整四方向行走；错用帧会显示背面/侧面错位。
4. 主角选择涉及存档结构。必须做 v1 兼容迁移，不能直接清空已有玩家进度。
5. 现有冒烟测试默认点击 `#title-new` 后立即检查世界地图；若新增“选主角”步骤，需要同步修改 `test/smoke.mjs`。
6. 当前 `WorldScene` 的 NPC 位置、建筑门口和地图坐标是为程序绘制布局设计的；换成原作建筑图后需逐个校正，不要只替换图片。
7. 战斗 UI 已有固定布局，新增训练家立绘可能遮挡敌人卡片、HP 条或招式区，需要截图检查 1280x720 与 844x390。
8. 现有 dev server 可能仍在运行，使用前先检查端口，避免旧进程和测试进程互相干扰。

## 下一步应该做什么（按优先级）

### P0：先整理素材可信度

1. 重新裁切/验证 `public/world/`：
   - 删除明显错误和重复的试验瓦片。
   - 建筑图统一为透明背景，边缘不能混入草地或道路。
   - 至少准备一套可用的草地、道路、树、水、草丛、洞穴地面、道馆地面。
2. 补充小悠的 `public/trainers/brendan.png`，或决定不提供小悠以避免缺图。
3. 用一张简单的角色选择布局截图确认 16x32 地图人物放大到 48px 网格后的视觉大小。

### P1：接入主角选择

1. 在 `src/game/types.ts` 增加 `PlayerCharacter` 和 `GameState.playerCharacter`。
2. 更新 `src/game/core/game-state.ts` 的默认值、存档读取和旧存档迁移。
3. 在标题/开局流程增加四选一 UI；推荐 DOM UI，复用当前漫画风弹窗。
4. 将选择结果写入 state 并 `saveNow()`。
5. 更新冒烟测试，覆盖选择角色后进入世界场景。

### P2：替换地图人物

1. 在 `PreloadScene` 加载 `red_normal`、`rs_may`、`rs_brendan`、`misty` 等 spritesheet。
2. 为九帧角色创建 down/up/left/right 行走动画。
3. 小霞采用三帧静态朝向方案。
4. 将 `WorldScene.createPlayer()` 从 `'hero'` 改为按 `state.playerCharacter` 选择纹理/动画。
5. 将 `createNpcs()` 的旧 sprite key 映射到新的 overworld 纹理。
6. 检查 NPC 名字标签、`origin`、深度排序和交互热区。

### P3：地图像素化

1. 用 `/public/world` 的干净瓦片替换 `drawTile()` 中的纯色块。
2. 先只替换地面/道路/树/水/草丛，不要一次重写整张地图。
3. 建筑使用透明建筑素材，按 `BuildingDefinition` 的逻辑占位缩放/定位。
4. 保留现有碰撞、传送、NPC 和草丛遇敌逻辑。
5. 真新镇、1 号道路、常磐市、尼比市、山洞优先；室内若缺少可靠素材，可暂留现有风格。

### P4：战斗和标题美术

1. 战斗场景增加训练家立绘。
2. 标题页加入训练家立绘/角色选择预览。
3. 适当减少当前手绘感强的装饰，统一为 GBA 像素风 + 少量漫画 UI。
4. 截图检查桌面和移动端。

### P5：验证和提交

1. `npm run build`
2. `npm run dev -- --port 5180`
3. `BASE_URL=http://127.0.0.1:5180 npm run test:e2e`
4. 截图检查标题、主角选择、真新镇、1 号道路、战斗、道馆。
5. 只有用户明确要求提交/推送时再执行 Git 操作。

## 继续工作时需要注意的上下文

- 用户今天明确要求“暂时结束当前工作”，不要继续开发新功能。
- 当前没有业务代码 diff；看到的素材目录都是未跟踪文件。
- 现有项目是 Phaser 3 + TypeScript + Vite，不要换框架重写。
- UI 语言是中文，面向小学三年级。
- 游戏按 FireRed/初代风格制作，已有火箭队、小刚道馆、月见山洞窟剧情。
- 存档使用 `localStorage`，键名是 `word-pokemon-save-v1`，版本为 1。
- 教材 PDF 在仓库根目录，但不应提交；`.gitignore` 已包含 `*.pdf`。
- 不要提交 `node_modules/`、`dist/` 或 PDF。
- 用户之前要求过“提交和推送”，但本轮明确要求暂停；下次如需提交，先确认用户是否再次授权。

## 未验证代码标注

- 本轮没有新增或修改业务代码，因此没有“新业务逻辑已实现但未测试”的情况。
- `public/world/` 的素材没有经过 Phaser 加载和画面验证。
- 主角选择、精灵接入、战斗立绘、地图瓦片化均仍属于计划，不是已完成代码。
- 现有 `npm run build` / `npm run test:e2e` 的结果来自上一次已提交版本，不代表本轮素材已经验证，因为本轮尚未接入素材。

## 常用命令

```bash
npm install
npm run dev -- --port 5180
npm run build
BASE_URL=http://127.0.0.1:5180 npm run test:e2e
```

如测试浏览器残留过多 headless 进程，可清理：

```bash
kill -9 $(ps -ef | rg 'chrome-linux/headless_shell' | rg -v rg | awk '{print $2}')
```

