export const zh = {
  updates: "插件更新",
  running: "当前版本",
  manage: "管理插件",
  registry: "已通过 npm 安装。可在 DSH 插件详情页检查并确认更新。",
  git: "当前使用固定 Git 提交。可从原仓库更新，或按说明迁移至 npm。",
  manual: "当前来源不支持注册表更新。切换至 npm 前请记下原安装来源，确认新版可用。开发目录请手动维护。",
  restricted: "当前插件不可修改或未正常加载，请在有管理权限的 DSH 中检查状态。",
  unavailable: "无法读取安装来源，请在 DSH 中查看插件详情。",
  openManually: "请手动打开「插件 → dsh-project-space」。",
  releases: "版本记录",
  migration: "安装与迁移说明",
  panel: '项目资源', title: '项目资源', subtitle: '集中管理项目资料与生成成果，随时预览、引用。', workspace: '工作区', all: '全部资源', input: '输入资料', output: '生成成果', search: '搜索名称或路径', anyKind: '所有类型', text: '文档与文本', image: '图片', pdf: 'PDF', other: '其他文件', refresh: '刷新', upload: '上传文件', register: '登记已有文件', path: '工作区内的相对文件路径', add: '添加到资源库', loading: '正在读取资源…', empty: '这里还没有资源', emptyHint: '上传参考资料，或登记工作区内已经生成的文件。', noMatch: '没有符合筛选条件的资源', noWorkspace: '请先在 DSH 中添加一个工作区', available: '可用', changed: '文件已修改', missing: '文件已丢失或不可访问', preview: '预览', close: '关闭预览', cancel: '取消添加', download: '下载文件', reuse: '引用到对话', source: '来源会话', noSource: '手动添加', remove: '移除记录', removeHint: '移除记录不会删除原文件或上传副本。', uploadHint: '单个文件最多 20 MiB；上传文件保存为资料副本。', truncate: '仅显示前 256 KiB。下载可获得完整文件。', noPreview: '该格式可下载，暂不支持预览。', projectPath: '项目目录', storedCopy: '上传副本', added: '添加时间', purpose: '用途', back: '返回对话', toolHint: '让 DSH 生成成果后调用 space_add_resource，即可在这里找到它。', sourceBadge: '有来源会话', count: '个资源', selected: '资源详情', tools: '跨会话复用', help: '登记文件保留原路径；上传文件保存副本。资源库按工作区分别管理。',
};
export type Key = keyof typeof zh;
export const en: Record<Key, string> = {
  updates: "Plugin updates",
  running: "Current version",
  manage: "Manage plugin",
  registry: "Installed from npm. Check and confirm updates in DSH plugin details.",
  git: "Installed from a Git commit. Update from the same repository or migrate to npm.",
  manual: "This source does not support registry updates. Note your current source and confirm availability before switching to npm. Manage local projects manually.",
  restricted: "This plugin is unavailable or read-only. Check its status with an authorized DSH account.",
  unavailable: "Cannot read the installation source. Check the plugin details in DSH.",
  openManually: " Open Plugins → dsh-project-space manually.",
  releases: "Release notes",
  migration: "Installation and migration",
  panel: 'Project resources', title: 'Project resources', subtitle: 'Keep project references and deliverables ready to preview and reuse.', workspace: 'Workspace', all: 'All resources', input: 'References', output: 'Deliverables', search: 'Search names or paths', anyKind: 'All types', text: 'Documents & text', image: 'Images', pdf: 'PDF', other: 'Other files', refresh: 'Refresh', upload: 'Upload file', register: 'Register existing file', path: 'Relative file path inside this workspace', add: 'Add to library', loading: 'Loading resources…', empty: 'No resources yet', emptyHint: 'Upload reference files or register files already produced in your workspace.', noMatch: 'No matching resources', noWorkspace: 'Add a workspace in DSH first', available: 'Available', changed: 'File changed', missing: 'Missing or inaccessible', preview: 'Preview', close: 'Close preview', cancel: 'Cancel adding', download: 'Download file', reuse: 'Use in conversation', source: 'Source conversation', noSource: 'Manually added', remove: 'Remove record', removeHint: 'Removing a record keeps both the original file and uploaded copy.', uploadHint: '20 MiB per file; uploads are saved as reference copies.', truncate: 'Showing the first 256 KiB. Download the complete file.', noPreview: 'Download this format; preview is not supported yet.', projectPath: 'Project directory', storedCopy: 'Uploaded copy', added: 'Added', purpose: 'Purpose', back: 'Back to conversation', toolHint: 'Ask DSH to call space_add_resource after producing a deliverable.', sourceBadge: 'Has source conversation', count: 'resources', selected: 'Resource details', tools: 'Reuse across conversations', help: 'Registration keeps the original path. Uploads create copies. Each workspace has its own library.' };
