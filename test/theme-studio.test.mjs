import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import vm from "node:vm";

import {
	DEFAULT_CONFIG,
	ROUTE_ASSET,
	ROUTE_ASSETS,
	ROUTE_CONFIG,
	apply as hostApply,
	createRoutes,
	createStore,
	sanitizeAssetId,
	sanitizeConfig,
	sanitizeImageUrl
} from "../lib/index.js";

import { appendInsertEntry, hasInsertEntry, removeInsertEntry } from "../install.mjs";

const CLIENT_FILE = resolve(import.meta.dirname, "../lib/client.js");
const INSTALL_FILE = resolve(import.meta.dirname, "../install.mjs");

/** 创建轻量 DOM mock，避免强依赖 jsdom。 */
function createDomMock() {
	const attrs = new Map();
	const childrenByParent = new WeakMap();
	const createEl = (tag) => {
		const el = {
			tagName: tag.toUpperCase(),
			id: "",
			className: "",
			textContent: "",
			dataset: {},
			style: {},
			attributes: new Map(),
			children: [],
			parentNode: null,
			setAttribute(k, v) {
				this.attributes.set(k, String(v));
				if (k === "id") this.id = String(v);
			},
			getAttribute(k) {
				return this.attributes.has(k) ? this.attributes.get(k) : null;
			},
			removeAttribute(k) {
				this.attributes.delete(k);
			},
			hasAttribute(k) {
				return this.attributes.has(k);
			},
			appendChild(child) {
				child.parentNode = this;
				this.children.push(child);
				return child;
			},
			insertBefore(child, ref) {
				child.parentNode = this;
				const idx = ref ? this.children.indexOf(ref) : -1;
				if (idx >= 0) this.children.splice(idx, 0, child);
				else this.children.push(child);
				return child;
			},
			remove() {
				if (!this.parentNode) return;
				const idx = this.parentNode.children.indexOf(this);
				if (idx >= 0) this.parentNode.children.splice(idx, 1);
				this.parentNode = null;
			},
			querySelector(sel) {
				if (sel.startsWith(".")) {
					const cls = sel.slice(1);
					return this.children.find((c) => c.className === cls) || null;
				}
				return null;
			}
		};
		childrenByParent.set(el, el.children);
		return el;
	};

	const head = createEl("head");
	const body = createEl("body");
	const documentElement = createEl("html");

	const document = {
		head,
		body,
		documentElement,
		createElement: createEl,
		getElementById(id) {
			for (const c of body.children) if (c.id === id) return c;
			return null;
		},
		querySelector(sel) {
			const m = /^style\[data-plugin-css="([^"]+)"\]$/.exec(sel);
			if (m) {
				return head.children.find((c) => c.tagName === "STYLE" && c.dataset.pluginCss === m[1]) || null;
			}
			return null;
		}
	};

	return { document, head, body, documentElement };
}

/** 创建极简 React stub（足够执行 SettingsPanel 并检查生成的虚拟节点树）。 */
function createReactStub() {
	const Fragment = Symbol("Fragment");
	return {
		Fragment,
		createElement(type, props, ...children) {
			return { type, props: props || {}, children: children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false) };
		},
		useState(init) {
			const val = typeof init === "function" ? init() : init;
			return [val, () => {}];
		},
		useEffect() {},
		useRef(init) {
			return { current: init };
		},
		useCallback(fn) {
			return fn;
		},
		useMemo(fn) {
			return fn();
		}
	};
}

/** 在隔离 VM 中加载 client.js。 */
function loadClientBundle({ withDom = false, fetchImpl } = {}) {
	let loaded = null;
	const dom = withDom ? createDomMock() : null;
	const reactStub = createReactStub();
	const storage = new Map();
	const sandbox = {
		window: {
			__ModuleLoader__: {
				load(def) {
					loaded = def;
				}
			}
		},
		document: dom?.document,
		navigator: { language: "zh-CN" },
		localStorage: {
			getItem: (k) => (storage.has(k) ? storage.get(k) : null),
			setItem: (k, v) => storage.set(k, String(v))
		},
		fetch: fetchImpl,
		matchMedia: () => ({ matches: true }),
		setTimeout,
		clearTimeout,
		console,
		URL,
		encodeURIComponent,
		decodeURIComponent,
		Number,
		Math,
		Object,
		Array,
		Map,
		Set,
		JSON,
		Promise,
		String,
		RegExp,
		Error
	};
	sandbox.globalThis = sandbox;
	const code = readFileSync(CLIENT_FILE, "utf8");
	vm.runInNewContext(code, sandbox, { filename: CLIENT_FILE });
	assert.ok(loaded, "client.js must call __ModuleLoader__.load");
	assert.equal(loaded.id, "dsh-theme-studio");
	const exports = loaded.factory((spec) => {
		if (spec === "react") return reactStub;
		throw new Error(`Unexpected require: ${spec}`);
	});
	return { exports, dom, storage };
}

