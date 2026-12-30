# 贡献与本地开发

Node.js 24.22.3 至 24.x，或 26.13.1 及以上，pnpm 10.33.2。保留 pnpm-lock.yaml，使用 pnpm 管理依赖和运行命令。

## 基础检查

从仓库根目录运行：

```sh
node scripts/run.mjs pnpm install --frozen-lockfile --ignore-scripts
node scripts/run.mjs pnpm run check:ci
```

check:ci 包括主机和浏览器 TypeScript 类型检查、构建，以及存储/HTTP 自动化测试。GitHub CI 运行相同检查。测试产物和缓存保存在仓库内的忽略目录。

## 隔离 DSH 实例

```sh
node scripts/prepare-local.mjs
node scripts/run.mjs pnpm run dev:isolated > .runtime/dsh-server.log 2>&1
```

独立 DSH_HOME 位于 `.runtime/dsh-home-alpha`，示例工作区位于 `.runtime/fixtures`。开发启动脚本固定使用项目依赖中的 DSH 0.2.3-alpha.2。默认演示端口为 39393，若端口已被使用，请先停止自己启动的测试实例。

在另一个终端运行真实宿主检查：

```sh
node scripts/run.mjs pnpm run test:host
```

浏览器验收需要已安装的 Chrome 和仓库中的 Playwright CLI：

```sh
node scripts/browser-open.mjs
node scripts/run.mjs pnpm run test:browser
node scripts/run.mjs pnpm run test:browser:deep
```

重新打开同一个浏览器会话可以使用 `node scripts/browser-open.mjs --reuse`。测试会上传合成文件和创建临时记录，运行数据均保存在隔离实例中；上传副本按产品行为保留。结束后执行 `node scripts/run.mjs pnpm exec playwright-cli -s=dsh-space close`，并在服务终端按 Ctrl+C 停止 DSH。

## 构建安装包

```sh
node scripts/run.mjs pnpm pack --pack-destination artifacts/release
```

prepack 脚本在打包前构建 lib/index.js 和官方 ModuleLoader 浏览器入口 lib/client.js。发布包由 package.json 的 files 清单限定，不包含测试辅助接口、运行资料、缓存或登录凭据。

## 从 GitHub 源码安装

推荐使用 README 中的预构建 Release 包。需要直接安装源码时，可以固定版本：

```sh
dsh plugin --profile web add github:xinyang20/dsh-project-space#v0.3.3
```

从 v0.3.0 起，Git 标签包含构建后的 lib/index.js 和 lib/client.js。修改源码后请运行 pnpm run check 并同步提交这两个文件。旧标签仍需要构建权限，回退时优先用 Release 里的预构建包。

## DSH 兼容性检查

使用真实 Chrome 运行以下命令。基线使用开发依赖，其他版本安装在 .runtime/hosts 下。每次验收都新建隔离 profile 并在结束后关闭宿主。

```sh
pnpm --silent run check:host discover
pnpm run check:host test 0.2.3-alpha.2
pnpm run check:host test 0.2.3-alpha.4
pnpm run check:host test 0.3.0-rc.1
pnpm run check:host test 0.3.0-rc.5
pnpm run check:host test 0.4.0-alpha.1
pnpm run check:host test 0.4.0-rc.1
pnpm run check:host verify 0.4.1-alpha.1 npm 0.3.3
pnpm run check:host verify 0.4.0-rc.1 github 0.3.3
```

验证脚本从目标 DSH 的安装目录解析实际 Cordis 版本，并读取已安装插件声明的完整 peer 范围。检查使用 `includePrerelease: true`，例如 `~4.3.0` 接受 `4.3.1-alpha.1`，仍拒绝 `4.3.0-alpha.1` 和 `4.4.0-alpha.1`。此选项不改变包管理器的依赖解析。

北京时间每天 10:17 解析 npm latest 并安装确切版本。PR 和主分支改动验证源码候选包。手动检查可选择 npm、GitHub 附件或本地构建。失败按宿主和来源报告，复测通过后关闭对应 Issue。检查不改动插件兼容范围。

## 双渠道发布

更新版本、变更记录和构建文件。运行 `pnpm pack --pack-destination .runtime/dist`、`pnpm exec node scripts/inspect-package.mjs v0.3.3` 和 `pnpm run check:host verify 0.4.0-rc.1 candidate`。准备好上版与当前版的两个本地压缩包后，可用 `pnpm exec node scripts/registry-test.mjs 0.3.2 0.4.1-alpha.1` 验证隔离注册表升级和资源保留。

GitHub Release 草稿与 npm 共用同一份已验证的压缩包。确认 npm 标签、附件和 DSH 原生更新来源后再公开 GitHub Release。自动发布要求预先配置 npm Trusted Publishing、GitHub 的 npm 环境与受保护版本标签，并将仓库变量 NPM_TRUSTED_PUBLISHING 设为 enabled。未启用时由维护者手动发布。

## 接口与发现

插件通过 dsh.bundle.patch 声明 Cordis 配置层，通过 dsh.client 声明浏览器依赖。与宿主共享的服务同时声明在 peerDependencies 和 devDependencies 中。GitHub 仓库添加 `dsh-plugin`（官方发现标识）和 `dsh` topic。

项目命名遵循官方推荐的 DSH 缩写，明确标注社区维护关系。官方 [品牌指引](https://github.com/deepseek-ai/deepseek-harness/blob/master/BRAND_GUIDELINES.md) 和 [插件发布文档](https://deepseek-harness.github.io/deepseek-harness/develop/basic/publish) 是对应规范来源。
