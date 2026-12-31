# Freesia Messenger · 通讯侠

SillyTavern / Tavern Helper 的独立通讯面板。

## 当前正式版本：Core v0.3.84

- **手账侠记忆互通**：自动只读复用当前聊天已注入的 Story_Memory，配合最新可见酒馆剧情和线上记忆继续通讯；不读取草稿、已撤离档案或规划，不重复生成摘要、不增加后台轮询。保留最近明确时间节点及完整事件；超出预算时优先保留最新事件。
- **线下赴约（Face to Face）**：用户确认 Test v0.3.83 的原生 RP 开场以及重 Roll 有效，纳入 Stable。回到通讯侠时优先继承最新已发生的线下剧情，不把旧见面时刻当作当前时间。
- [v0.3.84 更新记录](core/v0.3.84/CHANGELOG.md) · [发布清单](core/v0.3.84/release.json)


## 当前测试版本：Core v0.3.86（Test，基于 Stable v0.3.84）

- **移除撤回功能**：取消消息「撤」按钮、撤回状态渲染及偷看逻辑，避免界面割裂与 AI 能力不对等。
- **角色主动发红包 / 送礼物 + 零钱余额与账单**：私聊与主动联络支持 `[FM_TRANSFER:金额|备注]`、`[FM_GIFT:delivery|gift|品名|备注]`、`[FM_GIFT_ACTION:accept|decline]`；User 可在红包卡片内直接领取/退回并自动记入 `WALLET_DATA_KEY` 零钱余额与收支流水，在 `＋ → 礼物/转账` 或红包卡片上点击即可查看账单、快捷充值或自定义余额。
- **模拟照片 / 图片卡片升级**：私聊与动态中的图片卡片升级为带「图片 / 配图」徽章、「文字模拟照片」标注与画框预览的卡片；支持在 AI 回复任意位置解析 `[FM_PHOTO:画面描述]`。
- [v0.3.86 测试快照](core/v0.3.86/Freesia-Messenger.js) · [更新记录](core/v0.3.86/CHANGELOG.md) · [发布清单](core/v0.3.86/release.json) · [固定 Test ESM 入口](install/Freesia-Messenger-GitHub-ESM-Import-v0.3.86-Test.json)。Stable `v0.3.84` 保持不变。

## 此前测试版本：Core v0.3.85（Test，基于 Stable v0.3.84）

- **动态深度联动**：动态生成改用完整私聊记忆 + 线下赴约历史 + 手账侠最新剧情时间节点 + 联系人名单；新增「紧贴剧情 / 混合日常 / 纯生活」焦点切换与「动态回流私聊与正文」开关；评论互动补全同楼历史评论与私聊上下文。
- **群聊（`GROUPS`）**：自由拉取当前角色与已提取联系人组建 2–5 人小群，独立保存记录并支持多角色接梗。
- **跨 App 分享/转发**：动态、公众号文章、社区帖子均可一键转发至主私聊、联系人私聊或群聊。
- **配图占位卡片 + 地点/心情标签**：动态与私聊均支持文字描述配图卡片及地点/心情标签。
- **备忘录 / 约定看板（`MEMOS`）**：支持手动新增、勾选完成与 AI 提取约定，未完成约定会轻量提供给私聊与主动联络。
- **语音条与撤回消息**：私聊支持语音条展开转文字、撤回消息与偷看预览。
- **转账 / 外卖 / 礼物小互动**：私聊 `＋` 互动面板支持发送红包、外卖或小礼物卡片，Char 可回应收下或婉拒。
- **联系人分组/备注与动态可见权限**：联系人支持分组、备注名、对 TA 屏蔽我的动态；发布动态可选「所有人可见 / 仅 Char 可见 / 屏蔽 Char」。
- **全局搜索与 Markdown 导出（`ARCHIVE`）**：跨私聊、联系人、群聊、动态、备忘录、社区关键词检索与跳转，并支持复制或下载 Markdown 档案。
- [v0.3.85 测试快照](core/v0.3.85/Freesia-Messenger.js) · [更新记录](core/v0.3.85/CHANGELOG.md) · [发布清单](core/v0.3.85/release.json) · [固定 Test ESM 入口](install/Freesia-Messenger-GitHub-ESM-Import-v0.3.85-Test.json)。Stable `v0.3.84` 保持不变。

