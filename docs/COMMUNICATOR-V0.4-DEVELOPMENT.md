# 通讯侠 v0.4 开发与仓库审计
基线 main 44e6daf8d7255a1cd41e830cc45c7d65bcc50de5；正式 Core 0.3.38 / Loader 0.1.9 / Bootstrap 1.0.8。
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
不删除旧公开入口或清单引用的快照，不变更现有安装包、脚本 ID 或远程入口。已包含分支仍须确认没有外部 URL 依赖；本审计不等于已执行删除。当前连接器没有删除 Git refs 的操作。
## 阶段 2：回底
修复 renderMessagesConversation 每次重绘强制回底，保留同会话阅读位置，回底按钮独立开关、默认开启；无轮询。新会话初次打开回底。保持现有 80 条渲染边界，本轮不假装实现完整历史分页。
## 阶段 3：时间
正文桥接复用消息 createdAt 格式化，开启真实时间感知时带日期时刻、设备时区及现实/剧情时间边界；关闭即刷新移除时间。正常生成开始时重建，不创建额外注入 ID。
## 阶段 4：记忆
独立 per-chat metadata，按消息 ID、内容及顺序验证覆盖范围；保留原文。增量总结默认建议阈值 60/保留 20，自动总结需明确启用（额外 API 消耗）；手动总结、查看、编辑、重建、清除，独立 AI 预设。总结失败不推进覆盖；编辑、删除、重生成、导入及清空必须验证或失效旧摘要。切换会话/取消请求后拒绝过期写入。共享给私聊、主动联络及正文，保持独立内容生成隔离。
## 阶段 5：验收
验证 ST/TT 2.4、回底与阅读位置、开关、时间、摘要覆盖/失效/并发/备份、跨会话注入清理；通过语法、自动化及发布链校验后才发布 Test，实机验收后晋升 Stable。禁止通过换安装包解决更新问题。旧 ESM 和 Bootstrap 两个已公开入口均须保持。