test("Host sanitize helpers reject unsafe values", () => {
	assert.equal(sanitizeAssetId("../secret.png"), "");
	assert.equal(sanitizeAssetId("..\\config.json"), "");
	assert.equal(sanitizeAssetId("sub/wall.png"), "");
	assert.equal(sanitizeAssetId("evil.svg"), "");
	assert.equal(sanitizeAssetId("wp-123-abcd.png"), "wp-123-abcd.png");
	assert.equal(sanitizeAssetId("wp-123-abcd.webp"), "wp-123-abcd.webp");

	assert.equal(sanitizeImageUrl("javascript:alert(1)"), "");
	assert.equal(sanitizeImageUrl("data:image/png;base64,AAA"), "");
	assert.equal(sanitizeImageUrl("https://example.com/a.jpg"), "https://example.com/a.jpg");
	assert.equal(sanitizeImageUrl("/api/theme-studio/asset?id=wp-1.png"), "/api/theme-studio/asset?id=wp-1.png");

	const cfg = sanitizeConfig({
		themeId: "BAD THEME!!",
		bgMode: "hack",
		surfaceOpacity: 99,
		sidebarOpacity: -5,
		bgBlur: 500,
		bgDim: 2,
		gradientAngle: 999,
		gradientFrom: "red;position:fixed",
		enabled: false
	});
	assert.equal(cfg.themeId, DEFAULT_CONFIG.themeId);
	assert.equal(cfg.bgMode, DEFAULT_CONFIG.bgMode);
	assert.equal(cfg.surfaceOpacity, 1);
	assert.equal(cfg.sidebarOpacity, 0.25);
	assert.equal(cfg.bgBlur, 40);
	assert.equal(cfg.bgDim, 0.85);
	assert.equal(cfg.gradientAngle, 360);
	assert.equal(cfg.gradientFrom, DEFAULT_CONFIG.gradientFrom);
	assert.equal(cfg.enabled, false);
});

