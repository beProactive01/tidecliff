# 海岛上的日子 · Saltwater Days

[English README](README.en.md)

你在初望屿的南滩醒来，身边只有一封搁浅的信。给渡船打出信号，在白墙港备齐工具，再沿海图驶向盐田、沉船和停转的灯塔。

**《海岛上的日子》是一款第一人称浏览器海岛生存建造游戏。** 在一座座岛上采集物资、搭建营地，驾驶小船找回失联的航线。游戏采用 WebGPU 渲染，目前开放试玩。

![《海岛上的日子》实机短片，依次展示海港、初望屿、浅礁与黄昏海岸](docs/media/tidecliff-gameplay.gif)

## 游戏内容

- **航海与潜水**。驾驶小船穿过外礁，核对航标和水深。潜入初望屿的珊瑚岩谷，在外岛各不相同的断崖、砂洲和环礁里观察热带鱼群。
- **采集与营地**。在林缘采木材和燧石，制作工具、修整船只、搭建营地，并为下一段航程准备水和食物。
- **岛屿调查**。从初望屿前往白墙港、盐叶岛、南礁岛和其他外岛。追查断掉的航线，修复沿途的设备，完成自己的结局。
- **会变化的海岸**。昼夜与潮汐随游玩推进，海雾、阵雨和暴雨会改变能见度和海况。

## 实机截图

| 白墙港长栈桥 | 初望屿南滩 |
| --- | --- |
| ![白墙港的长栈桥和远山](docs/media/whitewall-harbor.jpg) | ![初望屿南滩的木屋、礁石与林缘](docs/media/first-isle.jpg) |
| **初望屿珊瑚岩谷** | **黄昏海岸** |
| ![初望屿珊瑚岩谷里的岩台、海扇和热带鱼群](docs/media/coral-canyon.jpg) | ![黄昏的海湾和林线](docs/media/dusk-coast.jpg) |
| **南礁岛沉船** | **松脊岛吊桥** |
| ![南礁岛近岸的沉船残骸](docs/media/south-reef-wreck.jpg) | ![松脊岛的林中吊桥](docs/media/pine-ridge-bridge.jpg) |

## 本地试玩

下载 [GitHub Release 试玩 ZIP](https://github.com/beProactive01/tidecliff/releases/latest)，解压后在 Windows 双击 `Play-Windows.cmd`，在 macOS 双击 `启动海岛上的日子.command`。启动器会打开默认浏览器。需要支持硬件加速 WebGPU 的浏览器。

### 从源码启动

需要 Node.js 22.12+（也支持 20.19.x）以及支持硬件加速 WebGPU 的浏览器，例如新版 Chrome 或 Edge。Windows 和 macOS 都可用以下命令启动本地开发服务。

```bash
npm ci
npm run dev -- --port 5193 --strictPort
```

打开本地地址后选择「新手开局」或「剧情开局」。第一次进入会编译着色器。在 **Esc → 设置 → 画质** 可以选「低配」「流畅」或「精细（屏幕原生）」。存档按浏览器和本地地址保存。[打开 127.0.0.1:5193](http://127.0.0.1:5193/)

| 操作 | 键位 |
| --- | --- |
| 移动、环顾、跑步 | WASD、鼠标、Shift |
| 互动、登船 | 点按 E |
| 拾取、砍树、采矿 | 长按 E |
| 跳跃或上浮、下潜 | 空格、C |
| 海图、日志、行囊 | M、J、B |
| 钓鱼、设置 | R、Esc |

更多操作请见[试玩说明](试玩说明.md)。运行 `npm run build` 可生成静态试玩文件。

## 参考与致谢

- 海面模拟和 WebGPU 渲染。[Tidewater](https://github.com/dgreenheck/tidewater)
- 水下光照、珊瑚和海底网格。[Abyssal Garden](https://github.com/Noniv/Abyssal-Garden)
- 陆地场景的间接光与地面反射光。[Solstice](https://github.com/SamG-Coder/solstice)

代码按 MIT 许可发布。第三方模型、贴图、字体和录音保留各自的版权声明与许可。[MIT 许可](LICENSE) · [完整署名](CREDITS.md) · [模型来源](public/models/tidecliff/SOURCES.json)
