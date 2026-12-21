# 配乐与音效设计

更新时间：2026-12-21

## 目标与素材来源

- 目标：让探索音乐更明快、轻松、有元气，战斗音乐更有推进力，同时保持标题、城镇、道路、森林、洞窟、室内、道馆、战斗、Boss 与收服场景的清晰区分。
- 13 首背景音乐直接采用 Kevin MacLeod 创作的现成曲目，按 **Creative Commons Attribution 4.0 International（CC BY 4.0）** 许可使用，音频文件随应用打包在 `public/audio/music/`，运行时不访问外部音乐网站或音乐 API。
- 作者：Kevin MacLeod
- 曲库来源：incompetech.com，`https://incompetech.com/music/royalty-free/music.html`
- 许可协议：Creative Commons Attribution 4.0 International（CC BY 4.0），`https://creativecommons.org/licenses/by/4.0/`
- 游戏设置页的“背景音乐来源”区块展示作者、曲库、许可名称、曲库与许可链接以及全部 13 首曲名；`src/game/core/audio-tracks.ts` 中的 `MUSIC_LICENSE` 是署名信息的单一来源。
- 音频文件内容未做二次剪辑或改调，仅统一为 kebab-case 文件名以便本地打包。
- 26 种游戏音效仍由项目内 Web Audio API 实时分层合成，不使用外部音效素材。

## 曲目一览（13 首）

| 曲目 ID | 游戏场景 | 曲名 | 文件 | BPM | 时长 | 氛围 | 说明 |
| --- | --- | --- | --- | ---: | --- | --- | --- |
| `title` | 标题页 | Life of Riley | `life-of-riley.mp3` | 102 | 03:55 | 明快迎宾 | 原声拨弦与轻快打击乐，适合作为海岸冒险的开场主题。 |
| `town` | 真新镇、常磐市、尼比市等城镇 | Happy Alley | `happy-alley.mp3` | 112 | 01:20 | 活泼街巷 | 木吉他驱动、跳脱轻快的城镇散步曲。 |
| `route` | 道路与世界入口 | Carefree | `carefree.mp3` | 96 | 03:25 | 阳光旅途 | 尤克里里、马林巴与钟琴组成松弛明亮的道路主题。 |
| `forest` | 常磐森林及林间地图 | Enchanted Valley | `enchanted-valley.mp3` | 117 | 03:10 | 奇幻林间 | 钢片琴、长笛与拨弦交织出轻盈俏皮的森林漫步。 |
| `cave` | 洞窟、矿坑与副本 | Dreamy Flashback | `dreamy-flashback.mp3` | 110 | 02:07 | 梦幻洞窟 | 竖琴、钟音与跳音弦乐带来童话式神秘感，避免压迫。 |
| `indoor` | 宝可梦中心、友好商店、研究所 | Cheery Monday | `cheery-monday.mp3` | 102 | 01:20 | 暖心室内 | 拍手、贝斯与钟琴构成轻巧舒适的室内节奏。 |
| `gym` | 道馆建筑内探索 | Glitter Blast | `glitter-blast.mp3` | 100 | 02:58 | 闪耀道馆 | 尤克里里、长笛和钟琴配合俏皮打击乐，为道馆探索蓄力。 |
| `battle` | 野生宝可梦遭遇 | Voxel Revolution | `voxel-revolution.mp3` | 122 | 02:10 | 元气野遇 | 明亮合成器与活泼鼓点，让野生遭遇紧张但不沉重。 |
| `battle-trainer` | 训练家对战 | Monkeys Spinning Monkeys | `monkeys-spinning-monkeys.mp3` | 144 | 02:05 | 机灵对决 | 长笛与拨弦弦乐的循环快板，节奏俏皮、推进感强。 |
| `battle-rocket` | 火箭队对战 | Quirky Dog | `quirky-dog.mp3` | 155 | 02:29 | 捣蛋追逐 | 带爵士摇摆感的轻快追逐曲，突出火箭队的滑稽与狡黠。 |
| `battle-gym` | 道馆挑战 | Fiddles McGinty | `fiddles-mcginty.mp3` | 174 | 03:27 | 热烈道馆 | 风笛、哨笛与舞曲节奏带来凯尔特式热烈道馆战。 |
| `battle-boss` | 副本守关 Boss | Heroic Age | `heroic-age.mp3` | 129 | 01:37 | 英雄首领 | 木管、铜管与打击乐齐奏，明亮豪迈的副本 Boss 战主题。 |
| `catch` | 野生宝可梦收服检定 | Fluffing a Duck | `fluffing-a-duck.mp3` | 122 | 01:07 | 俏皮收服 | 长号与木管奏出诙谐主题，让收服检定轻松又期待。 |

### 选曲思路

