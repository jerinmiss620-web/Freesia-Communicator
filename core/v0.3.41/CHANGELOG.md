# Freesia Messenger v0.3.41 · Test

## 手动更新入口

- 在酒馆助手「通讯侠」扩展折叠内容新增「软件更新」区域和「立即检查更新」按钮。
- 按钮直接调用现有 Remote Loader 的 checkRemote() / getInfo() / loadRemote()，使用用户当前 Stable / Test 通道。
- 远程清单与 Core 源码仍由 Loader 下载并校验 SHA-256、UTF-8 字节长度；安装前仍保留原生确认与 Last Known Good 回滚保护。
- 检查到无更新时显示 Loader 检查结果；下载、校验或安装失败时显示具体状态，不静默失败。
- Loader 未就绪时明确提示安装方式或运行状态，不尝试绕过 Bootstrap / Loader。

## 发布链修复

- 修正 Test v0.3.40 的发布清单：原 source_commit 指向的固定源码与清单中的 SHA-256 / 字节长度不一致，会导致 Loader 拒绝该版本。
- 将 v0.3.40 正确的固定源码摘要与 UTF-8 字节长度写入 adoptable_releases，保留安全回滚/接管能力。

## 保持不变

- 不改 Permanent Bootstrap、Remote Loader Runtime、Stable Core、Stable ESM 静态入口。
- 不修改通讯数据结构、聊天记录、主动联络逻辑或记忆数据。
