# Freesia Messenger v0.3.53 · Test

## 联系人页面回归修复

- 修复联系人列表渲染时引用块级作用域内 `disabled` 辅助函数导致的 `ReferenceError`。
- 修复 AI 提取候选结果页相同的作用域错误。
- 将按钮禁用属性辅助函数提升到联系人渲染函数作用域；不更改联系人数据键、数据结构或已有聊天记录。
- 保留 v0.3.52 的多人、模拟器、群聊上下文与联系人私聊隔离行为。

## 验证

- 新增实际执行联系人列表、空列表、AI 候选页和来源选择页的运行时回归测试。
- 测试确认既有联系人仍从当前聊天 `chatMetadata` 读取，渲染不会改写或删除保存数据。
- 仅推进 Test Core v0.3.53；Stable Core v0.3.47、Remote Loader v0.1.9 与 Permanent Bootstrap 1.0.8 不变。
