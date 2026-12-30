window.__ModuleLoader__.load({id:"dsh-project-space",factory:(require)=>{const module={exports:{}};const exports=module.exports;
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.tsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);
var import_react3 = __toESM(require("react"), 1);

// src/shared.ts
var API = "/dsh-space/api";

// src/client/controller.ts
async function request(route, init) {
  const response = await fetch(`${API}${route}`, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message ?? `HTTP ${response.status}`);
  return data;
}
function resourceUrl(resource, download = false) {
  return `${API}/file?${new URLSearchParams({ workspaceId: resource.workspaceId, id: resource.id, ...download ? { download: "1" } : {} })}`;
}
var Library = class {
  value = { workspaces: [], workspaceId: "", resources: [], loading: false, busy: false, error: "" };
  listeners = /* @__PURE__ */ new Set();
  epoch = 0;
  disposed = false;
  getSnapshot = () => this.value;
  subscribe = (listener) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  publish(update) {
    if (this.disposed) return;
    this.value = { ...this.value, ...update };
    for (const listener of this.listeners) listener();
  }
  dispose() {
    this.disposed = true;
    this.epoch++;
    this.listeners.clear();
  }
  error = (error) => this.publish({ error: error instanceof Error ? error.message : String(error) });
  async load(workspaceId) {
    const epoch = ++this.epoch;
    this.publish({ loading: true, resources: [], error: "", ...workspaceId ? { workspaceId } : {} });
    try {
      const workspaces = await request("/workspaces");
      const chosen = workspaceId ?? this.value.workspaceId;
      const id = workspaces.some((w) => w.id === chosen) ? chosen : workspaces[0]?.id ?? "";
      const resources = id ? await request(`/resources?${new URLSearchParams({ workspaceId: id })}`) : [];
      if (epoch === this.epoch) this.publish({ workspaces, workspaceId: id, resources, loading: false });
    } catch (error) {
      if (epoch === this.epoch) {
        this.publish({ loading: false });
        this.error(error);
      }
    }
  }
  async mutate(operation) {
    if (this.value.busy) return;
    const id = this.value.workspaceId;
    this.publish({ busy: true, error: "" });
    try {
      await operation();
      await this.load(this.value.workspaceId || id);
    } catch (error) {
      this.error(error);
    } finally {
      this.publish({ busy: false });
    }
  }
  register(filePath, role, sourceSessionId) {
    const workspaceId = this.value.workspaceId;
    return this.mutate(() => request("/register", { method: "POST", body: JSON.stringify({ workspaceId, path: filePath, role, sourceSessionId }) }));
  }
  upload(file, role, sourceSessionId) {
    const workspaceId = this.value.workspaceId;
    return this.mutate(async () => {
      if (file.size > 20 * 1024 * 1024) throw new Error("\u6587\u4EF6\u8D85\u8FC7 20 MiB \u4E0A\u9650\u3002");
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("\u65E0\u6CD5\u8BFB\u53D6\u6587\u4EF6\u3002"));
        reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
        reader.readAsDataURL(file);
      });
      return request("/upload", { method: "POST", body: JSON.stringify({ workspaceId, name: file.name, base64: data, role, sourceSessionId }) });
    });
  }
  remove(resource) {
    return this.mutate(() => request(`/resources?${new URLSearchParams({ workspaceId: resource.workspaceId, id: resource.id })}`, { method: "DELETE" }));
  }
};
function preview(resource, signal) {
  return request(`/preview?${new URLSearchParams({ workspaceId: resource.workspaceId, id: resource.id })}`, { signal });
}

