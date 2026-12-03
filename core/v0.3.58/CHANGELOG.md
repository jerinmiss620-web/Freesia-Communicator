# Freesia Messenger v0.3.58 · Stable

- 在通讯侠折叠控制中心加入 Stable 正式版 / Test 测试版更新通道选择器。
- 选择当前通道后立即同步 Loader 实际通道状态；切换会由 Remote Loader 二次确认并保存在本设备。
- 切换通道后重新检查远程版本；手动安装继续使用 SHA-256、UTF-8 字节长度、Last Known Good 与 Previous 回滚保护。
- 支持从较高版本 Test 切回较低版本 Stable：只有用户明确切换通道并确认后才允许降级。
- 保留联系人、聊天、私聊和其它业务存储键；不更改 Bootstrap 1.0.8 / Remote Loader 0.1.9 安装契约。
