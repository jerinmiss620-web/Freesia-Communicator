# Freesia Messenger Remote Loader

当前 Remote Loader Runtime 为 **v0.1.9**，由 Permanent Bootstrap **1.0.8** 持有。Loader 不创建第二套通讯 UI，也不修改通讯侠业务数据。

## 职责

- 读取 Stable 或 Test Core Manifest。
- 校验项目、通道、版本、固定 Commit、源码路径、SHA-256 与 UTF-8 字节数。
- GitHub Raw、jsDelivr、Fastly、TestingCF 四线路顺序回退；任何线路返回内容都必须先通过完整性校验。
- 使用经典 script + SRI 加载；网络/CORS/SRI 不可用时回退到已校验源码的 Blob Script。
- 使用 localStorage 保存 Candidate、Last Known Good 与 Previous 完整源码记录；每次写入后读回并验证 SHA-256、UTF-8 字节长度和版本号。
- IndexedDB 只用于读取旧版本遗留的 LKG / Previous 缓存；它是可选兼容路径，不参与新版本 Candidate 暂存、LKG 写入或 Previous 写入。
- 健康检查失败时尝试恢复上一份已验证版本。
- 自动恢复已授权缓存、周期检查远程版本、网络恢复后重试。
- `checkRemote()` 使用共享 Promise；并发触发的检查复用同一个请求任务。
- `getInfo()` 提供当前通道、运行版本、可用版本、缓存状态和最近一次请求详情。

## 当前通道版本

| 通道 | Manifest | Core |
|---|---|---|
| Stable | `main/latest.json` | **v0.3.58** |
| Test | `main/channels/test.json` | **v0.3.59** |

Core 版本号跨通道全局单调递增；不要在相同版本号下发布不同源码。

## 通道选择

- 用户在通讯侠现有扩展设置折叠区的「软件更新」中选择 Stable 或 Test。
- UI 调用 Loader 的 `setChannel('stable' | 'test')`；切换时需要用户确认，并将选择保存在当前 Tavern host 的 `freesia_messenger_update_channel_v1` localStorage 键中。
- ST 与 TT 等不同宿主环境拥有各自的本地通道偏好；一台设备切换到 Test 不会自动改变另一台设备。
- 通道切换后立即检查所选 Manifest；自动更新关闭时，可点击「立即检查更新」手动安装。
- 切换回较低版本通道时，需要再次确认后才允许跨通道降级；SHA-256 校验和 Last Known Good / Previous 回滚保护不变。
- 旧 Loader 若支持手动检查和加载但尚不支持 `setChannel()`，仍可手动更新；仅通道选择器保持禁用，待 Bootstrap 更新至 Loader 0.1.9 后即可切换。

## 存储隔离

Loader 使用独立的 Freesia Messenger Remote Loader localStorage 键。Candidate、Last Known Good 与 Previous 保存完整、已校验的源码记录；候选记录在安装结束后清理。旧 IndexedDB 数据库及其记录不会删除，也不会成为启动或更新的前置条件。

## 安全更新

- 先下载并验证候选源码，再将其写入 localStorage 并读回校验。
- 更新前确认上一版本回滚记录与当前运行 Core 版本一致。
- 健康检查失败时恢复上一份已验证源码。
- Bootstrap 在迁移旧 Loader 时，会先从固定 Commit 获取并保存旧 Loader 回滚源码，避免新 Bootstrap 没有本地缓存时无法接管。
- 远程 script + SRI 失败时，可回退到已校验源码的 Blob Script。