// src/client/page.tsx
var import_react = __toESM(require("react"), 1);
var size = (bytes) => bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KiB` : `${(bytes / 1024 / 1024).toFixed(1)} MiB`;
function Icon({ name, size: size2 = 16 }) {
  const paths = { folder: "M3 7V5a1 1 0 0 1 1-1h6l2 3h8a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7h9", back: "M19 12H5m6-6-6 6 6 6", refresh: "M20 7v5h-5m5-5a8 8 0 1 0 0 10", plus: "M12 5v14M5 12h14", upload: "M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4", search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0", reuse: "M5 7h10a4 4 0 0 1 4 4v2a4 4 0 0 1-4 4H5m4-4-4 4 4 4", close: "m6 6 12 12M18 6 6 18" };
  return /* @__PURE__ */ import_react.default.createElement("svg", { className: "dsp-icon", width: size2, height: size2, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.65", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, /* @__PURE__ */ import_react.default.createElement("path", { d: paths[name] }));
}
function FileGlyph() {
  return /* @__PURE__ */ import_react.default.createElement("svg", { viewBox: "0 0 52 64", fill: "none", "aria-hidden": "true" }, /* @__PURE__ */ import_react.default.createElement("path", { d: "M8 2h23l13 13v43a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4Z", fill: "white", stroke: "currentColor", strokeWidth: "1.5" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "M31 2v10a3 3 0 0 0 3 3h10", fill: "#e8f1ff", stroke: "currentColor", strokeWidth: "1.5" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "M14 30h20M14 37h20M14 44h13", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round" }));
}
var format = (resource) => resource.name.match(/\.([a-z0-9]{1,6})$/i)?.[1].toUpperCase() ?? (resource.kind === "text" ? "TEXT" : resource.kind.toUpperCase());
function ResourcePreview({ resource, t }) {
  const [value, setValue] = (0, import_react.useState)();
  const [error, setError] = (0, import_react.useState)("");
  (0, import_react.useEffect)(() => {
    const controller = new AbortController();
    setValue(void 0);
    setError("");
    preview(resource, controller.signal).then(setValue).catch((error2) => {
      if (!controller.signal.aborted) setError(error2.message);
    });
    return () => controller.abort();
  }, [resource]);
  if (error) return /* @__PURE__ */ import_react.default.createElement("p", { role: "alert" }, error);
  if (!value) return /* @__PURE__ */ import_react.default.createElement("p", null, t("loading"));
  if (value.kind === "image") return /* @__PURE__ */ import_react.default.createElement("img", { src: resourceUrl(resource), alt: resource.name });
  if (value.kind === "pdf") return /* @__PURE__ */ import_react.default.createElement("iframe", { src: resourceUrl(resource), title: resource.name });
  if (value.kind === "text") return /* @__PURE__ */ import_react.default.createElement(import_react.default.Fragment, null, /* @__PURE__ */ import_react.default.createElement("pre", null, value.text), value.truncated && /* @__PURE__ */ import_react.default.createElement("p", { className: "dsp-muted" }, t("truncate")));
  return /* @__PURE__ */ import_react.default.createElement("p", null, t("noPreview"));
}
function Detail({ resource, t, reuse, openSource, remove, close, busy }) {
  const dialog = (0, import_react.useRef)(null);
  (0, import_react.useEffect)(() => {
    const previous = document.activeElement;
    const node = dialog.current;
    node.querySelector("button")?.focus();
    const keys = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
      if (event.key === "Tab") {
        const controls = [...node.querySelectorAll("button:not(:disabled),a[href],iframe")];
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    node.addEventListener("keydown", keys);
    return () => {
      node.removeEventListener("keydown", keys);
      previous?.focus();
    };
  }, [close]);
  return /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-modal", onClick: (event) => {
    if (event.target === event.currentTarget) close();
  } }, /* @__PURE__ */ import_react.default.createElement("div", { ref: dialog, className: "dsp-dialog", role: "dialog", "aria-modal": "true", "aria-label": resource.name }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-dialog-header" }, /* @__PURE__ */ import_react.default.createElement("h2", { id: "dsp-detail-title" }, resource.name), /* @__PURE__ */ import_react.default.createElement("button", { onClick: close }, t("close"))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-dialog-content" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-preview" }, /* @__PURE__ */ import_react.default.createElement(ResourcePreview, { resource, t })), /* @__PURE__ */ import_react.default.createElement("aside", { className: "dsp-details" }, /* @__PURE__ */ import_react.default.createElement("span", { className: `dsp-role ${resource.role}` }, t(resource.role)), /* @__PURE__ */ import_react.default.createElement("p", { className: "dsp-muted" }, size(resource.size), " \xB7 ", t(resource.kind)), /* @__PURE__ */ import_react.default.createElement("dl", null, /* @__PURE__ */ import_react.default.createElement("dt", null, resource.origin === "upload" ? t("storedCopy") : t("projectPath")), /* @__PURE__ */ import_react.default.createElement("dd", { className: "dsp-path" }, resource.path), /* @__PURE__ */ import_react.default.createElement("dt", null, t("added")), /* @__PURE__ */ import_react.default.createElement("dd", null, new Date(resource.addedAt).toLocaleString()), /* @__PURE__ */ import_react.default.createElement("dt", null, t("source")), /* @__PURE__ */ import_react.default.createElement("dd", null, resource.sourceSessionId ? /* @__PURE__ */ import_react.default.createElement("button", { onClick: () => {
    close();
    openSource(resource.sourceSessionId);
  } }, t("source")) : t("noSource")), /* @__PURE__ */ import_react.default.createElement("dt", null, t("available")), /* @__PURE__ */ import_react.default.createElement("dd", null, t(resource.status))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-actions" }, /* @__PURE__ */ import_react.default.createElement("button", { className: "dsp-primary", disabled: busy || resource.status === "missing", onClick: () => {
    close();
    void reuse(resource);
  } }, t("reuse")), /* @__PURE__ */ import_react.default.createElement("a", { className: "dsp-button", href: resourceUrl(resource, true), download: resource.name }, t("download")), /* @__PURE__ */ import_react.default.createElement("button", { className: "dsp-danger", disabled: busy, onClick: remove }, t("remove"))), /* @__PURE__ */ import_react.default.createElement("p", { className: "dsp-muted dsp-foot" }, t("removeHint"))))));
}
function SpacePage(props) {
  const { t } = props;
  const library = props.useLibrary((value) => value);
  const [role, setRole] = (0, import_react.useState)("all");
  const [kind, setKind] = (0, import_react.useState)("all");
  const [query, setQuery] = (0, import_react.useState)("");
  const [form, setForm] = (0, import_react.useState)();
  const [addRole, setAddRole] = (0, import_react.useState)("input");
  const [filePath, setFilePath] = (0, import_react.useState)("");
  const [selected, setSelected] = (0, import_react.useState)();
  const fileInput = (0, import_react.useRef)(null);
  const source = props.sourceSession;
  const workspace = library.workspaces.find((w) => w.id === library.workspaceId);
  const visible = library.resources.filter((r) => (role === "all" || r.role === role) && (kind === "all" || r.kind === kind) && `${r.name} ${r.path}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const close = import_react.default.useCallback(() => setSelected(void 0), []);
  return /* @__PURE__ */ import_react.default.createElement("section", { className: "dsp", "aria-label": t("panel") }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-shell" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-top" }, /* @__PURE__ */ import_react.default.createElement("div", null, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-eyebrow" }, /* @__PURE__ */ import_react.default.createElement("span", null, "PROJECT SPACE"), /* @__PURE__ */ import_react.default.createElement("span", { className: "dsp-eyebrow-dot", "aria-hidden": "true" }), /* @__PURE__ */ import_react.default.createElement("span", null, t("tools"))), /* @__PURE__ */ import_react.default.createElement("h1", null, t("title")), /* @__PURE__ */ import_react.default.createElement("p", { className: "dsp-muted" }, t("subtitle"))), /* @__PURE__ */ import_react.default.createElement("button", { className: "dsp-back", onClick: props.back }, /* @__PURE__ */ import_react.default.createElement(Icon, { name: "back" }), t("back"))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-project" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-project-info" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-workspace-icon" }, /* @__PURE__ */ import_react.default.createElement(Icon, { name: "folder", size: 23 })), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-project-text" }, /* @__PURE__ */ import_react.default.createElement("label", { htmlFor: "dsp-workspace" }, t("workspace")), /* @__PURE__ */ import_react.default.createElement("div", null, /* @__PURE__ */ import_react.default.createElement("select", { id: "dsp-workspace", value: library.workspaceId, disabled: library.busy, onChange: (event) => {
    setSelected(void 0);
    void props.load(event.target.value);
  } }, library.workspaces.map((w) => /* @__PURE__ */ import_react.default.createElement("option", { key: w.id, value: w.id }, w.title)))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-path dsp-project-path dsp-muted", title: workspace?.cwd }, workspace?.cwd ?? t("noWorkspace")))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-top-actions" }, /* @__PURE__ */ import_react.default.createElement("button", { onClick: () => void props.load(), disabled: library.busy || library.loading }, /* @__PURE__ */ import_react.default.createElement(Icon, { name: "refresh" }), t("refresh")), /* @__PURE__ */ import_react.default.createElement("button", { onClick: () => {
    setForm("register");
    setAddRole("output");
  }, disabled: !workspace || library.busy }, /* @__PURE__ */ import_react.default.createElement(Icon, { name: "plus" }), t("register")), /* @__PURE__ */ import_react.default.createElement("button", { className: "dsp-primary", onClick: () => {
    setForm("upload");
    setAddRole("input");
  }, disabled: !workspace || library.busy }, /* @__PURE__ */ import_react.default.createElement(Icon, { name: "upload" }), t("upload")))), library.error && /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-notice", role: "alert" }, library.error), form && /* @__PURE__ */ import_react.default.createElement("form", { className: "dsp-form", onSubmit: (event) => {
    event.preventDefault();
    if (filePath) void props.register(filePath, addRole, source());
  } }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-controls" }, /* @__PURE__ */ import_react.default.createElement("strong", null, t(form)), /* @__PURE__ */ import_react.default.createElement("select", { "aria-label": t("purpose"), value: addRole, onChange: (event) => setAddRole(event.target.value) }, /* @__PURE__ */ import_react.default.createElement("option", { value: "input" }, t("input")), /* @__PURE__ */ import_react.default.createElement("option", { value: "output" }, t("output"))), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", "aria-label": t("cancel"), onClick: () => setForm(void 0) }, /* @__PURE__ */ import_react.default.createElement(Icon, { name: "close" }))), form === "register" ? /* @__PURE__ */ import_react.default.createElement(import_react.default.Fragment, null, /* @__PURE__ */ import_react.default.createElement("label", { htmlFor: "dsp-path" }, t("path")), /* @__PURE__ */ import_react.default.createElement("input", { id: "dsp-path", type: "text", value: filePath, onChange: (event) => setFilePath(event.target.value), placeholder: "output/report.md", required: true }), /* @__PURE__ */ import_react.default.createElement("button", { className: "dsp-primary", disabled: library.busy || !filePath }, t("add"))) : /* @__PURE__ */ import_react.default.createElement(import_react.default.Fragment, null, /* @__PURE__ */ import_react.default.createElement("input", { ref: fileInput, "aria-label": t("upload"), type: "file", disabled: library.busy, onChange: (event) => {
    const file = event.target.files?.[0];
    if (file) void props.upload(file, addRole, source());
    event.target.value = "";
  } }), /* @__PURE__ */ import_react.default.createElement("p", { className: "dsp-muted" }, t("uploadHint")))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-tabs" }, ["all", "input", "output"].map((tab) => /* @__PURE__ */ import_react.default.createElement("button", { key: tab, "aria-pressed": role === tab, onClick: () => setRole(tab) }, t(tab), " ", /* @__PURE__ */ import_react.default.createElement("span", { className: "dsp-tab-count" }, library.resources.filter((r) => tab === "all" || r.role === tab).length)))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-controls" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-search" }, /* @__PURE__ */ import_react.default.createElement(Icon, { name: "search" }), /* @__PURE__ */ import_react.default.createElement("input", { "aria-label": t("search"), placeholder: t("search"), value: query, onChange: (event) => setQuery(event.target.value) })), /* @__PURE__ */ import_react.default.createElement("select", { "aria-label": t("anyKind"), value: kind, onChange: (event) => setKind(event.target.value) }, /* @__PURE__ */ import_react.default.createElement("option", { value: "all" }, t("anyKind")), ["text", "image", "pdf", "other"].map((k) => /* @__PURE__ */ import_react.default.createElement("option", { key: k, value: k }, t(k)))), /* @__PURE__ */ import_react.default.createElement("span", { className: "dsp-muted dsp-resource-count" }, visible.length, " ", t("count"))), library.loading ? /* @__PURE__ */ import_react.default.createElement("p", { role: "status" }, t("loading")) : visible.length === 0 ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-blank" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-blank-icon" }, /* @__PURE__ */ import_react.default.createElement(Icon, { name: "folder", size: 28 })), /* @__PURE__ */ import_react.default.createElement("h2", null, library.resources.length ? t("noMatch") : t("empty")), /* @__PURE__ */ import_react.default.createElement("p", { className: "dsp-muted" }, t("emptyHint")), /* @__PURE__ */ import_react.default.createElement("p", { className: "dsp-muted dsp-foot" }, t("toolHint"))) : /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-grid" }, visible.map((resource) => /* @__PURE__ */ import_react.default.createElement("article", { className: "dsp-card", key: resource.id }, /* @__PURE__ */ import_react.default.createElement("button", { className: "dsp-card-open", "aria-label": `${t("preview")} ${resource.name}`, onClick: () => setSelected(resource) }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-thumb", "data-kind": resource.kind }, resource.kind === "image" && resource.status !== "missing" ? /* @__PURE__ */ import_react.default.createElement("img", { src: resourceUrl(resource), alt: "", loading: "lazy" }) : /* @__PURE__ */ import_react.default.createElement(FileGlyph, null), /* @__PURE__ */ import_react.default.createElement("span", { className: "dsp-file-format" }, format(resource))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-card-body" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-name", title: resource.name }, resource.name), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-card-meta dsp-muted" }, /* @__PURE__ */ import_react.default.createElement("span", null, size(resource.size)), /* @__PURE__ */ import_react.default.createElement("span", null, new Date(resource.addedAt).toLocaleDateString())), resource.status !== "available" && /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-state" }, t(resource.status)))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsp-card-footer" }, /* @__PURE__ */ import_react.default.createElement("span", { className: `dsp-role ${resource.role}` }, t(resource.role)), /* @__PURE__ */ import_react.default.createElement("button", { disabled: library.busy || resource.status === "missing", onClick: () => void props.reuse(resource) }, /* @__PURE__ */ import_react.default.createElement(Icon, { name: "reuse", size: 13 }), t("reuse")))))), /* @__PURE__ */ import_react.default.createElement("p", { className: "dsp-muted dsp-foot" }, t("help")), selected && /* @__PURE__ */ import_react.default.createElement(Detail, { resource: selected, t, busy: library.busy, reuse: props.reuse, openSource: props.openSource, remove: () => {
    close();
    void props.remove(selected);
  }, close })));
}