## 此前测试版本：Core v0.3.83（Test，已并入 Stable v0.3.84）

- **线下赴约（Face to Face）**：私聊回复 / 主动联络内可提出具体邀约；只在 User 明确确认后关闭通讯侠并调用酒馆原生生成。继承线上剧情时间、见面时间、地点、约定及通讯记录；未来见面须显式确认跳至约定时刻。通讯设备时间仅在开启真实时间感知时作为参考，不覆盖已知剧情时间。
- [v0.3.83 测试快照](core/v0.3.83/Freesia-Messenger.js) · [更新记录](core/v0.3.83/CHANGELOG.md) · [发布清单](core/v0.3.83/release.json) · [固定 Test ESM 入口](install/Freesia-Messenger-GitHub-ESM-Import-v0.3.83-Test.json)。保留此前 Test 入口供版本回溯；新功能使用 Stable 0.3.84。
- 本轮首发支持当前酒馆单人 Char；独立联系人、群聊及无原生生成接口的宿主暂不显示赴约入口。用户已确认原生线下 RP 与重 Roll 有效；其它宿主组合仍待实机覆盖。


- [v0.3.81 测试快照](core/v0.3.81/Freesia-Messenger.js) · [更新记录](core/v0.3.81/CHANGELOG.md) · [发布清单](core/v0.3.81/release.json)
- API 与模型：读取酒馆当前 API 的模型列表，也可单独读取已保存 Connection Profiles 的模型；通讯侠可独立指定模型，不改变酒馆全局 API / 模型。
- 自定义 API：可填写 OpenAI 兼容 Chat Completion 的 Base URL、API Key 和模型；支持保存配置、刷新模型列表或手动输入模型 ID。API Key 保存在酒馆 Secret Vault。
- 连接配置：同时识别 Chat Completion 与 Text Completion 方案，按各自 API 类型读取模型和 URL，不切换酒馆全局 API。
- Profile 兼容：保存方案发现直接读取 `extensionSettings.connectionManager.profiles`，不依赖 `sendRequest`；缺少 Connection Manager 独立请求接口时，按 Chat / Text 类型回退到酒馆对应服务，仍使用所选方案自己的地址和密钥。
- TauriTavern 2.4.0：额外识别 Save Model Only 保存的模型目标；按宿主请求服务能力路由，避免 Text Completion 或模型目标误走 OpenAI-only 请求接口。
- 设置界面：主设置采用 iPhone 式分组列表；API 来源、连接配置、模型、自定义 API 分别进入独立详情页，直接启停项使用右侧 Toggle。
- 密钥隔离：核对方案密钥 ID 的 Secret Vault 服务商归属；错配时只允许使用同一服务商的启用密钥，不跨服务商借用。
- 异步隔离：切换 API 配置后，旧请求的迟到模型列表会被丢弃；模型读取不会与自定义 API 密钥写入并发。
- 默认行为：仍跟随酒馆当前 API 与模型。手动自定义 API 仅用于通讯侠。
- 动态互动：User 可以发布动态；Char 可自主评论或无视。User 在任何动态下评论后，Char 也可自主回复或无视。
- Stable Core v0.3.82 修复静置面板空转、停止停用后的刷新；此前 Stable v0.3.80 / Test v0.3.81 纳入静默更新提示；Bootstrap 1.0.9 移除启动横幅，Remote Loader 0.1.9 保持完整性校验与回滚。


## 静默更新行为

- GitHub ESM 入口：首次安装和同版本刷新不提示；只有新版本完成初始化后提示一次更新成功。回滚到较低版本不冒充更新成功。
- Bootstrap / Remote Loader 入口：启动、下载、校验、线路切换和重试均静默；只有 Core 更新成功且健康检查、Last Known Good 校验完成后提示。
- 无更新、手动取消和中间检查不弹窗；真正的启动或更新失败仍保留诊断信息。
- 旧 Bootstrap 1.0.8 用户需导入 Bootstrap 1.0.9 一次以移除旧启动横幅；原脚本 ID 与数据保持不变。GitHub ESM Import 用户无需重新导入。

### 两种安装方式

通讯侠提供两种互相独立的安装入口，**不要同时启用两种入口**。

#### 方式 A：Permanent Bootstrap（推荐用于远程更新）

