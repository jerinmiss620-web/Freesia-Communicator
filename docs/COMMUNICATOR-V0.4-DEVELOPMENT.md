# 通讯侠 v0.4 开发与仓库审计

开发基线为 main 的 Core v0.3.38 / Loader 0.1.9 / Bootstrap 1.0.8。当前候选版本为独立 Test Core v0.3.39。

## 阶段 1：仓库审计

分支比较（main...branch）：

| 分支 | ahead | behind | 决策 |
|---|---:|---:|---|
| fix-checkbox-style-isolation-v0.3.36 |0|80|已包含，候选删除|
| fix-v0.3.35-esm-import-entry |0|81|已包含，候选删除|
| release-bootstrap-1.0.8-final |0|2|已包含，候选删除|
| release-v0.3.35 |0|90|已包含，候选删除|
| test/bootstrap-core-direct |0|32|已包含，候选删除|
| fix/bootstrap-loader-idb-migration |11|109|分叉，核对有效内容|
| release-bootstrap-1.0.8 |23|24|被 PR #9 替代，仍核对差异|
| test/bootstrap-rebuild |2|32|分叉，核对|
| test/indexeddb-storage-fix |19|110|分叉，核对|
| test-bootstrap-rebuild |35|32|分叉，核对|
| test-bootstrap-rebuild-verify |59|32|分叉，核对|
| test-bootstrap-toast-cleanup |100|32|分叉，核对测试用例|
| test-direct-esm-import |29|80|分叉，核对|

不删除旧公开入口或清单引用的快照，不变更现有安装包、脚本 ID 或远程入口。5 个零 ahead 分支是删除候选，但连接器没有 Git ref 删除操作；8 个分叉分支不得盲删，仍需检查其唯一提交和引用。

## 阶段 2：回底
- renderMessagesConversation 重绘时保留同一聊天的阅读锚点，不再无条件把阅读位置拉到底部。
- 滚动离开最新消息时显示回底按钮；设置独立保存，默认开启。
- 新聊天首次打开仍定位最新消息。保留现有 80 条渲染边界，本轮不声称实现历史分页。

## 阶段 3：时间
- 复用消息 createdAt 格式化；真实时间感知开启时，正文桥接及通讯上下文包含设备本地日期时刻和时区边界。
- 明确区分设备现实时间、角色所在地时间和剧情时间；关闭开关后移除时间戳。
- 不新增注入 ID。

## 阶段 4：独立通讯记忆
- 以当前酒馆聊天的 chatMetadata 保存摘要，原始消息不删除。
- 统一用于私聊回复、主动联络与正文同步。
- 默认自动总结关闭；用户显式开启后默认 60 条未总结消息触发，保留最近 20 条，每批最多 40 条。
- 摘要最多 6000 字符，未总结原文预算最多 24000 字符。
- 支持手动总结、继续分批总结、重新总结、查看、编辑和清除；独立 AI 预设。
- 使用消息 ID、角色、内容、时间戳及覆盖顺序验证摘要。编辑、删除、重生成、导入、时间感知或设备时区变化造成覆盖不一致时拒绝使用旧摘要；失效摘要仅只读展示，可重新总结或清除。
- API 失败、保存失败、切换聊天、停用或取消时拒绝过期写入，失败不覆盖旧的有效摘要。
- 自动总结会额外消耗 API 额度，故默认关闭。

## 阶段 5：独立 Test 发布链
- 候选版本：Core v0.3.39，固定源码快照为 core/v0.3.39/Freesia-Messenger.js，source_commit 固定为 195f812be370cffbf0e77e4f24428e2155d3c045。
- channels/test.json 指向独立、不可变的 Test 源码；latest.json 和 core/current 仍保持 Stable v0.3.38。
- Test 发布校验必须独立核对源码语法、SHA-256、UTF-8 字节长度、版本号、固定 Commit URL 与 release.json；不得要求 Test 清单镜像 Stable。
- PR 自动化包含记忆上下文、失效、失败和过期写入回归测试。
- 尚需 ST / TT 2.4 实机验收，尤其是 iOS 滚动、重绘、摘要 API 失败与聊天切换；通过后才考虑晋升 Stable。
- Bootstrap 1.0.8、Loader 0.1.9、现有 ESM 安装包、脚本 ID 和 Stable 正式入口保持不变。