- 用户希望背景音乐更欢快，并明确接受直接使用现成音乐；因此本轮放弃此前的程序化原创合成配乐，改用成熟、完整、有真实乐器演奏质感的授权曲目。
- 探索曲以木吉他、尤克里里、原声拨弦、钢片琴、长笛、钟琴与轻量打击乐为主，优先营造阳光、亲切和适合家庭共同游玩的氛围。
- 洞窟曲保留童话式神秘与梦幻色彩，不使用恐怖或压抑的低频铺陈，避免打断儿童探索时的轻松感。
- 战斗曲的 BPM 与鼓点密度整体高于探索曲，并按野生、训练家、火箭队、道馆与 Boss 分为五首独立曲目；收服检定使用诙谐俏皮的主题，形成明确的行为反馈。
- 曲目循环点与原始音频一致，切换时不叠加两首音乐，避免混音浑浊。

### 场景与战斗切换

- 地图探索曲目由 `musicTrackForMap()` 决定；标题、城镇、道路、森林、洞窟、室内与道馆各用独立曲目。
- 战斗曲目由 `musicTrackForBattle()` 按模式选择：`wild → battle`、`trainer → battle-trainer`、`rocket → battle-rocket`、`gym → battle-gym`、`boss → battle-boss`。
- 投出精灵球进入收服检定时切换到 `catch`；刷新后恢复未完成的收服检定仍播放 `catch`；收服失败或进度重置回到对应模式的基础战斗曲；收服成功后保留 `catch` 至结算，返回探索时由世界场景切回地图曲目。
- 同一曲目重复请求不会重头播放；从暂停状态恢复时继续播放当前曲目。

## 播放架构

- 曲目定义集中在 `src/game/core/audio-tracks.ts` 的 `TRACKS`，包含曲名、相对文件路径、BPM、时长、氛围、说明与单曲增益；`MUSIC_LICENSE` 保存作者、曲库、许可名称与链接。
- `src/game/core/audio-manager.ts` 为每首曲目按需创建一个 `HTMLAudioElement`（`loop = true`、`preload = 'auto'`），资源地址通过 `new URL(file, document.baseURI)` 解析，兼容 Vite 子路径与 Electron 的 `app://local`。
- 每个媒体元素只创建一次 `MediaElementAudioSourceNode`，再串联独立 `GainNode`，并入 Web Audio 的 `master` 总线与压缩器；`master` 继续统一管理总音量、静音与单词朗读压低（朗读时降至 28%）。
- 切换曲目时暂停旧曲并回到开头，随后让新曲从头播放；所有 `play()` Promise 均捕获拒绝，避免浏览器自动播放限制或快速切换导致未处理异常。
- 浏览器首次指针或按键交互时恢复 `AudioContext` 并开始当前目标曲目；标签页隐藏时 `suspend()` 会暂停媒体元素与音频上下文，返回后 `resume()` 恢复。关闭背景音乐开关会立即暂停当前曲目，重新开启后继续播放。
- 环境底噪与 26 种音效继续由 Web Audio 实时合成，通过独立音效总线、增益与短室内混响输出；音效不受朗读压低影响。

## 音效设计（26 种）

全部音效 ID 保持不变，由 `synthesizeSfx()` 实时分层合成：

- 界面与探索：`uiClick`、`confirm`、`cancel`、`warning`、`step`、`grass`、`bump`、`dialogue` 使用木质轻敲、拨弦、纸张与布料质感，降低电子提示音感。
- 答题反馈：`correct` 使用竖琴泛音与柔亮和弦，`wrong` 使用低弦与木质闷响，保持清晰但不过分刺耳。
- 遭遇提示：`encounterWild` 与 `encounterTrainer` 使用圆号、定音鼓、弦乐与镲，区分野外遭遇与训练家登场。
- 战斗动作：`attack`、`hit`、`superEffective`、`faint` 使用弓弦噪声、皮革鼓、木质冲击、铜管/弦乐强化与下坠低音，强化命中和效果拔群的层次。
- 收服流程：`catchThrow` 使用投球风声，`catchShake` 使用皮革与木质摇晃，`catchSuccess` 使用竖琴 + 弦乐 + 合唱上行，`catchFail` 使用低音铜管下行。
- 奖励与流程：`heal`、`purchase`、`levelUp`、`victory`、`defeat`、`run` 使用竖琴琶音、弦乐/合唱/圆号和弦、定音鼓与镲，区分治疗、升级、胜利、战败与逃跑。

## 验证与听感验收

- 自动验证：`npm run build` 检查 TypeScript 与生产构建；`npm run test:e2e` 校验 13 首曲目的元数据、唯一曲名与文件名、许可字段、对应 MP3 文件存在且非空，检查地图与五种战斗模式映射，并在浏览器运行时依次请求全部 13 首曲目和 26 个音效，确认最终 `town` 曲目处于播放状态、`AudioContext` 为 `running`；设置页测试同时检查署名区块文本与两个许可链接、关闭音乐后暂停以及重新开启后恢复播放。
- 听感限制：自动测试只能验证素材完整性、映射、播放状态与运行稳定性，无法替代人耳对旋律、响度与场景匹配度的判断；命令行环境无法实际试听，最终听感需在浏览器中通过独立音乐/音效音量滑杆与各场景实际确认。
- 调整入口：曲目元数据、增益、来源许可与场景映射在 `src/game/core/audio-tracks.ts`；媒体播放、总音量、朗读压低、环境音与音效合成在 `src/game/core/audio-manager.ts`；音频文件位于 `public/audio/music/`。