- 导入 [Permanent Bootstrap 1.0.9 Stable](install/Freesia-Messenger-Permanent-Bootstrap-1.0.9.json) 并启用。
- 单入口更新链：Bootstrap 1.0.9 → Remote Loader 0.1.9 → Core 0.3.84。
- 用户只需管理 Bootstrap；不需要另外导入或启用 Loader。
- Bootstrap 先检查远程 Loader；已验证缓存只作为离线回退，并保留上一版本以便恢复。
- 自动更新可在通讯侠现有扩展设置中关闭；手动更新仍保留确认流程。

#### 方式 B：GitHub 静态 ES Module 引入

- 首次安装导入 [GitHub ESM Import JSON v0.3.84](install/Freesia-Messenger-GitHub-ESM-Import-v0.3.84.json) 一次。
- 酒馆助手 JSON 只保留一条静态 `import`，不内嵌通讯侠本体。
- 已安装该入口的用户无需重复导入；后续更新 `core/current/Freesia-Messenger-ESM.js` 后刷新酒馆即可。

正式导入语句：

```js
import 'https://testingcf.jsdelivr.net/gh/jerinmiss620-web/Freesia-Communicator@main/core/current/Freesia-Messenger-ESM.js';
```

| 文件 | 用途 |
|---|---|
| [Permanent Bootstrap 1.0.9](install/Freesia-Messenger-Permanent-Bootstrap-1.0.9.json) | 单入口远程更新安装包 |
| [当前正式本体](core/current/Freesia-Messenger-ESM.js) | GitHub ESM 入口加载的完整源码 |
| [v0.3.84 版本快照](core/v0.3.84/Freesia-Messenger.js) | 不可变正式版本 |
| [v0.3.84 更新记录](core/v0.3.84/CHANGELOG.md) | 线下赴约、手账侠记忆互通、双向剧情连续性 |
| [v0.3.84 发布清单](core/v0.3.84/release.json) | 固定源码 Commit、SHA-256 和字节长度 |
| [v0.3.84 ESM 导入入口](install/Freesia-Messenger-GitHub-ESM-Import-v0.3.84.json) | GitHub 静态 import 包 |
| [CSS 样式隔离契约](docs/CSS-SCOPE-CONTRACT.md) | 内部 Toggle 与酒馆扩展面板原生控件的边界规则 |
| [Bootstrap 1.0.9 更新说明](bootstrap/CHANGELOG-1.0.9.md) | 远程更新链迁移修复 |

| [v0.3.82 上一正式版快照](core/v0.3.82/Freesia-Messenger.js) | 保留用于 Stable 回滚 |

## Core v0.3.78 · API 设置布局与兼容性整合

- 标签留空时提取所选消息的完整正文；填写标签时仍只提取指定标签内部内容。
- 模拟器人物简介、人物列表和背景档案均可参与识别，不再要求人物必须有台词或已经与 User 互动。
- 维持 0-based 楼层范围、隐藏楼层过滤、长消息分段与预览/AI 内容一致。

## Core v0.3.58 新增与整合

### 更新通道

- 折叠控制中心显示当前更新通道，并提供 Stable 正式版 / Test 测试版选择。
- 切换状态由 Remote Loader 持久保存；无需重新导入安装包。
- 通道切换后立即检查远程清单；手动安装仍由 Loader 执行源码完整性校验和回滚保护。

### 联系人与独立通讯

- 首页新增「联系人」，与消息、动态等应用并列。
- 支持手动添加联系人，以及用户主动触发的 AI 人物提取；只提取通讯侠所需的精简资料，不重复保存整份角色卡。
- AI 提取前由用户明确选择角色卡、当前聊天记录、记忆摘要、当前聊天实际触发的世界书或手动资料；未勾选的来源不会进入 AI 请求。
- 聊天记录支持最近 30 条、完整历史分段扫描及指定原始楼层闭区间；隐藏、删除和系统消息不会改变原始楼层编号。
- 支持多人、模拟器与群聊上下文；群聊联系人拥有独立私聊列表和数据容器，不写入群聊正文。
- 联系人资料包含姓名、身份、性格、关系、沟通风格及特殊限制；支持单人卡、多人/群聊与模拟器卡，用户可自行选择角色卡、聊天记录、记忆摘要、触发的世界书或手动资料作为提取来源。
- 每位联系人拥有独立私聊记录，不覆盖原角色聊天记录。
- 联系人回复以当前联系人作为唯一发言身份，同时读取原角色卡、触发的世界书与近期剧情上下文。
- 联系人切换、AI 提取取消及生成结果过期时执行隔离保护；主动联络不会未经授权联系新身份。

