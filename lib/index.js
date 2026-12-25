// src/index.ts
import { WorkspaceId } from "@deepseek-ai/dsh-workspace";
import { defineTool } from "@deepseek-ai/dsh-tools";
import { resolveDshHome } from "@deepseek-ai/dsh-home-paths";
import { realpath as realpath2 } from "node:fs/promises";
import path2 from "node:path";

// src/store.ts
import { constants } from "node:fs";
import { mkdir, open, readFile, realpath, rename, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
var SpaceError = class extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
};
function contained(root, target) {
  const rel = path.relative(root, target);
  return rel !== "" && !rel.startsWith(`..${path.sep}`) && rel !== ".." && !path.isAbsolute(rel);
}
function identifier(value) {
  if (typeof value !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(value)) throw new SpaceError("INVALID_ID", "\u65E0\u6548\u7684\u8D44\u6E90\u6216\u5DE5\u4F5C\u533A\u6807\u8BC6\u3002");
  return value;
}
function classify(name) {
  const ext = path.extname(name).toLowerCase();
  const images = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif" };
  if (images[ext]) return { kind: "image", mime: images[ext] };
  if (ext === ".pdf") return { kind: "pdf", mime: "application/pdf" };
  if ([".md", ".txt", ".csv", ".json", ".yaml", ".yml", ".js", ".ts", ".tsx", ".py", ".html", ".svg", ".css", ".log"].includes(ext)) return { kind: "text", mime: "text/plain; charset=utf-8" };
  return { kind: "other", mime: "application/octet-stream" };
}
var SpaceStore = class {
  constructor(options) {
    this.options = options;
    this.dataDir = path.resolve(options.dataDir);
    this.maxFileBytes = options.maxFileBytes ?? 20 * 1024 * 1024;
    this.maxTextBytes = options.maxTextBytes ?? 256 * 1024;
  }
  maxFileBytes;
  maxTextBytes;
  tails = /* @__PURE__ */ new Map();
  dataDir;
  async workspace(id) {
    identifier(id);
    const workspace = await this.options.workspace(id);
    if (!workspace) throw new SpaceError("WORKSPACE_NOT_FOUND", "\u5DE5\u4F5C\u533A\u4E0D\u5B58\u5728\u6216\u5DF2\u79FB\u9664\u3002", 404);
    return { ...workspace, cwd: await realpath(workspace.cwd) };
  }
  async source(id, workspace) {
    if (!id) return;
    identifier(id);
    if (!await this.options.sourceSession(id, workspace)) throw new SpaceError("SESSION_MISMATCH", "\u6765\u6E90\u4F1A\u8BDD\u4E0D\u5C5E\u4E8E\u8FD9\u4E2A\u5DE5\u4F5C\u533A\u3002");
  }
  indexPath(workspaceId) {
    return path.join(this.dataDir, "spaces", identifier(workspaceId), "index.json");
  }
  async index(workspaceId) {
    try {
      const data = JSON.parse(await readFile(this.indexPath(workspaceId), "utf8"));
      if (!data || typeof data !== "object" || !("version" in data) || data.version !== 1 || !("resources" in data) || !Array.isArray(data.resources)) throw new Error("invalid index");
      for (const r of data.resources) {
        if (!r || typeof r !== "object" || typeof r.id !== "string" || r.workspaceId !== workspaceId || typeof r.storedPath !== "string" || typeof r.name !== "string" || !["input", "output"].includes(r.role) || !["workspace", "upload"].includes(r.origin)) throw new Error("invalid resource");
        identifier(r.id);
        if (typeof r.path !== "string" || typeof r.addedAt !== "string" || !Number.isFinite(Date.parse(r.addedAt)) || !Number.isSafeInteger(r.size) || r.size < 0 || !Number.isFinite(r.modifiedAt) || r.kind !== classify(r.name).kind || r.mime !== classify(r.name).mime || r.sourceSessionId !== void 0 && typeof r.sourceSessionId !== "string") throw new Error("invalid resource metadata");
      }
      return data;
    } catch (error) {
      if (error.code === "ENOENT") return { version: 1, resources: [] };
      throw new SpaceError("INDEX_CORRUPT", "\u8D44\u6E90\u7D22\u5F15\u635F\u574F\uFF0C\u5DF2\u505C\u6B62\u5199\u5165\u4EE5\u4FDD\u7559\u539F\u6570\u636E\u3002", 500);
    }
  }
  async save(workspaceId, index) {
    const file = this.indexPath(workspaceId);
    await mkdir(path.dirname(file), { recursive: true, mode: 448 });
    const temporary = `${file}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporary, JSON.stringify(index, null, 2), { mode: 384, flag: "wx" });
      await rename(temporary, file);
    } finally {
      await unlink(temporary).catch(() => {
      });
    }
  }
  async mutate(workspaceId, action) {
    identifier(workspaceId);
    const previous = this.tails.get(workspaceId) ?? Promise.resolve();
    const next = previous.catch(() => {
    }).then(action);
    this.tails.set(workspaceId, next);
    try {
      return await next;
    } finally {
      if (this.tails.get(workspaceId) === next) this.tails.delete(workspaceId);
    }
  }
  async checked(root, file) {
    const canonicalRoot = await realpath(root);
    const absolute = path.resolve(root, file);
    if (!contained(canonicalRoot, absolute)) throw new SpaceError("PATH_OUTSIDE_WORKSPACE", "\u53EA\u80FD\u767B\u8BB0\u8BE5\u5DE5\u4F5C\u533A\u5185\u7684\u6587\u4EF6\u3002", 403);
    const canonical = await realpath(absolute).catch((error) => {
      if (error.code === "ENOENT") throw new SpaceError("FILE_MISSING", "\u6587\u4EF6\u5DF2\u4E0D\u5B58\u5728\u3002", 404);
      throw error;
    });
    if (!contained(canonicalRoot, canonical)) throw new SpaceError("PATH_OUTSIDE_WORKSPACE", "\u6587\u4EF6\u7684\u771F\u5B9E\u8DEF\u5F84\u4F4D\u4E8E\u5DE5\u4F5C\u533A\u4E4B\u5916\u3002", 403);
    const info = await stat(canonical);
    if (!info.isFile()) throw new SpaceError("NOT_A_FILE", "\u8BF7\u9009\u62E9\u666E\u901A\u6587\u4EF6\u3002");
    if (info.size > this.maxFileBytes) throw new SpaceError("FILE_TOO_LARGE", `\u6587\u4EF6\u8D85\u8FC7 ${Math.floor(this.maxFileBytes / 1024 / 1024)} MiB \u4E0A\u9650\u3002`, 413);
    return canonical;
  }
  async location(resource, workspace) {
    const root = resource.origin === "workspace" ? workspace.cwd : path.join(this.dataDir, "uploads", resource.workspaceId);
    return this.checked(root, resource.storedPath);
  }
  async public(resource, workspace) {
    let status = "available";
    try {
      const info = await stat(await this.location(resource, workspace));
      if (info.size !== resource.size || info.mtimeMs !== resource.modifiedAt) status = "changed";
    } catch {
      status = "missing";
    }
    const { storedPath: _, modifiedAt: __, ...rest } = resource;
    return { ...rest, status };
  }
  async list(workspaceId) {
    const workspace = await this.workspace(workspaceId);
    return Promise.all((await this.index(workspaceId)).resources.map((r) => this.public(r, workspace)));
  }
  async register(input) {
    if (typeof input.path !== "string" || !input.path.trim() || input.path.includes("\0")) throw new SpaceError("INVALID_PATH", "\u8BF7\u586B\u5199\u5DE5\u4F5C\u533A\u6587\u4EF6\u8DEF\u5F84\u3002");
    if (!["input", "output"].includes(input.role)) throw new SpaceError("INVALID_ROLE", "\u8BF7\u9009\u62E9\u8F93\u5165\u8D44\u6599\u6216\u751F\u6210\u6210\u679C\u3002");
    return this.mutate(input.workspaceId, async () => {
      const workspace = await this.workspace(input.workspaceId);
      await this.source(input.sourceSessionId, workspace);
      const file = await this.checked(workspace.cwd, input.path);
      const relative = path.relative(workspace.cwd, file);
      const index = await this.index(input.workspaceId);
      const duplicate = index.resources.find((r) => r.origin === "workspace" && path.resolve(workspace.cwd, r.storedPath) === file && r.role === input.role);
      if (duplicate) return this.public(duplicate, workspace);
      const info = await stat(file);
      const resource = { id: randomUUID(), workspaceId: input.workspaceId, name: path.basename(file), role: input.role, ...classify(file), size: info.size, addedAt: (/* @__PURE__ */ new Date()).toISOString(), ...input.sourceSessionId ? { sourceSessionId: input.sourceSessionId } : {}, path: relative, storedPath: file, origin: "workspace", modifiedAt: info.mtimeMs };
      index.resources.unshift(resource);
      await this.save(input.workspaceId, index);
      return this.public(resource, workspace);
    });
  }
  async upload(input) {
    if (typeof input.name !== "string" || !input.name || input.name.length > 200 || /[\x00-\x1f\/\\]/.test(input.name) || input.name === "." || input.name === "..") throw new SpaceError("INVALID_NAME", "\u6587\u4EF6\u540D\u79F0\u65E0\u6548\u3002");
    if (typeof input.base64 !== "string" || input.base64.length > Math.ceil(this.maxFileBytes / 3) * 4 || input.base64.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(input.base64)) throw new SpaceError("INVALID_UPLOAD", "\u6587\u4EF6\u7F16\u7801\u65E0\u6548\u6216\u8D85\u8FC7\u4E0A\u4F20\u4E0A\u9650\u3002", 413);
    if (!["input", "output"].includes(input.role)) throw new SpaceError("INVALID_ROLE", "\u8D44\u6E90\u7528\u9014\u65E0\u6548\u3002");
    const bytes = Buffer.from(input.base64, "base64");
    if (bytes.length > this.maxFileBytes) throw new SpaceError("FILE_TOO_LARGE", "\u6587\u4EF6\u8D85\u8FC7\u4E0A\u4F20\u4E0A\u9650\u3002", 413);
    return this.mutate(input.workspaceId, async () => {
      const workspace = await this.workspace(input.workspaceId);
      await this.source(input.sourceSessionId, workspace);
      const index = await this.index(input.workspaceId);
      const id = randomUUID();
      const directory = path.join(this.dataDir, "uploads", input.workspaceId);
      await mkdir(directory, { recursive: true, mode: 448 });
      const extension = path.extname(input.name);
      const storedPath = id + (/^\.[a-z0-9]{1,12}$/i.test(extension) ? extension : "");
      const file = path.join(directory, storedPath);
      await writeFile(file, bytes, { mode: 384, flag: "wx" });
      try {
        const info = await stat(file);
        const resource = { id, workspaceId: input.workspaceId, name: input.name, role: input.role, ...classify(input.name), size: bytes.length, addedAt: (/* @__PURE__ */ new Date()).toISOString(), ...input.sourceSessionId ? { sourceSessionId: input.sourceSessionId } : {}, path: input.name, storedPath, origin: "upload", modifiedAt: info.mtimeMs };
        index.resources.unshift(resource);
        await this.save(input.workspaceId, index);
        return this.public(resource, workspace);
      } catch (error) {
        await unlink(file).catch(() => {
        });
        throw error;
      }
    });
  }
  async remove(workspaceId, id) {
    identifier(id);
    await this.mutate(workspaceId, async () => {
      await this.workspace(workspaceId);
      const index = await this.index(workspaceId);
      if (!index.resources.some((r) => r.id === id)) throw new SpaceError("RESOURCE_NOT_FOUND", "\u8D44\u6E90\u4E0D\u5B58\u5728\u3002", 404);
      index.resources = index.resources.filter((r) => r.id !== id);
      await this.save(workspaceId, index);
    });
  }
  async read(workspaceId, id) {
    identifier(id);
    const workspace = await this.workspace(workspaceId);
    const stored = (await this.index(workspaceId)).resources.find((r) => r.id === id);
    if (!stored) throw new SpaceError("RESOURCE_NOT_FOUND", "\u8D44\u6E90\u4E0D\u5B58\u5728\u3002", 404);
    const file = await this.location(stored, workspace);
    const handle = await open(file, constants.O_RDONLY | constants.O_NOFOLLOW);
    try {
      const info = await handle.stat();
      if (!info.isFile() || info.size > this.maxFileBytes) throw new SpaceError("FILE_TOO_LARGE", "\u6587\u4EF6\u4E0D\u53EF\u8BFB\u53D6\u6216\u8D85\u8FC7\u4E0A\u9650\u3002", 413);
      const bytes = await handle.readFile();
      if (bytes.length > this.maxFileBytes) throw new SpaceError("FILE_TOO_LARGE", "\u8BFB\u53D6\u671F\u95F4\u6587\u4EF6\u8D85\u8FC7\u4E0A\u9650\u3002", 413);
      await this.location(stored, workspace);
      return { resource: await this.public(stored, workspace), bytes, absolutePath: file };
    } finally {
      await handle.close();
    }
  }
  async preview(workspaceId, id) {
    const { resource, bytes } = await this.read(workspaceId, id);
    if (resource.kind === "text") return { kind: "text", text: bytes.subarray(0, this.maxTextBytes).toString("utf8"), truncated: bytes.length > this.maxTextBytes };
    return { kind: resource.kind };
  }
};

// src/shared.ts
var API = "/dsh-space/api";

// src/http.ts
function fence(req) {
  const address = req.socket.remoteAddress;
  if (!address || !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(address)) throw new SpaceError("LOCAL_ONLY", "\u8D44\u6E90\u5E93\u4EC5\u5141\u8BB8\u672C\u673A\u8BBF\u95EE\u3002", 403);
  const host = req.headers.host;
  if (!host || !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host)) throw new SpaceError("UNTRUSTED_HOST", "\u8BF7\u6C42\u4E3B\u673A\u4E0D\u53D7\u4FE1\u4EFB\u3002", 403);
  if (req.headers["sec-fetch-site"] === "cross-site") throw new SpaceError("UNTRUSTED_ORIGIN", "\u62D2\u7EDD\u8DE8\u7AD9\u8BF7\u6C42\u3002", 403);
  if (req.headers.origin && req.headers.origin !== `http://${host}`) throw new SpaceError("UNTRUSTED_ORIGIN", "\u8BF7\u6C42\u6765\u6E90\u4E0D\u5339\u914D\u3002", 403);
}
function json(res, status, body2) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  res.end(JSON.stringify(body2));
}
async function body(req, limit) {
  if (req.headers["content-type"]?.split(";")[0].trim() !== "application/json") throw new SpaceError("CONTENT_TYPE", "\u8BF7\u6C42\u5FC5\u987B\u4F7F\u7528 JSON\u3002", 415);
  if (Number(req.headers["content-length"] ?? 0) > limit) throw new SpaceError("BODY_TOO_LARGE", "\u8BF7\u6C42\u8D85\u8FC7\u4E0A\u4F20\u4E0A\u9650\u3002", 413);
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new SpaceError("BODY_TOO_LARGE", "\u8BF7\u6C42\u8D85\u8FC7\u4E0A\u4F20\u4E0A\u9650\u3002", 413);
    chunks.push(Buffer.from(chunk));
  }
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
    return parsed;
  } catch {
    throw new SpaceError("INVALID_JSON", "\u65E0\u6548\u7684 JSON \u8BF7\u6C42\u3002");
  }
}
function string(value) {
  if (typeof value !== "string") throw new SpaceError("INVALID_INPUT", "\u8BF7\u6C42\u5B57\u6BB5\u5FC5\u987B\u662F\u6587\u672C\u3002");
  return value;
}
function role(value) {
  if (value !== "input" && value !== "output") throw new SpaceError("INVALID_ROLE", "\u8BF7\u9009\u62E9\u8F93\u5165\u8D44\u6599\u6216\u751F\u6210\u6210\u679C\u3002");
  return value;
}
function createHandler(store, workspaces) {
  return async (req, res, peer) => {
    try {
      fence(req);
      if (peer?.principal.kind !== "owner") throw new SpaceError("FORBIDDEN", "\u5F53\u524D\u8FDE\u63A5\u65E0\u6743\u8BBF\u95EE\u9879\u76EE\u8D44\u6E90\u3002", 403);
      const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
      const route = url.pathname.slice(API.length);
      const workspaceId = url.searchParams.get("workspaceId") ?? "";
      const id = url.searchParams.get("id") ?? "";
      if (req.method === "GET" && route === "/workspaces") {
        json(res, 200, workspaces());
        return;
      }
      if (req.method === "GET" && route === "/resources") {
        json(res, 200, await store.list(workspaceId));
        return;
      }
      if (req.method === "GET" && route === "/preview") {
        json(res, 200, await store.preview(workspaceId, id));
        return;
      }
      if (req.method === "GET" && route === "/file") {
        const { resource, bytes } = await store.read(workspaceId, id);
        const download = url.searchParams.get("download") === "1" || resource.kind === "other" || resource.kind === "text";
        res.writeHead(200, { "Content-Type": resource.mime, "Content-Length": bytes.length, "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store", "Content-Security-Policy": "sandbox; default-src 'none'", "Content-Disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(resource.name).replace(/'/g, "%27")}` });
        res.end(bytes);
        return;
      }
      if (req.method === "DELETE" && route === "/resources") {
        await store.remove(workspaceId, id);
        json(res, 200, { removed: true });
        return;
      }
      if (req.method === "POST" && ["/register", "/upload"].includes(route)) {
        const data = await body(req, Math.ceil(store.maxFileBytes / 3) * 4 + 4096);
        const common = { workspaceId: string(data.workspaceId), role: role(data.role), ...data.sourceSessionId === void 0 ? {} : { sourceSessionId: string(data.sourceSessionId) } };
        const resource = route === "/register" ? await store.register({ ...common, path: string(data.path) }) : await store.upload({ ...common, name: string(data.name), base64: string(data.base64) });
        json(res, 201, resource);
        return;
      }
      throw new SpaceError("NOT_FOUND", "\u63A5\u53E3\u4E0D\u5B58\u5728\u6216\u65B9\u6CD5\u4E0D\u53D7\u652F\u6301\u3002", 404);
    } catch (error) {
      const failure = error instanceof SpaceError ? error : new SpaceError("INTERNAL_ERROR", "\u8D44\u6E90\u5E93\u64CD\u4F5C\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u6587\u4EF6\u662F\u5426\u4ECD\u53EF\u8BBF\u95EE\u3002", 500);
      if (!res.headersSent) json(res, failure.status, { error: failure.code, message: failure.message });
      else res.destroy();
    }
  };
}

// src/index.ts
var inject = ["webServer", "workspaceRegistry", "sessionPersistence", "tools", "attachments"];
function apply(ctx) {
  const registry = ctx.workspaceRegistry;
  function info(w) {
    const cwd = w.defaultEnvironmentId ? registry.environments?.mainDirectory(w.defaultEnvironmentId) : w.path;
    if (!cwd || !path2.isAbsolute(cwd)) throw new SpaceError("NO_DIRECTORY", "\u5DE5\u4F5C\u533A\u7F3A\u5C11\u53EF\u7528\u7684\u4E3B\u76EE\u5F55\u3002");
    return { id: w.id, title: w.title, cwd };
  }
  const workspaces = () => registry.list().map(info);
  const store = new SpaceStore({
    dataDir: path2.join(resolveDshHome(), "dsh-project-space"),
    workspace: async (id) => {
      const w = registry.get(WorkspaceId(id));
      return w ? info(w) : void 0;
    },
    sourceSession: async (id, workspace) => {
      if (registry.resolveBySession) return registry.resolveBySession(id)?.id === workspace.id;
      const snapshot = await ctx.sessionPersistence.stat(id);
      if (!snapshot?.header.cwd) return false;
      return await realpath2(snapshot.header.cwd) === workspace.cwd;
    }
  });
  ctx.effect(() => ctx.webServer.register({
    kind: "prefix",
    path: API,
    auth: "required",
    handler: createHandler(store, workspaces)
  }));
  async function target(exec) {
    if (!exec.agent) throw new SpaceError("NO_SESSION", "\u8BE5\u5DE5\u5177\u9700\u8981\u5DE5\u4F5C\u533A\u4F1A\u8BDD\u3002");
    const session = exec.agent.session;
    let workspaceId;
    if (registry.resolveBySession) {
      workspaceId = registry.resolveBySession(session.id)?.id;
    } else if (session.header.cwd) {
      const cwd = await realpath2(session.header.cwd);
      workspaceId = workspaces().find((w) => w.cwd === cwd)?.id;
    }
    if (!workspaceId) throw new SpaceError("NO_WORKSPACE", "\u5F53\u524D\u4F1A\u8BDD\u5C1A\u672A\u52A0\u5165\u5DE5\u4F5C\u533A\u3002");
    return { workspaceId, sourceSessionId: session.id };
  }
  const output = { schema: { type: "string" }, render: (_args, value) => [{ type: "text", text: value }] };
  ctx.effect(() => ctx.tools.register(defineTool({
    name: "space_add_resource",
    description: "Register an existing file in the current workspace resource library. Use after producing a document, image, PDF or other deliverable. Registration never copies, moves or deletes the workspace file.",
    parameters: { path: { type: "string", required: true, description: "Path inside the workspace main directory. Use an absolute path if your session runs in another directory." }, role: { type: "string", enum: ["input", "output"], required: true } },
    output,
    execute: async (args, exec) => JSON.stringify(await store.register({ ...await target(exec), path: args.path, role: args.role }))
  })));
  ctx.effect(() => ctx.tools.register(defineTool({
    name: "space_list_resources",
    description: "List this workspace reference files and deliverables from all sessions, including resource IDs and missing/changed status.",
    parameters: {},
    output,
    execute: async (_args, exec) => JSON.stringify(await store.list((await target(exec)).workspaceId))
  })));
  ctx.effect(() => ctx.tools.register(defineTool({
    name: "space_read_resource",
    description: "Read a resource by ID in the current workspace. Text is limited to 256 KiB, raster images are returned to vision-capable models. PDFs and other formats return a host path for the native file-reading tools.",
    parameters: { id: { type: "string", required: true } },
    output: { schema: { type: "string" }, render: (_args, value) => {
      const result = JSON.parse(value);
      if (result.attachment) return [{ type: "image", attachment: result.attachment }];
      return [{ type: "text", text: value }];
    } },
    execute: async (args, exec) => {
      const { resource, bytes, absolutePath } = await store.read((await target(exec)).workspaceId, args.id);
      if (resource.kind === "image") return JSON.stringify({ name: resource.name, attachment: await ctx.attachments.saveImage({ data: bytes, mediaType: resource.mime, name: resource.name }) });
      if (resource.kind === "text") return JSON.stringify({ name: resource.name, text: bytes.subarray(0, store.maxTextBytes).toString("utf8"), truncated: bytes.length > store.maxTextBytes });
      return JSON.stringify({ name: resource.name, kind: resource.kind, path: absolutePath, note: "Read this format using the appropriate host file-reading tool." });
    }
  })));
}
export {
  apply,
  inject
};
