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
dsh plugin --profile web add github:xinyang20/dsh-project-space#v0.3.1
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
DSH_CHECK_BROWSER=1 DSH_INSTALL_RELEASE=0.2.0 pnpm run verify-package .runtime/dist
DSH_CHECK_BROWSER=1 DSH_REJECT_RELEASE=0.2.0 pnpm run verify-package .runtime/dist .runtime/hosts/0.3.0-rc.1/node_modules/@deepseek-ai/dsh
```

常规测试模拟 GitHub 查询失败和重试。最后两条命令会访问真实 GitHub Releases，在隔离 profile 中分别验证降级和宿主拒绝。发布后可将 DSH_INSTALL_RELEASE 设为当前版本复测重装。

北京时间每天 10:17、手动触发和 main 的相关变更均会启动兼容性工作流。仅在临时检出目录运行 pnpm run check:host propose <版本>，再用 test 验证。报告任务从独立检出目录重建 package.json，测试通过后为超范围版本创建候选 PR，维护者负责审核、合并和发版。失败时复用或创建 Issue。如果仓库禁止自动创建 PR，Issue 中会提供分支比较链接。

## 接口与发现

插件通过 dsh.bundle.patch 声明 Cordis 配置层，通过 dsh.client 声明浏览器依赖。与宿主共享的服务同时声明在 peerDependencies 和 devDependencies 中。GitHub 仓库添加 `dsh-plugin`（官方发现标识）和 `dsh` topic。

项目命名遵循官方推荐的 DSH 缩写，明确标注社区维护关系。官方 [品牌指引](https://github.com/deepseek-ai/deepseek-harness/blob/master/BRAND_GUIDELINES.md) 和 [插件发布文档](https://deepseek-harness.github.io/deepseek-harness/develop/basic/publish) 是对应规范来源。