// src/client/compatibility.ts
function connectPluginManager(ctx, updater) {
  ctx.inject(["pluginNavigation"], (scope) => updater.navigateWith(scope.pluginNavigation));
  ctx.inject(["remote", "remote.pluginManager"], (scope) => {
    const { remote } = scope;
    return updater.connect(remote.pluginManager);
  });
}
async function listBundles(manager) {
  try {
    return await manager.listBundles({});
  } catch (error) {
    if (!(error instanceof Error) || !/listBundles expected 0 argument/.test(error.message)) throw error;
    return manager.listBundles();
  }
}

// src/client/updates.ts
var pluginId = "dsh-project-space";
function updateSource(bundle) {
  if (!bundle?.installed || !bundle.enabled || bundle.readOnlyReason || bundle.error) return "restricted";
  if (bundle.update === "registry" || bundle.update === "git") return bundle.update;
  return "manual";
}
function createUpdater(current) {
  let manager, navigation;
  let generation = 0;
  let state = { current, source: "unavailable", canOpen: false };
  const listeners = /* @__PURE__ */ new Set();
  function patch(values) {
    state = { ...state, ...values };
    for (const listener of listeners) listener();
  }
  async function refresh() {
    const ticket = ++generation;
    if (!manager || !listeners.size) return;
    try {
      const reply = await listBundles(manager);
      if (ticket !== generation) return;
      const bundle = reply.ok ? reply.value.find((item) => item.name === pluginId) : void 0;
      patch({ source: reply.ok ? updateSource(bundle) : "unavailable" });
    } catch {
      if (ticket === generation) patch({ source: "unavailable" });
    }
  }
  return {
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1) void refresh();
      return () => {
        listeners.delete(listener);
        if (!listeners.size) generation++;
      };
    },
    connect(service) {
      manager = service;
      void refresh();
      return () => {
        if (manager !== service) return;
        manager = void 0;
        generation++;
        patch({ source: "unavailable" });
      };
    },
    navigateWith(service) {
      navigation = service;
      patch({ canOpen: typeof service?.openBundle === "function" });
      return () => {
        if (navigation !== service) return;
        navigation = void 0;
        patch({ canOpen: false });
      };
    },
    open(close) {
      if (!navigation || !state.canOpen) return;
      try {
        close?.();
        navigation.openBundle(pluginId);
      } catch {
        patch({ canOpen: false });
      }
    }
  };
}