test("Host routes persist config and manage standalone wallpaper assets", async () => {
	const dir = mkdtempSync(join(tmpdir(), "dts-host-test-"));
	try {
		const store = createStore(dir);
		const routes = new Map(createRoutes(store).map((r) => [r.path, r]));

		// 1. 初始读取返回默认配置和空图库
		const initRes = await routes.get(ROUTE_CONFIG).fetch(new Request(`http://localhost${ROUTE_CONFIG}`, { method: "GET" }));
		assert.equal(initRes.status, 200);
		const initJson = await initRes.json();
		assert.equal(initJson.ok, true);
		assert.equal(initJson.value.config.themeId, DEFAULT_CONFIG.themeId);
		assert.deepEqual(initJson.value.assets, []);

		// 2. 更新配置并校验磁盘文件持久化
		const saveRes = await routes.get(ROUTE_CONFIG).fetch(new Request(`http://localhost${ROUTE_CONFIG}`, {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ config: { themeId: "warm-paper", bgBlur: 12, surfaceOpacity: 0.68 } })
		}));
		assert.equal(saveRes.status, 200);
		const saveJson = await saveRes.json();
		assert.equal(saveJson.value.config.themeId, "warm-paper");
		assert.equal(saveJson.value.config.bgBlur, 12);
		assert.equal(saveJson.value.config.surfaceOpacity, 0.68);
		assert.equal(existsSync(store.paths.configFile), true);

		// 3. 拒绝非法格式上传
		const badUpload = await routes.get(ROUTE_ASSETS).fetch(new Request(`http://localhost${ROUTE_ASSETS}`, {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ name: "x.svg", mime: "image/svg+xml", dataBase64: "PHN2Zz48L3N2Zz4=" })
		}));
		assert.equal(badUpload.status, 400);

		// 4. 正常上传 PNG 壁纸并读取二进制
		const pngBytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13]);
		const upRes = await routes.get(ROUTE_ASSETS).fetch(new Request(`http://localhost${ROUTE_ASSETS}`, {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({
				name: "forest.png",
				mime: "image/png",
				dataBase64: `data:image/png;base64,${pngBytes.toString("base64")}`
			})
		}));
		assert.equal(upRes.status, 201);
		const upJson = await upRes.json();
		assert.equal(upJson.ok, true);
		const asset = upJson.value.asset;
		assert.equal(asset.name, "forest.png");
		assert.equal(asset.mime, "image/png");
		assert.equal(asset.size, pngBytes.length);

		// 5. 绑定该壁纸后，读取 asset 接口返回原始字节
		await store.saveConfig({ bgMode: "image", assetId: asset.id });
		const getAssetRes = await routes.get(ROUTE_ASSET).fetch(new Request(`http://localhost${asset.url}`, { method: "GET" }));
		assert.equal(getAssetRes.status, 200);
		assert.equal(getAssetRes.headers.get("content-type"), "image/png");
		assert.equal(getAssetRes.headers.get("x-content-type-options"), "nosniff");
		assert.deepEqual(Buffer.from(await getAssetRes.arrayBuffer()), pngBytes);

		// 6. 路径穿越拦截
		const traversalRes = await routes.get(ROUTE_ASSET).fetch(
			new Request(`http://localhost${ROUTE_ASSET}?id=..%2Fconfig.json`, { method: "GET" })
		);
		assert.equal(traversalRes.status, 404);

		// 7. 删除壁纸后，自动清理正在引用的 assetId 并回退 preset
		const delRes = await routes.get(ROUTE_ASSET).fetch(new Request(`http://localhost${asset.url}`, { method: "DELETE" }));
		assert.equal(delRes.status, 200);
		const afterCfg = await store.loadConfig();
		assert.equal(afterCfg.assetId, "");
		assert.equal(afterCfg.bgMode, "preset");
		const listAfter = await store.listAssets();
		assert.deepEqual(listAfter, []);

		// 8. Host apply() 通过 connection.fetch.register 注册 3 条路由并支持释放
		const registered = [];
		const cleanups = [];
		hostApply({
			inject(deps, fn) {
				assert.deepEqual(deps, ["connection"]);
				fn({
					connection: {
						fetch: {
							register(route) {
								registered.push(route.path);
								return () => {};
							}
						}
					},
					effect(cb) {
						cleanups.push(cb());
					}
				});
			}
		});
		assert.deepEqual(registered.sort(), [ROUTE_ASSET, ROUTE_ASSETS, ROUTE_CONFIG].sort());
		assert.equal(cleanups.length, 3);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("Client presets, CSS rules, and containing-block safety", () => {
	const { exports } = loadClientBundle();
	const { THEME_PRESETS, DEFAULT_CONFIG: C_DEFAULT, computeBackgroundCss, buildThemeTokens, buildDynamicCss, normalizeConfig } = exports.__internals;

	assert.equal(THEME_PRESETS.length, 9);
	assert.equal(C_DEFAULT.themeId, "aurora-dark");
	for (const p of THEME_PRESETS) {
		assert.ok(p.id && p.nameZh && p.nameEn && p.accent && p.wallpaper);
		assert.ok(["dark", "light", "auto"].includes(p.mode));
	}

	// 图像模式：有 assetId 时优先走独立文件接口
	const preset = THEME_PRESETS[0];
	const imgBg = computeBackgroundCss(normalizeConfig({ bgMode: "image", assetId: "wp-1.png", imageUrl: "https://x/y.png" }), preset);
	assert.equal(imgBg.active, true);
	assert.match(imgBg.backgroundImage, /\/api\/theme-studio\/asset\?id=wp-1\.png/);

	// 图像模式无图时回退到主题自带壁纸
	const fallbackBg = computeBackgroundCss(normalizeConfig({ bgMode: "image", assetId: "", imageUrl: "" }), preset);
	assert.equal(fallbackBg.active, true);
	assert.equal(fallbackBg.backgroundImage, preset.wallpaper);

	// 禁用或 none 模式
	assert.equal(computeBackgroundCss(normalizeConfig({ enabled: false }), preset).active, false);
	assert.equal(computeBackgroundCss(normalizeConfig({ bgMode: "none" }), preset).active, false);

	// 验证单层透明 CSS 不在布局容器上施加 filter / backdrop-filter（防止破坏 position: fixed）
	const cfg = normalizeConfig({ themeId: "aurora-dark", bgMode: "preset", bgBlur: 10, accentColor: "#10b981" });
	const tokens = buildThemeTokens(cfg, preset, "dark");
	assert.equal(tokens["--dsw-alias-state-business-primary"], "#10b981");
	assert.ok(tokens["--dsw-alias-button-elevated-fill"], "New Session button token must be themed");
	assert.ok(tokens["--dsw-alias-card-fill"], "Code Review notice card token must be themed");
	assert.ok(tokens["--dsw-alias-button-floating-hover"], "Floating button hover token must be themed");
	const css = buildDynamicCss(cfg, preset, "dark", tokens, computeBackgroundCss(cfg, preset));
	assert.match(css, /--dts-bg-bleed:18px/);
	assert.match(css, /\[class\*="_sidebarCol"\]\{background:var\(--dts-sidebar-surface\)!important/);
	assert.match(css, /\[class\*="_centerCol"\]\{background:var\(--dts-main-surface\)!important/);
	assert.match(css, /\[class\*="_composerSeat"\]\{background:transparent!important/);
	assert.match(css, /\[class\*="_pageBarWorkspace"\]/);
	assert.match(css, /olCj9W_page/);
	assert.match(css, /t-XoWW_page/);
	assert.match(css, /body > span\[style\*="--dsw-specific-sidebar-fill"\]\{background-color:rgba\(0,0,0,0\)!important\}/);
	assert.doesNotMatch(css, /_sidebarCol"\]\{[^}]*(backdrop-filter|filter:|transform:)/);
	assert.doesNotMatch(css, /_centerCol"\]\{[^}]*(backdrop-filter|filter:|transform:)/);
	assert.doesNotMatch(css, /_frame"\]\{[^}]*(backdrop-filter|filter:|transform:)/);
});

test("Client apply() avoids theme/change recursion, syncs mode, renders UI, and cleans up cleanly", () => {
	const { exports, dom } = loadClientBundle({ withDom: true });
	const themeListeners = new Set();
	const overrideCalls = [];
	const setThemeCalls = [];
	let activeScheme = "dark";
	let overrideDisposed = 0;
	let registeredSection = null;
	const cleanups = [];

	const themeSvc = {
		getTheme: () => ({ active: { colorScheme: activeScheme } }),
		setTheme(mode) {
			setThemeCalls.push(mode);
			activeScheme = mode;
			for (const fn of themeListeners) fn();
		},
		overrideTokens(source, tokens) {
			overrideCalls.push({ source, tokens });
			// 模拟真实 ThemeRuntime：每次 overrideTokens 都会触发 theme/change
			for (const fn of themeListeners) fn();
			return () => { overrideDisposed += 1; };
		}
	};

	const ctx = {
		theme: themeSvc,
		get: (key) => (key === "theme" ? themeSvc : undefined),
		on(event, fn) {
			if (event === "theme/change") themeListeners.add(fn);
			return () => themeListeners.delete(fn);
		},
		effect(fn) {
			const dispose = fn();
			if (typeof dispose === "function") cleanups.push(dispose);
		},
		slots: {
			inject(_name, fn) {
				return fn();
			},
			register(opts, comp) {
				registeredSection = { opts, comp };
				return () => { registeredSection = null; };
			}
		}
	};

	exports.apply(ctx);

	// 初始渲染：无递归，仅调用 1 次 overrideTokens
	assert.equal(overrideCalls.length, 1);
	assert.equal(dom.documentElement.getAttribute("data-dts-active"), "on");
	assert.equal(dom.documentElement.getAttribute("data-dts-bg"), "on");
	assert.ok(dom.document.getElementById("dsh-theme-studio-bg"));
	assert.ok(registeredSection && registeredSection.opts.name === "settings.section");
	assert.equal(registeredSection.opts.id, "theme-studio");

	// 设置面板组件能正常执行并渲染 9 张主题卡片
	const tree = registeredSection.comp();
	assert.ok(tree && tree.props.className === "dts-panel");
	const countByClass = (node, cls) => {
		if (!node || typeof node !== "object") return 0;
		let total = node.props?.className === cls ? 1 : 0;
		for (const c of node.children || []) total += countByClass(c, cls);
		return total;
	};
	assert.equal(countByClass(tree, "dts-theme-card"), 9);

	// 卸载清理完整
	for (const fn of cleanups.reverse()) fn();
	assert.equal(dom.documentElement.hasAttribute("data-dts-active"), false);
	assert.equal(dom.documentElement.hasAttribute("data-dts-bg"), false);
	assert.equal(dom.document.getElementById("dsh-theme-studio-bg"), null);
	assert.equal(dom.head.children.length, 0);
	assert.ok(overrideDisposed >= 1);
	assert.equal(registeredSection, null);
});

test("Client controller syncs host theme mode and skips redundant overrideTokens on blur change", () => {
	const { exports, dom } = loadClientBundle({ withDom: true });
	const overrideCalls = [];
	const setThemeCalls = [];
	let activeScheme = "dark";
	const themeSvc = {
		getTheme: () => ({ active: { colorScheme: activeScheme } }),
		setTheme(mode) { setThemeCalls.push(mode); activeScheme = mode; },
		overrideTokens(source, tokens) {
			overrideCalls.push({ source, tokens });
			return () => {};
		}
	};
	const ctrl = exports.__internals.createController({ theme: themeSvc, get: (k) => (k === "theme" ? themeSvc : undefined) });
	ctrl.applyToDom();
	assert.equal(overrideCalls.length, 1);

	// 仅改背景模糊度，不应重复调用 overrideTokens
	ctrl.update({ bgBlur: 18 });
	assert.equal(overrideCalls.length, 1);
	const media = dom.document.getElementById("dsh-theme-studio-bg").querySelector(".dts-bg-media");
	assert.equal(media.style.filter, "blur(18px)");

	// 切换到浅色主题，应同步调用 themeSvc.setTheme("light") 并更新 tokens
	ctrl.selectTheme("warm-paper");
	assert.deepEqual(setThemeCalls, ["light"]);
	assert.equal(dom.documentElement.getAttribute("data-dts-mode"), "light");
	assert.equal(overrideCalls.length, 2);

	ctrl.dispose();
});

test("install.mjs helpers and CLI are idempotent and preserve existing config", () => {
	const initial = "- insert:\n    - id: other-plugin\n      name: other-plugin\n";
	assert.equal(hasInsertEntry(initial), false);
	const added = appendInsertEntry(initial);
	assert.equal(hasInsertEntry(added), true);
	const removed = removeInsertEntry(added);
	assert.equal(hasInsertEntry(removed), false);
	assert.match(removed, /other-plugin/);

	const tempHome = mkdtempSync(join(tmpdir(), "dts-install-test-"));
	try {
		const run = (...args) => execFileSync(process.execPath, [INSTALL_FILE, "--dsh-home", tempHome, "--profile", "web", ...args], { encoding: "utf8" });
		run();
		run(); // 第二次执行必须幂等，不能重复追加
		const patchPath = join(tempHome, "profiles", "web", "cordis.patch.yml");
		const patch = readFileSync(patchPath, "utf8");
		assert.equal((patch.match(/id: theme-studio/g) || []).length, 1);
		assert.equal(existsSync(join(tempHome, "profiles", "node_modules", "dsh-theme-studio", "lib", "client.js")), true);

		run("--uninstall");
		const afterPatch = readFileSync(patchPath, "utf8");
		assert.equal(hasInsertEntry(afterPatch), false);
		assert.equal(existsSync(join(tempHome, "profiles", "node_modules", "dsh-theme-studio")), false);
	} finally {
		rmSync(tempHome, { recursive: true, force: true });
	}
});
