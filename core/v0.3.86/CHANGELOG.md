# Freesia Messenger · 通讯侠 · Core v0.3.86（Test）

基于 Test `v0.3.85`（Stable `v0.3.84` 保持不变）。

## 移除撤回功能
- 彻底移除消息「撤」字按钮、撤回状态渲染、偷看逻辑及相关 CSS 与提示词，避免与 AI 能力不对等和无图标割裂感。

## 角色主动发红包 / 送礼物 + 零钱余额与账单
- **角色主动发送**：私聊回复（`buildPhoneReplyPrompt`）和主动联络（`buildProactivePrompt`）均支持以下标签，由共享解析器 `parseInteractiveReplyTags` 自动渲染为互动卡片：
  - `[FM_TRANSFER:金额|可选备注]`：Char 主动发红包/转账
  - `[FM_GIFT:delivery或gift|品名|可选备注]`：Char 主动点外卖/送小礼物
  - `[FM_GIFT_ACTION:accept|decline]`：Char 收下或退回 User 发的红包（退回时自动退款并记录账单）
- **User 领取/婉拒**：Char 发来的红包/转账/礼物卡片内直接显示 **「领取红包 / 收下」** 和 **「退回 / 婉拒」** 按钮。
- **零钱钱包（`WALLET_DATA_KEY`）**：按聊天独立保存在 `chatMetadata`；可在私聊 `＋ → 礼物/转账` 面板顶部或任何红包卡片右下角点击 **「查看零钱 / 查看账单」** 打开钱包弹窗，查看实时余额、收支流水，并支持快捷充值 `+¥100` / `+¥520`、自定义余额与清空账单。

## 模拟照片 / 图片卡片升级
- 私聊与动态中的 `.fm-photo-card` 升级为带 **「图片 / 配图」** 徽章头栏、相机图标、「文字模拟照片」标识与圆角预览画框的相框卡片，明确区分“发来的照片”与普通文字气泡。
- `parseInteractiveReplyTags` 支持在回复任意位置解析 `[FM_PHOTO:具体画面描述]`，并在私聊与主动联络提示词中明确引导角色发图时使用该标签。