// src/client/update-panel.tsx
var import_react2 = __toESM(require("react"), 1);
function UpdatePanel({ updater, t, close }) {
  const { current, source, canOpen } = (0, import_react2.useSyncExternalStore)(updater.subscribe, updater.getSnapshot);
  return /* @__PURE__ */ import_react2.default.createElement("section", { className: "dsp-settings", "aria-label": t("updates"), "data-update-source": source }, /* @__PURE__ */ import_react2.default.createElement("h2", null, t("panel")), /* @__PURE__ */ import_react2.default.createElement("div", { className: "dsp-update-row" }, /* @__PURE__ */ import_react2.default.createElement("div", null, /* @__PURE__ */ import_react2.default.createElement("strong", null, t("updates")), /* @__PURE__ */ import_react2.default.createElement("p", null, t("running"), " v", current)), canOpen && /* @__PURE__ */ import_react2.default.createElement("button", { onClick: () => updater.open(close) }, t("manage"))), /* @__PURE__ */ import_react2.default.createElement("p", { role: "status" }, t(source), !canOpen && t("openManually")), /* @__PURE__ */ import_react2.default.createElement("p", null, /* @__PURE__ */ import_react2.default.createElement("a", { href: "https://github.com/xinyang20/dsh-project-space/releases", target: "_blank", rel: "noopener noreferrer" }, t("releases")), " \xB7 ", /* @__PURE__ */ import_react2.default.createElement("a", { href: "https://github.com/xinyang20/dsh-project-space#\u5B89\u88C5", target: "_blank", rel: "noopener noreferrer" }, t("migration"))));
}

