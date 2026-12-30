import { randomBytes } from "node:crypto";
import { mkdir, readdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, extname, join, resolve } from "node:path";

/**
 * dsh-theme-studio — Host 半端。
 *
 * 单一可信存储：
 * - 配置文件：`$DSH_HOME/theme-studio/config.json`（原子写入，不碰 `cordis.patch.yml`）
 * - 壁纸图片库：`$DSH_HOME/theme-studio/assets/<id>.<ext>`（独立二进制文件，不再塞 MB 级 base64）
 *
 * 通信仅使用官方稳定的 `connection.fetch.register()` HTTP 路由（`/api/theme-studio/*`），
 * 兼容官方 Windows 桌面端（DeepSeek Harness.exe）与浏览器版 `dsh web`。
 *
 * @module dsh-theme-studio
 */

const name = "theme-studio";

const BASE_PATH = "/api/theme-studio";
const ROUTE_CONFIG = `${BASE_PATH}/config`;
const ROUTE_ASSETS = `${BASE_PATH}/assets`;
const ROUTE_ASSET = `${BASE_PATH}/asset`;

const MAX_UPLOAD_BYTES = 12 * 1024 * 1024; // 12 MiB
const SAFE_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,120}$/;

const MIME_TO_EXT = {
	"image/png": ".png",
	"image/jpeg": ".jpg",
	"image/jpg": ".jpg",
	"image/webp": ".webp",
	"image/gif": ".gif",
	"image/avif": ".avif"
};

const EXT_TO_MIME = {
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".webp": "image/webp",
	".gif": "image/gif",
	".avif": "image/avif"
};

const ALLOWED_BG_MODES = new Set(["preset", "image", "gradient", "solid", "none"]);
const ALLOWED_COLOR_MODES = new Set(["auto", "light", "dark"]);
const ALLOWED_BG_FIT = new Set(["cover", "contain", "fill"]);
const ALLOWED_BORDER_STYLES = new Set(["subtle", "crisp", "glass"]);
const HEX_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

const DEFAULT_CONFIG = Object.freeze({
	version: 1,
	enabled: true,
	themeId: "aurora-dark",
	colorMode: "auto",
	accentColor: "",
	bgMode: "preset",
	imageUrl: "",
	assetId: "",
	bgFit: "cover",
	bgPosition: "center center",
	gradientFrom: "#1e3a8a",
	gradientTo: "#0f766e",
	gradientAngle: 135,
	solidColor: "#141824",
	wallpaperOpacity: 1,
	bgBlur: 0,
	bgDim: 0.18,
	surfaceOpacity: 0.72,
	sidebarOpacity: 0.66,
	borderStyle: "glass"
});

/** 解析数据根目录（优先 DSH_HOME，支持测试注入自定义目录）。 */
function resolveStorePaths(overrideDir) {
	const root = overrideDir
		? resolve(overrideDir)
		: resolve(process.env.DSH_HOME || join(homedir(), ".dsh"), "theme-studio");
	return {
		root,
		configFile: join(root, "config.json"),
		assetsDir: join(root, "assets"),
		metaFile: join(root, "assets.json")
	};
}

function clampNumber(value, min, max, fallback) {
	const n = Number(value);
	if (!Number.isFinite(n)) return fallback;
	return Math.max(min, Math.min(max, n));
}

