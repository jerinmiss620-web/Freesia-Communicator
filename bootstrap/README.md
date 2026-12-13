# Freesia Messenger Permanent Bootstrap

通讯侠采用单入口更新链：酒馆助手只启用 Permanent Bootstrap；Bootstrap 管理 Remote Loader，Remote Loader 管理 Core。不要把 Loader 或 Core 再作为第二个独立启动脚本启用。

## 当前正式版本

- **Stable Bootstrap：** 1.0.9
- **Stable Remote Loader：** 0.1.9
- **Stable Core：** 0.3.80
- **Test Core：** 0.3.81
- **正式安装包：** [Freesia Messenger Permanent Bootstrap 1.0.9](../install/Freesia-Messenger-Permanent-Bootstrap-1.0.9.json)

## 更新链

1. Bootstrap 1.0.9 从 `main/loader/latest.json` 检查远程 Loader。
2. Loader 0.1.9 默认读取 `main/latest.json`；用户明确选择 Test 通道时读取 `main/channels/test.json`。
3. Loader 校验 Core 源码的 SHA-256 与 UTF-8 字节长度，再按 Last Known Good / Previous 机制更新与回滚。
4. 通讯侠折叠控制中心可选择 Stable / Test 通道；切换由 Loader 保存并二次确认，不需要重新导入 Bootstrap。

## 本次正式发布

详见 [Bootstrap 1.0.9 更新说明](CHANGELOG-1.0.9.md)。

- 远程 Loader 优先，缓存仅作为已验证的离线回退。
- 旧 Loader 忙碌时等待其完成当前操作，不强行中断。
- 合并迁移期间旧版本提示，避免旧清单误报。
- 防止远程 Loader 低于已验证本地缓存时发生降级。
- 启动和重试不再显示进度横幅；无更新不弹窗，仅在 Core 实际更新成功后提示。
- 保留原 Stable Bootstrap 脚本 ID、Core API、聊天数据和用户设置。

## 安装与迁移

- 导入正式安装包并启用。
- 只保留一份 Permanent Bootstrap 作为入口；不需要另外启用 Loader。
- 若之前使用独立旧 Loader / Core 入口，按迁移提示停用旧入口，避免并行启动。
- 不要为更新通讯侠清除站点数据、IndexedDB、localStorage 或聊天记录。

## 更新通道

- Stable 默认读取 `main/latest.json`。
- Test 读取 `main/channels/test.json`。
- 通道选择位于通讯侠折叠控制中心的「软件更新」区域，由 Remote Loader 0.1.9 的 `setChannel()` 管理。
- 选择后会重新检查所选通道；跨通道降级需要明确确认，源码校验和回滚机制不变。

## 验证

- Bootstrap 1.0.8 的旧更新链曾在 TT 实机完成验收；Bootstrap 1.0.9 的静默启动改动已纳入 CI，ST / TT 实机回归仍待验收。
- 发布工作流检查 Bootstrap / Loader / Core 版本、入口地址、SHA-256、字节长度、脚本 ID 与 JavaScript 语法。
- 其它 Android 设备、ST 与 iPhone Safari 仍建议按实际环境回归。
