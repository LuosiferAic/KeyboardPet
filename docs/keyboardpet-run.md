# KeyboardPet 菲菲 — 运行说明

Windows 优先的透明置顶桌宠。源码与本说明的用户可读副本同步于 Project Library。

## 快速开始（推荐在 Windows 上）

```bash
cd keyboardpet   # 或本仓库根目录
npm install
npm run dist
```

产物：

- `release/KeyboardPet-Feifei-*-portable.exe` — 便携版
- `release/win-unpacked/` — 解压即用目录

开发调试：

```bash
npm install
npm run dev
```

状态机单测：

```bash
npm test
```

## 功能验收

1. 打字 → 左右爪交替 + 按键音（托盘可静音）
2. 鼠标移动 → 眼神跟随
3. 点击头部 → 摸头（眯眼 / 耳抖）
4. 拖动窗口 → 关闭后位置恢复
5. 空闲约 60 秒 → 睡觉；键鼠唤醒
6. 全局钩子失败 → 应用不退出，仍可拖动/摸头；提示「输入监听未启动」

## 钩子说明

默认使用可选依赖 `uiohook-napi`。若本机无法编译原生模块：

- 应用自动回退到光标轮询（仅眼神跟随）
- 全局键盘驱动打字动画不可用，但本体互动正常
- 在 Windows 安装 [VS Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) 后重新 `npm install` 通常可恢复完整钩子

Linux 云环境交叉打包 Windows 时设置了 `npmRebuild: false`（无法交叉编译原生模块）。**请在目标 Windows 机器上再执行一次 `npm i && npm run dist`**，以生成本机可用的 `uiohook-napi` 二进制。

## 托盘

右键托盘图标：显示/隐藏、静音、退出。