// src/client/style.ts
var css = `
.dsp { --dsp-bg:#f5f6f8; --dsp-surface:#fff; --dsp-ink:#16181d; --dsp-muted:#676d78; --dsp-line:#e0e4eb; --dsp-blue:#e8f1ff; --dsp-blue-ink:#315fa8; --dsp-focus:#648fd8; height:100%; overflow:auto; color:var(--dsp-ink); background:var(--dsp-bg); color-scheme:light; font:14px/1.55 system-ui,sans-serif; }
.dsp * { box-sizing:border-box; }
.dsp-shell { max-width:1400px; margin:auto; padding:40px 40px 32px; }
.dsp-icon { flex:none; vertical-align:middle; }
.dsp-eyebrow { display:flex; align-items:center; gap:10px; color:var(--dsp-muted); font-size:11px; font-weight:650; letter-spacing:.09em; }
.dsp-eyebrow span:first-child { color:var(--dsp-ink); }
.dsp-eyebrow-dot { width:5px; height:5px; border-radius:50%; background:#a5c3f3; }
.dsp h1 { color:var(--dsp-ink); font-size:32px; line-height:1.25; font-weight:650; letter-spacing:-.04em; margin:12px 0 10px; }
.dsp h2 { font-size:17px; line-height:1.4; margin:0 0 8px; }
.dsp p { margin:8px 0; }
.dsp-muted { color:var(--dsp-muted); }
.dsp button,.dsp select,.dsp input,.dsp a.dsp-button { font:inherit; border:1px solid var(--dsp-line); border-radius:9px; padding:9px 13px; background:var(--dsp-surface); color:var(--dsp-ink); }
.dsp button,.dsp a { cursor:pointer; }
.dsp button,.dsp a.dsp-button { display:inline-flex; align-items:center; justify-content:center; gap:7px; transition:background .15s,border-color .15s,box-shadow .15s; }
.dsp button:hover,.dsp a.dsp-button:hover { border-color:#b7c7df; background:#f0f4fa; }
.dsp button:focus-visible,.dsp a:focus-visible,.dsp input:focus-visible,.dsp select:focus-visible { outline:2px solid var(--dsp-focus); outline-offset:3px; }
.dsp button:disabled { cursor:default; opacity:.45; }
.dsp .dsp-primary { background:var(--dsp-ink); border-color:var(--dsp-ink); color:white; font-weight:550; }
.dsp .dsp-primary:hover { background:#303640; border-color:#303640; }
.dsp .dsp-button { text-decoration:none; }
.dsp .dsp-back { background:transparent; border-color:transparent; color:var(--dsp-muted); }
.dsp-top { display:flex; justify-content:space-between; gap:24px; align-items:center; margin-bottom:30px; }
.dsp-top-actions,.dsp-controls,.dsp-tabs,.dsp-actions { display:flex; gap:9px; align-items:center; flex-wrap:wrap; }
.dsp-project { padding:20px; background:var(--dsp-surface); border:1px solid var(--dsp-line); border-radius:14px; margin:0 0 26px; display:flex; align-items:center; justify-content:space-between; gap:20px; box-shadow:0 2px 5px #10182803; }
.dsp-project-info { display:flex; align-items:center; gap:15px; min-width:0; flex:1; }
.dsp-workspace-icon { width:46px; height:46px; display:grid; place-items:center; flex:none; border:1px solid #d9e6fa; border-radius:12px; color:var(--dsp-blue-ink); background:var(--dsp-blue); }
.dsp-project-text { min-width:0; flex:1; }
.dsp-project label { display:block; font-size:11px; font-weight:550; color:var(--dsp-muted); margin-bottom:3px; }
.dsp-project select { min-width:160px; max-width:100%; border:0; padding:2px 24px 2px 0; font-size:15px; font-weight:600; }
.dsp-project .dsp-top-actions { flex:none; }
.dsp-path { font:12px/1.5 ui-monospace,monospace; overflow-wrap:anywhere; margin-top:6px; }
.dsp-project-path { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:11px; }
.dsp-tabs { border-bottom:1px solid var(--dsp-line); gap:8px; padding-bottom:14px; }
.dsp-tabs button { background:transparent; border-color:transparent; color:var(--dsp-muted); padding:8px 12px; font-weight:550; }
.dsp-tabs button[aria-pressed=true] { background:var(--dsp-blue); color:var(--dsp-blue-ink); border-color:#d9e6fa; }
.dsp-tab-count { min-width:22px; padding:0 5px; border-radius:5px; font-size:11px; font-weight:600; background:#e9ebef; color:#525966; }
.dsp-tabs button[aria-pressed=true] .dsp-tab-count { background:#d3e3fd; color:var(--dsp-blue-ink); }
.dsp-controls { margin:20px 0 22px; }
.dsp-search { position:relative; flex:1; min-width:180px; }
.dsp-search > svg { position:absolute; left:13px; top:50%; transform:translateY(-50%); color:#858c98; pointer-events:none; }
.dsp-search input { width:100%; padding-left:39px; }
.dsp input::placeholder { color:#868c96; }
.dsp-resource-count { font-size:12px; white-space:nowrap; }
.dsp-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:18px; }
.dsp-card { min-width:0; border:1px solid var(--dsp-line); border-radius:13px; overflow:hidden; background:var(--dsp-surface); transition:border-color .15s,box-shadow .15s,transform .15s; }
.dsp-card:hover { border-color:#bfd2ef; box-shadow:0 6px 20px #10182808; transform:translateY(-1px); }
.dsp .dsp-card-open { width:100%; border:0; border-radius:0; padding:0; text-align:left; display:block; background:var(--dsp-surface); }
.dsp .dsp-card-open:hover { background:var(--dsp-surface); }
.dsp .dsp-card-open:focus-visible { outline-offset:-3px; }
.dsp-thumb { height:154px; display:flex; justify-content:center; align-items:center; background:#eef1f5; position:relative; color:#8094b2; border-bottom:1px solid #e8ecf2; }
.dsp-thumb[data-kind=pdf] { background:#edf3fc; }
.dsp-thumb[data-kind=image] { background:#edf1f7; }
.dsp-thumb > svg { width:52px; height:62px; filter:drop-shadow(0 3px 3px #10182808); }
.dsp-thumb img { width:100%; height:100%; object-fit:contain; }
.dsp-file-format { position:absolute; right:12px; bottom:11px; font-size:10px; letter-spacing:.05em; font-weight:650; color:#5a6a80; background:#ffffffd9; border:1px solid #dde4ee; border-radius:5px; padding:2px 6px; }
.dsp-card-body { padding:16px 16px 12px; }
.dsp-name { font-size:13px; font-weight:600; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
.dsp-card-meta { margin-top:7px; display:flex; justify-content:space-between; gap:6px; font-size:11px; }
.dsp-role { display:inline-flex; align-items:center; gap:5px; font-size:11px; padding:3px 8px; border:1px solid #d9e6fa; border-radius:6px; background:var(--dsp-blue); color:var(--dsp-blue-ink); }
.dsp-role.output { background:#eef0f4; border-color:#e0e4eb; color:#414957; }
.dsp-state { font-size:11px; color:#596575; margin-top:8px; display:flex; align-items:center; gap:5px; }
.dsp-state:before { content:''; width:5px; height:5px; border-radius:50%; background:#7b8fae; }
.dsp-card-footer { padding:0 16px 15px; display:flex; justify-content:space-between; align-items:center; gap:8px; }
.dsp-card-footer button { padding:5px 7px; font-size:11px; background:transparent; border-color:transparent; color:#545e6c; }
.dsp-card-footer button:hover { background:var(--dsp-blue); color:var(--dsp-blue-ink); border-color:transparent; }
.dsp-blank { padding:65px 20px; text-align:center; border:1px dashed #cdd8e8; background:#f0f4fa; border-radius:14px; }
.dsp-blank-icon { display:grid; place-items:center; width:58px; height:58px; color:var(--dsp-blue-ink); background:var(--dsp-blue); border:1px solid #d9e6fa; border-radius:15px; margin:0 auto 16px; }
.dsp-notice { color:#37465d; background:var(--dsp-blue); border:1px solid #d2e2fa; border-radius:9px; padding:11px 15px; margin:16px 0; }
.dsp-form { margin:18px 0 26px; padding:20px; background:var(--dsp-surface); border:1px solid #cfddf2; border-radius:14px; }
.dsp-form .dsp-controls { margin:0 0 16px; }
.dsp-form .dsp-controls strong { flex:1; }
.dsp-form label { display:block; margin-bottom:6px; color:var(--dsp-muted); font-size:12px; }
.dsp-form input[type=text] { width:100%; margin:4px 0 14px; }
.dsp-form input[type=file] { max-width:100%; }
.dsp-foot { margin-top:25px; font-size:11px; }
.dsp-shell > .dsp-foot { padding-top:16px; border-top:1px solid var(--dsp-line); }
.dsp-modal { position:fixed; inset:0; z-index:1000; background:#10182866; display:flex; justify-content:center; align-items:center; padding:24px; }
.dsp-dialog { width:min(1080px,100%); height:min(780px,90vh); color:var(--dsp-ink); border:1px solid #ffffff80; border-radius:18px; background:var(--dsp-surface); box-shadow:0 24px 90px #10182833; display:flex; flex-direction:column; overflow:hidden; }
.dsp-dialog-header { padding:17px 22px; display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid var(--dsp-line); gap:20px; }
.dsp-dialog-header h2 { min-width:0; overflow-wrap:anywhere; margin:0; font-size:15px; }
.dsp-dialog-header button { flex:none; }
.dsp-dialog-content { display:grid; grid-template-columns:minmax(0,1fr) 280px; flex:1; min-height:0; }
.dsp-preview { padding:26px; min-width:0; overflow:auto; display:flex; flex-direction:column; background:#f5f7fa; }
.dsp-preview pre { white-space:pre-wrap; overflow-wrap:anywhere; font:13px/1.8 ui-monospace,monospace; margin:0; padding:24px; background:var(--dsp-surface); border:1px solid var(--dsp-line); border-radius:10px; }
.dsp-preview img { max-width:100%; max-height:100%; object-fit:contain; margin:auto; border-radius:6px; }
.dsp-preview iframe { border:0; flex:1; min-height:300px; width:100%; border-radius:8px; }
.dsp-details { padding:24px; background:var(--dsp-surface); border-left:1px solid var(--dsp-line); overflow:auto; }
.dsp-details dt { color:var(--dsp-muted); font-size:11px; margin-top:18px; }
.dsp-details dd { margin:5px 0 0; overflow-wrap:anywhere; font-size:12px; }
.dsp-details .dsp-actions { align-items:stretch; flex-direction:column; margin-top:25px; }
.dsp-details .dsp-danger { color:var(--dsp-muted); background:transparent; border-color:transparent; }
@media(max-width:1050px) { .dsp-project { align-items:flex-start; flex-direction:column; } .dsp-project-info { width:100%; } .dsp-project .dsp-top-actions { width:100%; justify-content:flex-end; } }
@media(max-width:800px) { .dsp-shell { padding:26px 20px; } .dsp-top { gap:14px; align-items:flex-start; flex-direction:column; } .dsp h1 { font-size:28px; } .dsp-top .dsp-back { padding:5px 0; } .dsp-project { padding:16px; } .dsp-project .dsp-top-actions { justify-content:flex-start; } .dsp-grid { grid-template-columns:repeat(auto-fill,minmax(190px,1fr)); gap:14px; } .dsp-dialog-content { display:block; overflow:auto; } .dsp-details { border-left:0; border-top:1px solid var(--dsp-line); } .dsp-preview { min-height:260px; padding:18px; } .dsp-preview pre { padding:16px; } .dsp-modal { padding:12px; } }
@media(max-width:440px) { .dsp-shell { padding:22px 14px; } .dsp-project .dsp-top-actions { gap:6px; } .dsp-project .dsp-top-actions button { font-size:12px; padding:8px 9px; } .dsp-tabs { gap:3px; } .dsp-tabs button { padding:8px; font-size:12px; } .dsp-grid { grid-template-columns:1fr; } .dsp-search { flex-basis:100%; } .dsp-resource-count { margin-left:auto; } }
@media(prefers-reduced-motion:reduce) { .dsp button,.dsp a.dsp-button,.dsp-card { transition:none; } .dsp-card:hover { transform:none; } }
`;
var updateCss = `
.dsp-settings { box-sizing:border-box; width:100%; max-width:780px; min-width:0; margin:auto; padding:clamp(12px,4vw,36px); color:var(--dsw-alias-label-primary,#16191f); font-size:14px; line-height:1.55; overflow-wrap:anywhere }
.dsp-settings a { color:inherit; text-decoration:underline; text-underline-offset:3px }
.dsp-settings h2 { font-size:23px; font-weight:600; margin:0 0 24px }
.dsp-settings p { margin:6px 0; color:var(--dsw-alias-label-secondary,#596170); font-size:13px }
.dsp-update-row { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; padding:16px 0; border-top:1px solid var(--dsw-alias-border-l2,#e2e6ed) }
.dsp-update-row button { box-sizing:border-box; max-width:100%; font:inherit; font-size:13px; color:inherit; background:var(--dsw-alias-bg-base,#fff); border:1px solid var(--dsw-alias-border-l3,#cfd5df); border-radius:9px; padding:8px 12px; cursor:pointer }
.dsp-update-row button:focus-visible { outline:3px solid #a3caff; outline-offset:2px }
`;

