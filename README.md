# KeyboardPet 菲菲（Windows 首版）

透明置顶的半身打字机桌宠「菲菲」。全局键鼠驱动爪击与眼神跟随；托盘可显示/静音/退出。

## 功能

- 透明、无边框、始终置顶窗口（约 320×280）
- 系统托盘：显示/隐藏、静音、退出
- 全局键盘/鼠标旁路监听（不拦截系统输入）
- 分层半身立绘：打字爪击、眼神跟随、点击摸头、空闲睡觉
- 轻量按键/点击音效（默认开，托盘可关）
- 拖动记住位置（`electron-store`）

**首版不做：** Live2D、养成、语音、云同步、完整设置面板。

## 环境要求

- Node.js 20+（推荐 22）
- Windows 10/11 x64（目标平台）
- 全局钩子依赖原生模块 `uiohook-napi`（需能编译或使用预编译二进制）

## 开发

```bash
npm install
npm run dev
```

单元测试（状态机）：

```bash
npm test
```

## 打包（Windows）

在 **Windows** 上：

```bash
npm install
npm run dist
```

产物目录：`release/`

- 便携版：`KeyboardPet-Feifei-*-portable.exe`
- 解压目录：`release/win-unpacked/`

仅生成目录（不打 portable）：

```bash
npm run dist:dir
```

> 当前若在 Linux/macOS CI 或无 Windows 签名环境，可只执行 `npm run build` 验证主进程/渲染编译；完整 `.exe` 请在 Windows 上 `npm run dist`。

## 钩子失败时的行为

若 `uiohook-napi` 安装/编译失败或运行时无法启动：

1. 应用**不会退出**
2. 会提示「输入监听未启动」
3. 回退：用 Electron `screen.getCursorScreenPoint` 轮询实现眼神跟随
4. 仍可：拖动、点击摸头、托盘静音/退出

可选排查：

```bash
npm install uiohook-napi --save-optional
# Windows 需 windows-build-tools / VS Build Tools（若无预编译包）
```

若必须换库，可替换 `src/main/inputHook.ts` 中的动态 `import('uiohook-napi')`，保持向渲染进程发送 `pet:input` 事件即可。

## 目录结构

```
src/main/          窗体、托盘、设置、钩子
src/preload/       安全 IPC bridge
src/renderer/pet/  状态机、场景、音效
src/shared/ipc.ts  事件类型
assets/            图标、音效、可替换立绘说明
```

## 验收清单

1. 打字时爪交替动且有音效（可静音）
2. 鼠标移动时眼神跟随
3. 点击头部有摸头反应
4. 可拖动，重启后位置恢复
5. 空闲约 60s 睡觉，活动唤醒
6. 钩子失败时仍可手动互动
