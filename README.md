# DSH Project Space

[![CI](https://github.com/xinyang20/dsh-project-space/actions/workflows/ci.yml/badge.svg)](https://github.com/xinyang20/dsh-project-space/actions/workflows/ci.yml) [![MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

按工作区管理输入资料与生成成果的 DeepSeek Harness 社区插件。把不同会话留下的文档、图片和 PDF 集中在一个资源页，随时查找、预览并引用到下一次对话。

A workspace resource library for DeepSeek Harness: organize, preview and reuse references and deliverables across conversations.

这是独立维护的社区插件。已验证 **DSH Web 0.2.3-alpha.2、0.2.3-alpha.4、0.3.0-rc.1、0.3.0-rc.5 和 0.4.0-alpha.1**，使用官方 Cordis 生命周期、页面插槽和宿主服务。

## 功能

- 在侧边栏打开“项目资源”，每个工作区拥有独立资源库。
- 上传输入资料，或登记工作区内已有文件为输入资料、生成成果。
- 按名称、路径、用途和文件类型筛选，预览文本、图片和 PDF，下载其他格式。
- 跳转资源的来源会话，把引用加入对应工作区的会话草稿，并保留已有普通文本。
- 重启后保留资源索引，提示原文件已修改、丢失或不可访问；移除记录保留文件。
- 浅灰、浅蓝和黑色界面，适配桌面和窄屏。

单个文件最多 **20 MiB**。Markdown、HTML 和 SVG 当前按纯文本预览；文本预览与工具读取最多返回前 **256 KiB**。资源引用加入草稿后，由用户发送消息。

## 安装

使用 DSH 插件管理页时，可以在安装来源中粘贴[预构建包地址](https://github.com/xinyang20/dsh-project-space/releases/download/v0.3.1/dsh-project-space-0.3.1.tgz)。

也可下载 [v0.3.1 Release](https://github.com/xinyang20/dsh-project-space/releases/tag/v0.3.1) 的 `dsh-project-space-0.3.1.tgz`，然后执行：

```sh
dsh plugin --profile web add ./dsh-project-space-0.3.1.tgz --ignore-scripts
dsh --profile web
```

也可以让官方安装器直接获取构建包：

```sh
dsh plugin --profile web add https://github.com/xinyang20/dsh-project-space/releases/download/v0.3.1/dsh-project-space-0.3.1.tgz --ignore-scripts
```

重新启动 DSH，点击左侧“项目资源”。如果使用其他 Web profile，把命令中的 `web` 换成自己的 profile 名称。Release 包已包含构建产物，安装时不需要运行构建脚本。

卸载插件：

```sh
dsh plugin --profile web remove dsh-project-space
```

卸载不会删除资源库数据。安装方式采用官方 [组合包与 profile 机制](https://deepseek-harness.github.io/deepseek-harness/develop/basic/publish)。

旧宿主 DSH 0.2.0-rc.2 可继续使用 [插件 v0.1.2](https://github.com/xinyang20/dsh-project-space/releases/tag/v0.1.2)。升级插件沿用原有工作区索引和上传目录。

## 更新与回退

首次安装或旧版因宿主升级而无法加载时，请通过 DSH 插件管理页安装上方构建包，也可输入 `github:xinyang20/dsh-project-space#v0.3.1`。

从 v0.3.0 起，打开「设置 → 项目资源」，点击「检查更新」后才会请求 GitHub 最近 100 条发布记录。选中正式版本后点击安装或重新安装，由当前 DSH 检查权限和兼容性。按页面提示刷新或重启。回退到缺少更新入口的旧版后，请使用宿主插件管理页恢复。

声明范围为 `>=0.2.3-alpha.2 <0.3.0-0 || >=0.3.0-rc.1 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0`。其中 0.3.0 的早期 alpha 尚未验证。仓库每天通过[兼容性工作流](https://github.com/xinyang20/dsh-project-space/actions/workflows/compatibility.yml)复测代表版本，新的次版本需要通过测试和人工审核后再发布。

## 使用

1. 选择工作区，上传参考文件，或登记该工作区内的相对文件路径，例如 `output/report.md`。
2. 用“输入资料”和“生成成果”区分资源用途，通过搜索及类型筛选找到文件。
3. 打开资源预览，查看来源、下载，或点击“引用到对话”继续使用。

插件提供三个模型工具：

| 工具 | 作用 |
| --- | --- |
| `space_add_resource({path, role})` | 登记当前工作区已有文件；`role` 为 `input` 或 `output`，自动记录来源会话 |
| `space_list_resources({})` | 列出当前工作区跨会话资源和状态 |
| `space_read_resource({id})` | 读取文本，或通过 DSH 附件服务返回图片；其他格式返回供宿主工具读取的路径 |

可以在对话中这样要求：“把报告保存到 `output/report.md`，完成后用 `space_add_resource` 登记为 `output`。”工具从调用者会话确定工作区。

在 DSH 0.4 中，资源库按会话所属工作区隔离。登记文件时，相对路径以工作区默认环境的主目录为准，只能登记主目录内的文件。即使会话在其他目录运行，也不会切换资源库。

## 数据与支持范围

索引和上传副本保存在 `$DSH_HOME/dsh-project-space`。登记已有文件保留原路径，上传创建资料副本；移除记录不会删除原文件或上传副本。

从 v0.3.1 起，新登记的文件会记住原始位置。切换主目录后，原位置在新主目录外的文件会显示为不可用，上传副本仍可用。旧版本登记的相对路径仍按当前主目录解析，切换主目录前请核对这些记录。

当前支持本机 DSH Web。Desktop、LAN 尚未验证。暂不包含云同步、团队共享、文件版本回滚、自动扫描、Office 文档预览或语义搜索。

## 开发与测试

使用 Node.js 24.22.3 至 24.x，或 26.13.1 及以上，以及 `packageManager` 指定的 pnpm 10.33.2：

```sh
git clone https://github.com/xinyang20/dsh-project-space.git
cd dsh-project-space
node scripts/run.mjs pnpm install --frozen-lockfile --ignore-scripts
node scripts/run.mjs pnpm run check:ci
```

详细的隔离 DSH、浏览器验收和 GitHub 源码安装步骤见 [贡献说明](CONTRIBUTING.md)。隔离宿主验证覆盖实际安装、工具调用、文件预览、跨工作区引用和版本切换。详见[测试记录](docs/TESTING.md)。

## 许可

[MIT](LICENSE)。DeepSeek Harness 的名称和品牌属于其各自权利人，本项目独立维护。
