# CSS 样式隔离契约

本文件是 Freesia Messenger 的长期架构规则。任何新 UI、样式重构或主题兼容修复都必须遵守，不得为了视觉统一而扩大选择器作用范围。

## 1. 通讯侠内部窗口

- 通讯侠独立窗口由通讯侠自己创建和管理；其内容样式位于通讯侠窗口自己的样式作用域内。
- 内部所有由通讯侠创建的 checkbox 控件统一使用 Toggle 外观。
- 内部 Toggle 规则只能以通讯侠自己的根容器为边界（当前源码选择器：#freesia-messenger-root input[type=checkbox]）。
- radio、range、文件选择器及其他原生控件不因 checkbox Toggle 规则而被改写。

## 2. 酒馆扩展折叠面板

- 通讯侠在酒馆扩展列表中的「通讯侠」折叠标题与折叠内容属于酒馆宿主页面，不属于通讯侠独立窗口。
- 折叠内容中的 checkbox 外观由当前酒馆主题决定，必须保留宿主原生样式。
- buildExtensionStyle() 只允许负责扩展面板自身必要的容器、分组、标签排版；不得对 checkbox 控件本身设置 appearance、-webkit-appearance、宽高、flex 尺寸、背景、边框、阴影、checked 状态或 focus 外观。
- 不得通过 #freesia-messenger-extension 下的 checkbox 选择器接管宿主控件。

## 3. 禁止事项

- 禁止全局 input[type=checkbox]、label input 或其他未限定通讯侠内部根容器的控件样式。
- 禁止将内部 Toggle 规则复制到扩展折叠面板。
- 禁止为追求内部与外部视觉一致而覆盖酒馆主题的 checkbox 样式。
- 禁止新增补丁式重复选择器；修改应落在唯一权威样式定义和对应测试中。

## 4. 回归验收

- Stable 与 Test 两个源码快照都必须保留内部根容器的 checkbox Toggle 规则。
- 两个快照的 buildExtensionStyle() 都不得包含 checkbox 控件选择器。
- 自动化测试必须同时验证内部 Toggle 存在、外部扩展面板不接管 checkbox 外观。
- CDN 发布检查必须确认实际交付的当前 ESM 源码满足同一边界。

原则：通讯侠只管理自己窗口里的控件；酒馆页面里的控件由酒馆主题管理。