// src/client/locales.ts
var zh = {
  updates: "\u63D2\u4EF6\u66F4\u65B0",
  running: "\u5F53\u524D\u7248\u672C",
  manage: "\u7BA1\u7406\u63D2\u4EF6",
  registry: "\u5DF2\u901A\u8FC7 npm \u5B89\u88C5\u3002\u53EF\u5728 DSH \u63D2\u4EF6\u8BE6\u60C5\u9875\u68C0\u67E5\u5E76\u786E\u8BA4\u66F4\u65B0\u3002",
  git: "\u5F53\u524D\u4F7F\u7528\u56FA\u5B9A Git \u63D0\u4EA4\u3002\u53EF\u4ECE\u539F\u4ED3\u5E93\u66F4\u65B0\uFF0C\u6216\u6309\u8BF4\u660E\u8FC1\u79FB\u81F3 npm\u3002",
  manual: "\u5F53\u524D\u6765\u6E90\u4E0D\u652F\u6301\u6CE8\u518C\u8868\u66F4\u65B0\u3002\u5207\u6362\u81F3 npm \u524D\u8BF7\u8BB0\u4E0B\u539F\u5B89\u88C5\u6765\u6E90\uFF0C\u786E\u8BA4\u65B0\u7248\u53EF\u7528\u3002\u5F00\u53D1\u76EE\u5F55\u8BF7\u624B\u52A8\u7EF4\u62A4\u3002",
  restricted: "\u5F53\u524D\u63D2\u4EF6\u4E0D\u53EF\u4FEE\u6539\u6216\u672A\u6B63\u5E38\u52A0\u8F7D\uFF0C\u8BF7\u5728\u6709\u7BA1\u7406\u6743\u9650\u7684 DSH \u4E2D\u68C0\u67E5\u72B6\u6001\u3002",
  unavailable: "\u65E0\u6CD5\u8BFB\u53D6\u5B89\u88C5\u6765\u6E90\uFF0C\u8BF7\u5728 DSH \u4E2D\u67E5\u770B\u63D2\u4EF6\u8BE6\u60C5\u3002",
  openManually: "\u8BF7\u624B\u52A8\u6253\u5F00\u300C\u63D2\u4EF6 \u2192 dsh-project-space\u300D\u3002",
  releases: "\u7248\u672C\u8BB0\u5F55",
  migration: "\u5B89\u88C5\u4E0E\u8FC1\u79FB\u8BF4\u660E",
  panel: "\u9879\u76EE\u8D44\u6E90",
  title: "\u9879\u76EE\u8D44\u6E90",
  subtitle: "\u96C6\u4E2D\u7BA1\u7406\u9879\u76EE\u8D44\u6599\u4E0E\u751F\u6210\u6210\u679C\uFF0C\u968F\u65F6\u9884\u89C8\u3001\u5F15\u7528\u3002",
  workspace: "\u5DE5\u4F5C\u533A",
  all: "\u5168\u90E8\u8D44\u6E90",
  input: "\u8F93\u5165\u8D44\u6599",
  output: "\u751F\u6210\u6210\u679C",
  search: "\u641C\u7D22\u540D\u79F0\u6216\u8DEF\u5F84",
  anyKind: "\u6240\u6709\u7C7B\u578B",
  text: "\u6587\u6863\u4E0E\u6587\u672C",
  image: "\u56FE\u7247",
  pdf: "PDF",
  other: "\u5176\u4ED6\u6587\u4EF6",
  refresh: "\u5237\u65B0",
  upload: "\u4E0A\u4F20\u6587\u4EF6",
  register: "\u767B\u8BB0\u5DF2\u6709\u6587\u4EF6",
  path: "\u5DE5\u4F5C\u533A\u5185\u7684\u76F8\u5BF9\u6587\u4EF6\u8DEF\u5F84",
  add: "\u6DFB\u52A0\u5230\u8D44\u6E90\u5E93",
  loading: "\u6B63\u5728\u8BFB\u53D6\u8D44\u6E90\u2026",
  empty: "\u8FD9\u91CC\u8FD8\u6CA1\u6709\u8D44\u6E90",
  emptyHint: "\u4E0A\u4F20\u53C2\u8003\u8D44\u6599\uFF0C\u6216\u767B\u8BB0\u5DE5\u4F5C\u533A\u5185\u5DF2\u7ECF\u751F\u6210\u7684\u6587\u4EF6\u3002",
  noMatch: "\u6CA1\u6709\u7B26\u5408\u7B5B\u9009\u6761\u4EF6\u7684\u8D44\u6E90",
  noWorkspace: "\u8BF7\u5148\u5728 DSH \u4E2D\u6DFB\u52A0\u4E00\u4E2A\u5DE5\u4F5C\u533A",
  available: "\u53EF\u7528",
  changed: "\u6587\u4EF6\u5DF2\u4FEE\u6539",
  missing: "\u6587\u4EF6\u5DF2\u4E22\u5931\u6216\u4E0D\u53EF\u8BBF\u95EE",
  preview: "\u9884\u89C8",
  close: "\u5173\u95ED\u9884\u89C8",
  cancel: "\u53D6\u6D88\u6DFB\u52A0",
  download: "\u4E0B\u8F7D\u6587\u4EF6",
  reuse: "\u5F15\u7528\u5230\u5BF9\u8BDD",
  source: "\u6765\u6E90\u4F1A\u8BDD",
  noSource: "\u624B\u52A8\u6DFB\u52A0",
  remove: "\u79FB\u9664\u8BB0\u5F55",
  removeHint: "\u79FB\u9664\u8BB0\u5F55\u4E0D\u4F1A\u5220\u9664\u539F\u6587\u4EF6\u6216\u4E0A\u4F20\u526F\u672C\u3002",
  uploadHint: "\u5355\u4E2A\u6587\u4EF6\u6700\u591A 20 MiB\uFF1B\u4E0A\u4F20\u6587\u4EF6\u4FDD\u5B58\u4E3A\u8D44\u6599\u526F\u672C\u3002",
  truncate: "\u4EC5\u663E\u793A\u524D 256 KiB\u3002\u4E0B\u8F7D\u53EF\u83B7\u5F97\u5B8C\u6574\u6587\u4EF6\u3002",
  noPreview: "\u8BE5\u683C\u5F0F\u53EF\u4E0B\u8F7D\uFF0C\u6682\u4E0D\u652F\u6301\u9884\u89C8\u3002",
  projectPath: "\u9879\u76EE\u76EE\u5F55",
  storedCopy: "\u4E0A\u4F20\u526F\u672C",
  added: "\u6DFB\u52A0\u65F6\u95F4",
  purpose: "\u7528\u9014",
  back: "\u8FD4\u56DE\u5BF9\u8BDD",
  toolHint: "\u8BA9 DSH \u751F\u6210\u6210\u679C\u540E\u8C03\u7528 space_add_resource\uFF0C\u5373\u53EF\u5728\u8FD9\u91CC\u627E\u5230\u5B83\u3002",
  sourceBadge: "\u6709\u6765\u6E90\u4F1A\u8BDD",
  count: "\u4E2A\u8D44\u6E90",
  selected: "\u8D44\u6E90\u8BE6\u60C5",
  tools: "\u8DE8\u4F1A\u8BDD\u590D\u7528",
  help: "\u767B\u8BB0\u6587\u4EF6\u4FDD\u7559\u539F\u8DEF\u5F84\uFF1B\u4E0A\u4F20\u6587\u4EF6\u4FDD\u5B58\u526F\u672C\u3002\u8D44\u6E90\u5E93\u6309\u5DE5\u4F5C\u533A\u5206\u522B\u7BA1\u7406\u3002"
};
var en = {
  updates: "Plugin updates",
  running: "Current version",
  manage: "Manage plugin",
  registry: "Installed from npm. Check and confirm updates in DSH plugin details.",
  git: "Installed from a Git commit. Update from the same repository or migrate to npm.",
  manual: "This source does not support registry updates. Note your current source and confirm availability before switching to npm. Manage local projects manually.",
  restricted: "This plugin is unavailable or read-only. Check its status with an authorized DSH account.",
  unavailable: "Cannot read the installation source. Check the plugin details in DSH.",
  openManually: " Open Plugins \u2192 dsh-project-space manually.",
  releases: "Release notes",
  migration: "Installation and migration",
  panel: "Project resources",
  title: "Project resources",
  subtitle: "Keep project references and deliverables ready to preview and reuse.",
  workspace: "Workspace",
  all: "All resources",
  input: "References",
  output: "Deliverables",
  search: "Search names or paths",
  anyKind: "All types",
  text: "Documents & text",
  image: "Images",
  pdf: "PDF",
  other: "Other files",
  refresh: "Refresh",
  upload: "Upload file",
  register: "Register existing file",
  path: "Relative file path inside this workspace",
  add: "Add to library",
  loading: "Loading resources\u2026",
  empty: "No resources yet",
  emptyHint: "Upload reference files or register files already produced in your workspace.",
  noMatch: "No matching resources",
  noWorkspace: "Add a workspace in DSH first",
  available: "Available",
  changed: "File changed",
  missing: "Missing or inaccessible",
  preview: "Preview",
  close: "Close preview",
  cancel: "Cancel adding",
  download: "Download file",
  reuse: "Use in conversation",
  source: "Source conversation",
  noSource: "Manually added",
  remove: "Remove record",
  removeHint: "Removing a record keeps both the original file and uploaded copy.",
  uploadHint: "20 MiB per file; uploads are saved as reference copies.",
  truncate: "Showing the first 256 KiB. Download the complete file.",
  noPreview: "Download this format; preview is not supported yet.",
  projectPath: "Project directory",
  storedCopy: "Uploaded copy",
  added: "Added",
  purpose: "Purpose",
  back: "Back to conversation",
  toolHint: "Ask DSH to call space_add_resource after producing a deliverable.",
  sourceBadge: "Has source conversation",
  count: "resources",
  selected: "Resource details",
  tools: "Reuse across conversations",
  help: "Registration keeps the original path. Uploads create copies. Each workspace has its own library."
};