### 私聊阅读与记忆

- 保留回到底部按钮及重绘后的阅读锚点恢复。
- 真实时间感知可将设备本地日期和时间同步到通讯记录。
- 增加独立通讯记忆，支持手动与可选自动总结；自动总结默认关闭，并保留原始通讯记录。
- 保留消息编辑、复制、重新生成、删除、发送与停止生成等操作。
- 夜间 User 气泡渐变降低对比；聊天页渐变背景覆盖整个会话容器，顶栏、消息流和输入栏共享连续底色。
- 通讯侠独立窗口内部复选框统一为 Toggle；酒馆扩展折叠面板内的复选框保留酒馆主题原生样式。radio 保留原生样式。

### 移动端界面

- 消息气泡、标题栏、辅助图标和主要操作按钮按各自层级整理。
- 聊天页面外层左右 padding 为 0；消息流默认左右 4px，并对 iOS 触屏环境补偿为 15px。
- 输入栏使用 `padding: 8px 15px 4px`，增加顶部空间并保持左右触控留白。
- 保留移动端安全区域、键盘适配、回底与阅读位置恢复。

## Core v0.3.60 · 用户界面修订

- 桌面标题栏左右内边距调整为 25px / 17px，状态栏高度调整为 32px。
- 会话内容区不再额外绘制一层独立渐变，避免内外背景脱节。
- Char 消息气泡改用半透明白色底色，继续保持无边框、无阴影。
- 移动端标题栏左侧留白调整为 20px，并保留顶部安全区。
- 这些修改只涉及界面样式；联系人、私聊、记忆、消息存储和远程更新链保持不变。

## Core v0.3.62 · CSS 样式边界修正

- 通讯侠独立窗口内部 checkbox 由 #freesia-messenger-root 限定，继续使用 Toggle。
- 酒馆扩展列表中的通讯侠折叠面板由宿主主题管理 checkbox 外观；通讯侠不得覆盖其 appearance、尺寸、背景、边框或焦点样式。
- 扩展面板只保留必要的容器与标签布局，不接管宿主 checkbox 控件本身。
- 回归测试同时验证内部 Toggle 存在、外部样式构建器不含 checkbox 控件选择器。

## 更新与迁移

- Permanent Bootstrap 与 GitHub ESM Import 是两种独立安装方式，不应同时启用。
- 切换安装方式时停用旧入口即可；不要为更新通讯侠清除酒馆站点数据。
- 只使用一份 Permanent Bootstrap；不要再单独启用 Remote Loader。
- Stable 更新链使用 `main/latest.json`；Test 通道通过 `main/channels/test.json` 管理，目前 Test Core v0.3.81（本次 Stable 直发，不修改 Test 清单）。
- Stable v0.3.82 与 Test v0.3.81 都在通讯侠折叠控制中心提供「更新通道」选择器，可在 Stable 正式版与 Test 测试版之间切换。
- 通道选择由 Remote Loader 0.1.9 保存到当前设备；切换前会二次确认，切换后立即检查所选通道。点击「立即检查更新」安装已校验版本。
- 从 Test 切回较低版本 Stable 时，只有明确切换并确认后才允许降级；仍保留 SHA-256 校验与 Last Known Good / Previous 回滚保护。
- 通道选择需要 Permanent Bootstrap 1.0.9 / Remote Loader 0.1.9；仅使用静态 ESM 引入且没有 Loader 时，选择器会显示为不可用，不会绕过安全更新链。

## 验证边界

- Stable Core v0.3.60 保留原 GitHub ESM Import 脚本 ID、静态导入 URL、业务存储键与通讯记录数据结构。
- Permanent Bootstrap 1.0.9 保留原脚本 ID 和既有数据；Remote Loader 0.1.9 的源码与完整性校验契约不变。
- 代码完整性、SHA-256、UTF-8 字节长度、JavaScript 语法、联系人隔离和聊天界面回归由发布工作流检查。
- 自动化检查不替代 ST / TT 与 iOS 实机验证；不同宿主版本及设备仍建议按实际环境回归。
