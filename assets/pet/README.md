# 菲菲分层资源

首版渲染使用 Canvas 矢量分层（见 `src/renderer/pet/scene.ts`），不强制依赖本目录位图。

可替换接口（同锚点即可热换）：

| 层 | 建议文件 | 说明 |
| --- | --- | --- |
| keyboard | `keyboard.png` | 底部键盘 |
| body | `body.png` | 身体 / 颈毛 |
| head | `head.png` | 头（含 M 纹） |
| eyes-open | `eyes-open.png` | 睁眼 |
| eyes-closed | `eyes-closed.png` | 闭眼 / 睡 |
| ear-left / ear-right | `ear-*.png` | 双耳 |
| paw-left / paw-right | `paw-*.png` | 左右爪 |

参考照片：`media/feifei-reference.jpg`（Project Library）。
Live2D 接入时仅替换表现后端，状态机与 IPC 保持不变。