// src/client/index.tsx
var PANEL = pluginId;
var inject = ["slots", "layout", "locale", "sessions", "workspaces", "uiWorkspace", "conversation", "uiSession"];
function SpaceIcon(props) {
  return /* @__PURE__ */ import_react3.default.createElement("svg", { width: props.size, height: props.size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.6", "aria-hidden": "true" }, /* @__PURE__ */ import_react3.default.createElement("path", { d: "M3 7h7l2 2h9v11H3z" }), /* @__PURE__ */ import_react3.default.createElement("path", { d: "M3 7V4h7l2 3h7v2" }));
}
function Page(props) {
  return /* @__PURE__ */ import_react3.default.createElement(SpacePage, { ...props });
}
function apply(ctx) {
  ctx.effect(() => ctx.locale.register("dsh-space", "zh", zh));
  ctx.effect(() => ctx.locale.register("dsh-space", "en", en));
  ctx.effect(() => {
    const style = document.createElement("style");
    style.textContent = css + updateCss;
    document.head.append(style);
    return () => style.remove();
  });
  const library = new Library();
  ctx.effect(() => () => library.dispose());
  const current = () => Object.values(ctx.sessions.list.getSnapshot().byId).find((row) => (row.retainedBy.mainView ?? 0) > 0);
  const currentIn = (workspaceId) => {
    const row = current();
    const workspace = ctx.workspaces.list.getSnapshot().items.find((w) => w.workspaceId === workspaceId);
    return row && workspace?.sessionIds.includes(row.id) ? row.id : void 0;
  };
  const insert = (id, resource) => {
    const scope = ctx.sessions.scope(id);
    if (!scope) throw new Error("\u4F1A\u8BDD\u5C1A\u672A\u51C6\u5907\u597D\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002");
    const input = ctx.conversation.input.for(scope);
    const snapshot = input.state.getSnapshot();
    const text = `${snapshot.draft ? "\n" : ""}\u8BF7\u4F7F\u7528\u9879\u76EE\u8D44\u6E90 ${JSON.stringify(resource.name)}\uFF08\u8D44\u6E90 ID\uFF1A${resource.id}\uFF09\u3002\u901A\u8FC7 space_read_resource \u8BFB\u53D6\u8BE5\u8D44\u6E90\u3002`;
    if (snapshot.phase !== "plain") throw new Error("\u8F93\u5165\u6846\u6B63\u5728\u63D0\u4EA4\u6216\u6267\u884C\u547D\u4EE4\uFF0C\u8BF7\u7A0D\u540E\u518D\u5F15\u7528\u3002");
    if (snapshot.occurrences.length) throw new Error("\u8BF7\u5148\u53D1\u9001\u6216\u6E05\u7A7A\u8F93\u5165\u6846\u4E2D\u7684\u7ED3\u6784\u5316\u5F15\u7528\uFF0C\u518D\u6DFB\u52A0\u8D44\u6E90\u5F15\u7528\u3002");
    input.setDraft(snapshot.draft + text);
  };
  const face = {
    hooks: { library },
    sourceSession: () => currentIn(library.getSnapshot().workspaceId),
    load: (id) => library.load(id),
    register: (file, role, session) => library.register(file, role, session),
    upload: (file, role, session) => library.upload(file, role, session),
    remove: (resource) => library.remove(resource),
    reuse: async (resource) => {
      try {
        const workspace = library.getSnapshot().workspaces.find((w) => w.id === resource.workspaceId);
        if (!workspace) throw new Error("\u5DE5\u4F5C\u533A\u5DF2\u79FB\u9664\u3002");
        const id = currentIn(workspace.id);
        if (id) {
          insert(id, resource);
          ctx.layout.selectPanel(null);
          ctx.conversation.input.for(ctx.sessions.scope(id)).focus();
        } else await ctx.uiWorkspace.openWorkspace(resource.workspaceId, (id2) => insert(id2, resource));
      } catch (error) {
        library.error(error);
      }
    },
    openSource: (id) => {
      ctx.uiWorkspace.openSession(id);
    },
    back: () => ctx.layout.selectPanel(null)
  };
  ctx.slots.inject("main", () => ctx.slots.register({ name: "main", key: PANEL, locale: "dsh-space", inject: () => face }, Page));
  ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL, order: 35, label: () => ctx.locale.bind("dsh-space")("panel") }, SpaceIcon));
  const updater = createUpdater("0.3.3");
  connectPluginManager(ctx, updater);
  ctx.slots.inject("settings.section", () => ctx.slots.register({
    name: "settings.section",
    id: pluginId,
    order: 110,
    locale: "dsh-space",
    label: () => ctx.locale.bind("dsh-space")("panel"),
    inject: () => ({ updater })
  }, UpdatePanel));
  void library.load();
}

return module.exports;}});
