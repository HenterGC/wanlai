# 万籁 · Wanlai

一个可以走进去听的 3D 声景。戴上耳机，在雨庭小屋开一扇窗，听听院子里的雨声怎样变化。沿着长廊走到街边，或者到池畔小屋，循着落水声找一处座位。

在线试听：[hentergc.github.io/wanlai](https://hentergc.github.io/wanlai/) · 基于 Three.js 和 Web Audio 构建，无 npm 依赖 · [English](#english)

## 试玩

直接打开[在线试听](https://hentergc.github.io/wanlai/)，或在 [Releases](https://github.com/HenterGC/wanlai/releases) 下载离线 HTML，用支持 WebGL 2 的浏览器打开，点击「开始试听」。从左上角切换雨庭小屋、长廊公寓和池畔小屋。

- 点击地面行走。走近电视、风铃和窗户，比较距离、墙壁和开窗对声音的影响。
- 在「布置」里摆放物品，在「环境」里调节天气、灯光和时间。
- 同一浏览器和地址下会保存布置。自选录音只在当前页面使用。

## 从源码运行

使用 Node.js 和 Python 3，无需安装 npm 依赖。执行 `npm run dev`，打开 <http://127.0.0.1:4173/>。Mac 也可运行 `./启动本地试玩.command`。

| 命令 | 用途 |
| --- | --- |
| `npm run build` | 重新生成静态站点目录 `dist/` |
| `npm run preview` | 构建并在本机预览 |
| `npm run build:offline` | 生成单文件试玩页，需要可执行的 esbuild，可用环境变量 `WANLAI_ESBUILD` 指定路径 |

运行 `npm test` 检查语法、场景入口和构建文件。生成离线版后，执行 `node scripts/check.mjs --offline` 核对音频及署名。

从 `src/main.js` 查看交互逻辑，`src/scene.js` 负责场景，`src/audio.js` 处理声音。可用 `?scene=pond-house` 直达池畔小屋。

## 历史与素材

见 [版本索引](VERSIONING.md) 和 [更新日志](CHANGELOG.md)。[Three.js](vendor/LICENSE) 保留 MIT 许可。新闻节选和犬吠录音的署名、改编信息及 CC 许可见 [录音来源](audio/SOURCES.md)。这些许可只适用于对应素材。项目原创部分暂未指定开源许可。

## English

Wanlai is a walkable 3D soundscape built with Three.js and Web Audio, with no npm dependencies. Put on headphones, open a window in the rainy courtyard house, and hear how distance, walls, and open windows change the rain outside. Switch between three scenes from the top-left menu: courtyard house, corridor apartment, and pond house.

- Try it live at [hentergc.github.io/wanlai](https://hentergc.github.io/wanlai/), download the standalone offline HTML from [Releases](https://github.com/HenterGC/wanlai/releases), or run `npm run dev` locally with Node.js and Python 3 (visit `http://127.0.0.1:4173/`).
- Click the ground to walk around. Arrange items in the scene, adjust weather, lighting, and time, and optionally load local audio files (kept strictly in the current page).
- Layout changes are saved in your browser for the same origin. Use `?scene=pond-house` to jump straight to the pond house.
- [Three.js](vendor/LICENSE) uses the MIT license; third-party audio attributions and CC licenses are listed in [audio/SOURCES.md](audio/SOURCES.md). No open-source license has been assigned to the original project code yet.
