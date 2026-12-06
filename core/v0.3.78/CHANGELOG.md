# Freesia Messenger v0.3.78 · Stable

## API 与模型设置正式整合

- 正式纳入 TauriTavern 2.4.0 Connection Profiles 与 Save Model Only 兼容。
- 保留 Chat Completion / Text Completion 分流、宿主能力检测及对应请求适配；不把 Text Completion 或保存模型目标误送入 OpenAI-only 请求服务。
- 保留独立连接方案、模型目标、Secret Vault 密钥引用与 adapterHints；不借用酒馆当前 API、地址或密钥。
- 保留 iPhone 式 API 设置层级：API 来源、连接方案、模型、自定义 API 分别进入独立详情页。
- 修正「API 与模型」及「模型」页面的「读取 / 刷新模型列表」操作区：移除多余的内层 fm-ios-group，按钮与状态提示直接置于外层设置区，消除框中框。
- 不改模型读取、刷新、缓存、请求路由及状态反馈逻辑。

## 发布边界

- 基于已验收的 Test v0.3.77；仅调整模型列表操作区布局并提升正式版本号。
- Permanent Bootstrap 1.0.8、Remote Loader 0.1.9 保持不变。
- 保留原通讯侠脚本 ID、业务存储键、聊天元数据、联系人、预设和通讯记录。