function sanitizeImageUrl(value) {
	if (typeof value !== "string") return "";
	const trimmed = value.trim();
	if (trimmed === "") return "";
	if (/^https?:\/\//i.test(trimmed)) return trimmed.slice(0, 2048);
	if (/^\/api\/theme-studio\/asset\?/.test(trimmed)) return trimmed.slice(0, 512);
	return "";
}

function sanitizeColor(value, fallback) {
	if (typeof value !== "string") return fallback;
	const trimmed = value.trim();
	return HEX_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

function sanitizeAssetId(value) {
	if (typeof value !== "string") return "";
	const trimmed = value.trim();
	if (!SAFE_ID_RE.test(trimmed)) return "";
	if (basename(trimmed) !== trimmed) return "";
	const ext = extname(trimmed).toLowerCase();
	if (!Object.prototype.hasOwnProperty.call(EXT_TO_MIME, ext)) return "";
	return trimmed;
}

function sanitizeConfig(raw, base = DEFAULT_CONFIG) {
	const input = raw && typeof raw === "object" ? raw : {};
	const themeId = typeof input.themeId === "string" && /^[a-z0-9-]{1,48}$/.test(input.themeId)
		? input.themeId
		: base.themeId;
	const bgPosition = typeof input.bgPosition === "string" && /^[a-zA-Z0-9%\s.-]{1,40}$/.test(input.bgPosition.trim())
		? input.bgPosition.trim()
		: base.bgPosition;
	return {
		version: 1,
		enabled: typeof input.enabled === "boolean" ? input.enabled : base.enabled,
		themeId,
		colorMode: ALLOWED_COLOR_MODES.has(input.colorMode) ? input.colorMode : base.colorMode,
		accentColor: input.accentColor === "" ? "" : sanitizeColor(input.accentColor, base.accentColor),
		bgMode: ALLOWED_BG_MODES.has(input.bgMode) ? input.bgMode : base.bgMode,
		imageUrl: input.imageUrl === "" ? "" : sanitizeImageUrl(input.imageUrl),
		assetId: input.assetId === "" ? "" : sanitizeAssetId(input.assetId),
		bgFit: ALLOWED_BG_FIT.has(input.bgFit) ? input.bgFit : base.bgFit,
		bgPosition,
		gradientFrom: sanitizeColor(input.gradientFrom, base.gradientFrom),
		gradientTo: sanitizeColor(input.gradientTo, base.gradientTo),
		gradientAngle: Math.round(clampNumber(input.gradientAngle, 0, 360, base.gradientAngle)),
		solidColor: sanitizeColor(input.solidColor, base.solidColor),
		wallpaperOpacity: Number(clampNumber(input.wallpaperOpacity, 0, 1, base.wallpaperOpacity).toFixed(2)),
		bgBlur: Math.round(clampNumber(input.bgBlur, 0, 40, base.bgBlur)),
		bgDim: Number(clampNumber(input.bgDim, 0, 0.85, base.bgDim).toFixed(2)),
		surfaceOpacity: Number(clampNumber(input.surfaceOpacity, 0.25, 1, base.surfaceOpacity).toFixed(2)),
		sidebarOpacity: Number(clampNumber(input.sidebarOpacity, 0.25, 1, base.sidebarOpacity).toFixed(2)),
		borderStyle: ALLOWED_BORDER_STYLES.has(input.borderStyle) ? input.borderStyle : base.borderStyle
	};
}

/** 原子写入 JSON：先写同目录临时文件再 rename，避免断电或并发写坏配置。 */
async function writeJsonAtomic(filePath, data) {
	const dir = resolve(filePath, "..");
	await mkdir(dir, { recursive: true });
	const tmp = `${filePath}.${process.pid}.${randomBytes(4).toString("hex")}.tmp`;
	await writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`, "utf8");
	await rename(tmp, filePath);
}

async function readJsonSafe(filePath, fallback) {
	try {
		const raw = await readFile(filePath, "utf8");
		return JSON.parse(raw);
	} catch {
		return fallback;
	}
}

function jsonResponse(payload, status = 200) {
	return new Response(JSON.stringify(payload), {
		status,
		headers: {
			"content-type": "application/json; charset=utf-8",
			"cache-control": "no-store"
		}
	});
}

function parseUrl(request) {
	try {
		return new URL(request.url, "http://localhost");
	} catch {
		return new URL("http://localhost/");
	}
}

function assetUrlFor(id) {
	return `${ROUTE_ASSET}?id=${encodeURIComponent(id)}`;
}

/** 校验并创建独立的存储控制器（便于单测传入临时目录）。 */
function createStore(overrideDir) {
	const paths = resolveStorePaths(overrideDir);

	async function ensureDirs() {
		await mkdir(paths.assetsDir, { recursive: true });
	}

	async function loadConfig() {
		const raw = await readJsonSafe(paths.configFile, null);
		return sanitizeConfig(raw, DEFAULT_CONFIG);
	}

	async function saveConfig(patch, { replace = false } = {}) {
		const current = replace ? DEFAULT_CONFIG : await loadConfig();
		const next = sanitizeConfig({ ...current, ...(patch && typeof patch === "object" ? patch : {}) }, current);
		await writeJsonAtomic(paths.configFile, next);
		return next;
	}

	async function loadMeta() {
		const raw = await readJsonSafe(paths.metaFile, {});
		return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
	}

	async function listAssets() {
		await ensureDirs();
		const meta = await loadMeta();
		let entries;
		try {
			entries = await readdir(paths.assetsDir);
		} catch {
			return [];
		}
		const items = [];
		for (const file of entries) {
			const id = sanitizeAssetId(file);
			if (!id) continue;
			try {
				const st = await stat(join(paths.assetsDir, id));
				if (!st.isFile()) continue;
				const ext = extname(id).toLowerCase();
				const info = meta[id] && typeof meta[id] === "object" ? meta[id] : {};
				items.push({
					id,
					name: typeof info.name === "string" && info.name.trim() ? info.name.trim() : id,
					mime: EXT_TO_MIME[ext] || "application/octet-stream",
					size: st.size,
					createdAt: typeof info.createdAt === "string" ? info.createdAt : st.mtime.toISOString(),
					url: assetUrlFor(id)
				});
			} catch { /* ignore disappearing file */ }
		}
		items.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
		return items;
	}

	async function saveAsset({ name: originalName, mime, dataBase64 }) {
		await ensureDirs();
		const normalizedMime = String(mime || "").toLowerCase().split(";")[0].trim();
		const ext = MIME_TO_EXT[normalizedMime];
		if (!ext) {
			throw new Error(`不支持的图片格式：${normalizedMime || "unknown"}（支持 PNG / JPG / WebP / GIF / AVIF）`);
		}
		if (typeof dataBase64 !== "string" || dataBase64.length === 0) {
			throw new Error("图片数据为空");
		}
		const cleaned = dataBase64.replace(/^data:[^;]+;base64,/, "").replace(/\s+/g, "");
		const buffer = Buffer.from(cleaned, "base64");
		if (buffer.length === 0) throw new Error("图片解码失败");
		if (buffer.length > MAX_UPLOAD_BYTES) {
			throw new Error(`图片超过大小限制（最大 ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB）`);
		}
		const id = `wp-${Date.now().toString(36)}-${randomBytes(4).toString("hex")}${ext}`;
		const filePath = join(paths.assetsDir, id);
		const tmp = `${filePath}.${process.pid}.tmp`;
		await writeFile(tmp, buffer);
		await rename(tmp, filePath);

		const displayName = typeof originalName === "string" && originalName.trim()
			? originalName.trim().slice(0, 120)
			: id;
		const createdAt = new Date().toISOString();
		const meta = await loadMeta();
		meta[id] = { name: displayName, createdAt };
		await writeJsonAtomic(paths.metaFile, meta);

		return {
			id,
			name: displayName,
			mime: normalizedMime,
			size: buffer.length,
			createdAt,
			url: assetUrlFor(id)
		};
	}

	async function readAsset(rawId) {
		const id = sanitizeAssetId(rawId);
		if (!id) return null;
		const target = resolve(paths.assetsDir, id);
		if (!target.startsWith(`${paths.assetsDir}`)) return null;
		try {
			const data = await readFile(target);
			const ext = extname(id).toLowerCase();
			return { id, data, mime: EXT_TO_MIME[ext] || "application/octet-stream" };
		} catch {
			return null;
		}
	}

	async function deleteAsset(rawId) {
		const id = sanitizeAssetId(rawId);
		if (!id) return false;
		const target = resolve(paths.assetsDir, id);
		if (!target.startsWith(`${paths.assetsDir}`)) return false;
		let removed = false;
		try {
			await unlink(target);
			removed = true;
		} catch {
			removed = false;
		}
		const meta = await loadMeta();
		if (Object.prototype.hasOwnProperty.call(meta, id)) {
			delete meta[id];
			await writeJsonAtomic(paths.metaFile, meta);
		}
		const cfg = await loadConfig();
		if (cfg.assetId === id) {
			await saveConfig({ assetId: "", bgMode: cfg.imageUrl ? "image" : "preset" });
		}
		return removed;
	}

	return { paths, loadConfig, saveConfig, listAssets, saveAsset, readAsset, deleteAsset };
}

/** 创建所有 HTTP 路由定义（便于 Host 与单测共用同一套逻辑）。 */
function createRoutes(store) {
	return [
		{
			path: ROUTE_CONFIG,
			methods: ["GET", "POST"],
			requestBody: "buffered",
			fetch: async (request) => {
				try {
					if (request.method === "GET") {
						const [config, assets] = await Promise.all([store.loadConfig(), store.listAssets()]);
						return jsonResponse({ ok: true, value: { config, assets } });
					}
					const body = await request.json().catch(() => null);
					if (!body || typeof body !== "object") {
						return jsonResponse({ ok: false, error: "请求体必须是 JSON 对象" }, 400);
					}
					const patch = body.config && typeof body.config === "object" ? body.config : body;
					const replace = body.replace === true;
					const config = await store.saveConfig(patch, { replace });
					return jsonResponse({ ok: true, value: { config } });
				} catch (err) {
					return jsonResponse({ ok: false, error: String(err?.message ?? err) }, 500);
				}
			}
		},
		{
			path: ROUTE_ASSETS,
			methods: ["GET", "POST"],
			requestBody: "buffered",
			fetch: async (request) => {
				try {
					if (request.method === "GET") {
						const assets = await store.listAssets();
						return jsonResponse({ ok: true, value: { assets } });
					}
					const body = await request.json().catch(() => null);
					if (!body || typeof body !== "object") {
						return jsonResponse({ ok: false, error: "请求体必须是 JSON 对象" }, 400);
					}
					const asset = await store.saveAsset(body);
					return jsonResponse({ ok: true, value: { asset } }, 201);
				} catch (err) {
					return jsonResponse({ ok: false, error: String(err?.message ?? err) }, 400);
				}
			}
		},
		{
			path: ROUTE_ASSET,
			methods: ["GET", "DELETE"],
			requestBody: "buffered",
			fetch: async (request) => {
				const url = parseUrl(request);
				const id = url.searchParams.get("id") ?? "";
				if (request.method === "DELETE") {
					const removed = await store.deleteAsset(id);
					if (!removed) return jsonResponse({ ok: false, error: "文件不存在或 ID 无效" }, 404);
					return jsonResponse({ ok: true, value: { deleted: id } });
				}
				const asset = await store.readAsset(id);
				if (!asset) return jsonResponse({ ok: false, error: "图片不存在" }, 404);
				return new Response(asset.data, {
					status: 200,
					headers: {
						"content-type": asset.mime,
						"cache-control": "public, max-age=31536000, immutable",
						"x-content-type-options": "nosniff"
					}
				});
			}
		}
	];
}

/**
 * Host 插件入口：仅注入 `connection`，注册独立的 HTTP 路由。
 * @param ctx - Host 插件上下文。
 */
function apply(ctx) {
	const store = createStore();
	ctx.inject(["connection"], (scope) => {
		for (const route of createRoutes(store)) {
			scope.effect(() => scope.connection.fetch.register(route), `dsh-theme-studio: ${route.path}`);
		}
	});
}

export {
	DEFAULT_CONFIG,
	MAX_UPLOAD_BYTES,
	ROUTE_ASSET,
	ROUTE_ASSETS,
	ROUTE_CONFIG,
	apply,
	createRoutes,
	createStore,
	name,
	sanitizeAssetId,
	sanitizeConfig,
	sanitizeImageUrl
};
