window.__ModuleLoader__.load({
	id: "dsh-theme-studio",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

		const React = require("react");
		const h = React.createElement;
		const { useState, useEffect, useRef, useCallback, useMemo } = React;

		const PLUGIN_ID = "dsh-theme-studio";
		const STORAGE_KEY = "dsh-theme-studio:config:v1";
		const BG_LAYER_ID = "dsh-theme-studio-bg";
		const UI_STYLE_ID = "dsh-theme-studio/ui";
		const THEME_STYLE_ID = "dsh-theme-studio/theme";
		const API_CONFIG = "/api/theme-studio/config";
		const API_ASSETS = "/api/theme-studio/assets";
		const API_ASSET = "/api/theme-studio/asset";
		const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;

		/** 双语文案辅助函数。 */
		function pick(zh, en) {
			return typeof navigator !== "undefined" &&
				typeof navigator.language === "string" &&
				navigator.language.toLowerCase().startsWith("en")
				? en
				: zh;
		}

		/** 默认配置（与 Host 端 DEFAULT_CONFIG 保持一致）。 */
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

		/**
		 * 精选主题预设库（4 深 + 4 浅 + 1 官方默认）。
		 * 每套预设自带和谐的配色体系与专属多层渐变壁纸，零网络依赖、任意分辨率清晰锐利。
		 */
		const THEME_PRESETS = Object.freeze([
			{
				id: "aurora-dark",
				mode: "dark",
				nameZh: "深邃极光",
				nameEn: "Aurora Dark",
				descZh: "午夜靛蓝与极光青绿",
				descEn: "Midnight indigo with aurora teal",
				accent: "#60a5fa",
				baseBg: "#0d1320",
				sidebarBg: "#0a0f1a",
				layer1: "#141d30",
				layer2: "#18233a",
				layer3: "#202e4b",
				inputBg: "rgba(18, 27, 45, 0.88)",
				bubbleBg: "rgba(37, 99, 235, 0.24)",
				bubbleHighlight: "rgba(59, 130, 246, 0.34)",
				codeBg: "rgba(10, 15, 26, 0.82)",
				codeBanner: "rgba(22, 33, 54, 0.90)",
				textPrimary: "#eef4ff",
				textSecondary: "#b8c7e0",
				textTertiary: "#7f94b8",
				borderRgb: "148, 184, 255",
				veilRgb: "6, 10, 20",
				wallpaper:
					"radial-gradient(ellipse 80% 60% at 18% 12%, rgba(56, 189, 248, 0.42), transparent 62%)," +
					"radial-gradient(ellipse 70% 58% at 86% 18%, rgba(99, 102, 241, 0.46), transparent 60%)," +
					"radial-gradient(ellipse 75% 65% at 62% 88%, rgba(16, 185, 129, 0.34), transparent 62%)," +
					"linear-gradient(135deg, #070b14 0%, #0d1629 48%, #071923 100%)"
			},
			{
				id: "midnight-nebula",
				mode: "dark",
				nameZh: "星夜紫雾",
				nameEn: "Midnight Nebula",
				descZh: "深梅紫与暮蓝星云光晕",
				descEn: "Plum violet and twilight nebula",
				accent: "#a78bfa",
				baseBg: "#130f20",
				sidebarBg: "#0f0b1a",
				layer1: "#1c1630",
				layer2: "#221b3a",
				layer3: "#2c244a",
				inputBg: "rgba(26, 20, 44, 0.88)",
				bubbleBg: "rgba(139, 92, 246, 0.25)",
				bubbleHighlight: "rgba(167, 139, 250, 0.35)",
				codeBg: "rgba(14, 10, 24, 0.84)",
				codeBanner: "rgba(30, 23, 50, 0.90)",
				textPrimary: "#f4efff",
				textSecondary: "#c8bce2",
				textTertiary: "#9382b8",
				borderRgb: "196, 168, 255",
				veilRgb: "10, 7, 19",
				wallpaper:
					"radial-gradient(ellipse 76% 58% at 15% 20%, rgba(168, 85, 247, 0.46), transparent 60%)," +
					"radial-gradient(ellipse 68% 55% at 84% 16%, rgba(236, 72, 153, 0.34), transparent 58%)," +
					"radial-gradient(ellipse 78% 60% at 52% 92%, rgba(59, 130, 246, 0.36), transparent 62%)," +
					"linear-gradient(145deg, #090612 0%, #160f2b 52%, #0e1328 100%)"
			},
			{
				id: "forest-obsidian",
				mode: "dark",
				nameZh: "松烟竹影",
				nameEn: "Forest Obsidian",
				descZh: "苍翠墨绿与微光苔影",
				descEn: "Deep pine slate and jade mist",
				accent: "#34d399",
				baseBg: "#0d1614",
				sidebarBg: "#09110f",
				layer1: "#13211d",
				layer2: "#182924",
				layer3: "#203630",
				inputBg: "rgba(18, 32, 28, 0.88)",
				bubbleBg: "rgba(16, 185, 129, 0.22)",
				bubbleHighlight: "rgba(52, 211, 153, 0.30)",
				codeBg: "rgba(9, 17, 14, 0.84)",
				codeBanner: "rgba(21, 36, 31, 0.90)",
				textPrimary: "#ecfdf5",
				textSecondary: "#b0d1c5",
				textTertiary: "#769c8e",
				borderRgb: "110, 231, 183",
				veilRgb: "6, 14, 11",
				wallpaper:
					"radial-gradient(ellipse 75% 60% at 22% 18%, rgba(16, 185, 129, 0.38), transparent 60%)," +
					"radial-gradient(ellipse 64% 58% at 88% 26%, rgba(20, 184, 166, 0.34), transparent 58%)," +
					"radial-gradient(ellipse 68% 54% at 48% 92%, rgba(234, 179, 8, 0.16), transparent 62%)," +
					"linear-gradient(140deg, #060d0b 0%, #0d1d18 52%, #081519 100%)"
			},
			{
				id: "espresso-amber",
				mode: "dark",
				nameZh: "炭黑琥珀",
				nameEn: "Espresso Amber",
				descZh: "暖炭焙棕与柔和流金",
				descEn: "Warm charcoal and golden amber",
				accent: "#f59e0b",
				baseBg: "#171311",
				sidebarBg: "#120e0c",
				layer1: "#211b17",
				layer2: "#28201b",
				layer3: "#352a23",
				inputBg: "rgba(33, 26, 22, 0.88)",
				bubbleBg: "rgba(245, 158, 11, 0.22)",
				bubbleHighlight: "rgba(251, 191, 36, 0.30)",
				codeBg: "rgba(18, 14, 12, 0.84)",
				codeBanner: "rgba(38, 30, 25, 0.90)",
				textPrimary: "#fdf6ec",
				textSecondary: "#d6c3af",
				textTertiary: "#9f8a75",
				borderRgb: "251, 191, 140",
				veilRgb: "14, 10, 8",
				wallpaper:
					"radial-gradient(ellipse 72% 58% at 80% 14%, rgba(245, 158, 11, 0.36), transparent 58%)," +
					"radial-gradient(ellipse 66% 56% at 16% 80%, rgba(234, 88, 12, 0.28), transparent 60%)," +
					"radial-gradient(ellipse 74% 52% at 45% 24%, rgba(168, 85, 42, 0.24), transparent 62%)," +
					"linear-gradient(150deg, #0e0a08 0%, #1c1511 55%, #160f0b 100%)"
			},
			{
				id: "cloudy-sky",
				mode: "light",
				nameZh: "晴空晨雾",
				nameEn: "Cloudy Sky",
				descZh: "通透天青与柔白云光",
				descEn: "Airy cerulean and soft pearl light",
				accent: "#2563eb",
				baseBg: "#f4f8fc",
				sidebarBg: "#eaf1f9",
				layer1: "#ffffff",
				layer2: "#f8fbff",
				layer3: "#eef4fb",
				inputBg: "rgba(255, 255, 255, 0.88)",
				bubbleBg: "rgba(37, 99, 235, 0.12)",
				bubbleHighlight: "rgba(37, 99, 235, 0.18)",
				codeBg: "rgba(235, 242, 250, 0.88)",
				codeBanner: "rgba(225, 235, 247, 0.92)",
				textPrimary: "#0f172a",
				textSecondary: "#3b4b64",
				textTertiary: "#64748b",
				borderRgb: "30, 64, 120",
				veilRgb: "248, 251, 255",
				wallpaper:
					"radial-gradient(ellipse 80% 60% at 14% 12%, rgba(96, 165, 250, 0.42), transparent 62%)," +
					"radial-gradient(ellipse 72% 58% at 88% 18%, rgba(165, 180, 252, 0.40), transparent 60%)," +
					"radial-gradient(ellipse 74% 62% at 62% 92%, rgba(125, 211, 252, 0.38), transparent 62%)," +
					"linear-gradient(135deg, #f7fbff 0%, #e6f0fb 50%, #edf4ff 100%)"
			},
			{
				id: "warm-paper",
				mode: "light",
				nameZh: "暖纸书卷",
				nameEn: "Warm Paper",
				descZh: "护眼米宣纸与温润琥珀",
				descEn: "Soft parchment and warm sepia",
				accent: "#b45309",
				baseBg: "#f8f3ea",
				sidebarBg: "#efe7d8",
				layer1: "#fffdf8",
				layer2: "#fbf7ef",
				layer3: "#f2eadb",
				inputBg: "rgba(255, 252, 245, 0.88)",
				bubbleBg: "rgba(180, 83, 9, 0.11)",
				bubbleHighlight: "rgba(180, 83, 9, 0.18)",
				codeBg: "rgba(239, 231, 217, 0.88)",
				codeBanner: "rgba(231, 221, 204, 0.92)",
				textPrimary: "#292018",
				textSecondary: "#574636",
				textTertiary: "#85715c",
				borderRgb: "120, 84, 42",
				veilRgb: "252, 247, 238",
				wallpaper:
					"radial-gradient(ellipse 76% 58% at 18% 16%, rgba(251, 191, 36, 0.28), transparent 60%)," +
					"radial-gradient(ellipse 70% 56% at 86% 20%, rgba(253, 186, 116, 0.32), transparent 60%)," +
					"radial-gradient(ellipse 74% 60% at 52% 90%, rgba(217, 179, 130, 0.30), transparent 62%)," +
					"linear-gradient(145deg, #fcf8f1 0%, #f3eadb 55%, #f7efe2 100%)"
			},
			{
				id: "sakura-mist",
				mode: "light",
				nameZh: "樱花初雪",
				nameEn: "Sakura Mist",
				descZh: "轻柔落樱粉与淡紫霞光",
				descEn: "Soft blossom pink and lilac mist",
				accent: "#db2777",
				baseBg: "#fcf5f7",
				sidebarBg: "#f5e9ee",
				layer1: "#ffffff",
				layer2: "#fdf8fa",
				layer3: "#f4e8ed",
				inputBg: "rgba(255, 250, 252, 0.88)",
				bubbleBg: "rgba(219, 39, 119, 0.11)",
				bubbleHighlight: "rgba(219, 39, 119, 0.18)",
				codeBg: "rgba(244, 233, 238, 0.88)",
				codeBanner: "rgba(236, 222, 229, 0.92)",
				textPrimary: "#2b1620",
				textSecondary: "#5e3d4c",
				textTertiary: "#8d6878",
				borderRgb: "160, 60, 105",
				veilRgb: "255, 246, 249",
				wallpaper:
					"radial-gradient(ellipse 78% 60% at 15% 15%, rgba(244, 114, 182, 0.34), transparent 62%)," +
					"radial-gradient(ellipse 68% 58% at 86% 24%, rgba(196, 181, 253, 0.38), transparent 60%)," +
					"radial-gradient(ellipse 72% 58% at 56% 90%, rgba(251, 207, 232, 0.44), transparent 62%)," +
					"linear-gradient(135deg, #fff6f9 0%, #f8eaf2 52%, #f4eefc 100%)"
			},
			{
				id: "celadon-breeze",
				mode: "light",
				nameZh: "青瓷薄雾",
				nameEn: "Celadon Breeze",
				descZh: "清雅竹青与薄荷海风",
				descEn: "Serene jade celadon and seafoam",
				accent: "#0d9488",
				baseBg: "#f2f8f6",
				sidebarBg: "#e6f1ee",
				layer1: "#ffffff",
				layer2: "#f6fbf9",
				layer3: "#e8f2ee",
				inputBg: "rgba(255, 255, 255, 0.88)",
				bubbleBg: "rgba(13, 148, 136, 0.12)",
				bubbleHighlight: "rgba(13, 148, 136, 0.18)",
				codeBg: "rgba(232, 242, 239, 0.88)",
				codeBanner: "rgba(220, 234, 230, 0.92)",
				textPrimary: "#102320",
				textSecondary: "#375650",
				textTertiary: "#61827b",
				borderRgb: "20, 96, 86",
				veilRgb: "242, 250, 247",
				wallpaper:
					"radial-gradient(ellipse 78% 60% at 18% 12%, rgba(94, 234, 212, 0.36), transparent 62%)," +
					"radial-gradient(ellipse 72% 58% at 86% 20%, rgba(125, 211, 252, 0.34), transparent 60%)," +
					"radial-gradient(ellipse 70% 58% at 54% 92%, rgba(167, 243, 208, 0.40), transparent 62%)," +
					"linear-gradient(140deg, #f5fbf9 0%, #e4f3ef 52%, #e8f4f8 100%)"
			},
			{
				id: "official-default",
				mode: "auto",
				nameZh: "官方默认",
				nameEn: "Official Default",
				descZh: "保留 DeepSeek 原生配色",
				descEn: "Keep native DeepSeek colors",
				accent: "#4176e6",
				baseBg: "#151517",
				sidebarBg: "#1b1b1c",
				layer1: "#232324",
				layer2: "#2c2c2e",
				layer3: "#353638",
				inputBg: "#2c2c2e",
				bubbleBg: "#2c2c2e",
				bubbleHighlight: "#353638",
				codeBg: "#1b1b1c",
				codeBanner: "#2c2c2e",
				textPrimary: "#f5f6f7",
				textSecondary: "#cfd3d6",
				textTertiary: "#979da6",
				borderRgb: "255, 255, 255",
				veilRgb: "15, 17, 21",
				isOfficial: true,
				wallpaper:
					"radial-gradient(ellipse 70% 60% at 20% 20%, rgba(65, 118, 230, 0.25), transparent 60%)," +
					"radial-gradient(ellipse 70% 60% at 80% 80%, rgba(122, 170, 255, 0.16), transparent 60%)," +
					"linear-gradient(135deg, #151517 0%, #1b1d24 100%)"
			}
		]);

		const PRESET_MAP = new Map(THEME_PRESETS.map((p) => [p.id, p]));

		const ACCENT_SWATCHES = [
			{ value: "", labelZh: "跟随主题", labelEn: "Theme" },
			{ value: "#4176e6", labelZh: "鲸蓝", labelEn: "Blue" },
			{ value: "#0ea5e9", labelZh: "晴青", labelEn: "Sky" },
			{ value: "#10b981", labelZh: "翡翠", labelEn: "Emerald" },
			{ value: "#8b5cf6", labelZh: "星紫", labelEn: "Violet" },
			{ value: "#ec4899", labelZh: "落樱", labelEn: "Rose" },
			{ value: "#f59e0b", labelZh: "琥珀", labelEn: "Amber" },
			{ value: "#ef4444", labelZh: "朱砂", labelEn: "Red" }
		];

		const GRADIENT_PRESETS = [
			{ nameZh: "极夜海湾", nameEn: "Night Bay", from: "#0f172a", to: "#0f766e", angle: 135 },
			{ nameZh: "暮紫流霞", nameEn: "Dusk Violet", from: "#312e81", to: "#be185d", angle: 135 },
			{ nameZh: "琥珀黄昏", nameEn: "Amber Dusk", from: "#7c2d12", to: "#d97706", angle: 145 },
			{ nameZh: "冰川晨雾", nameEn: "Glacier", from: "#dbeafe", to: "#ccfbf1", angle: 135 },
			{ nameZh: "暖杏纸页", nameEn: "Apricot", from: "#fef3c7", to: "#fce7f3", angle: 135 },
			{ nameZh: "青岚烟雨", nameEn: "Mist Jade", from: "#e0f2fe", to: "#dcfce7", angle: 140 }
		];

		const SOLID_SWATCHES = ["#0d1320", "#161221", "#0f1b18", "#1d1612", "#f4f8fc", "#f8f3ea", "#fcf5f7", "#f2f8f6"];

		/** 解析 CSS #hex 或 rgb() 为 [r, g, b]。 */
		function parseHexOrRgb(color) {
			const s = String(color ?? "").trim();
			const hex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(s);
			if (hex) {
				let h = hex[1];
				if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
				const n = Number.parseInt(h, 16);
				return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
			}
			const rgb = /^rgba?\(([^)]+)\)$/i.exec(s);
			if (rgb) {
				const parts = rgb[1].split(/[\s,/]+/).filter(Boolean).map(Number);
				if (parts.length >= 3 && parts.slice(0, 3).every(Number.isFinite)) {
					return parts.slice(0, 3).map((v) => Math.max(0, Math.min(255, Math.round(v))));
				}
			}
			return null;
		}

		function rgba(color, alpha, fallback = "21, 21, 23") {
			const a = Math.max(0, Math.min(1, Number(alpha)));
			const rgb = parseHexOrRgb(color);
			const triad = rgb ? `${rgb[0]}, ${rgb[1]}, ${rgb[2]}` : fallback;
			return `rgba(${triad}, ${Number(a.toFixed(3))})`;
		}

		function clamp(val, min, max, fallback) {
			const n = Number(val);
			if (!Number.isFinite(n)) return fallback;
			return Math.max(min, Math.min(max, n));
		}

		function normalizeConfig(raw) {
			const src = raw && typeof raw === "object" ? raw : {};
			const themeId = typeof src.themeId === "string" && PRESET_MAP.has(src.themeId)
				? src.themeId
				: DEFAULT_CONFIG.themeId;
			const bgMode = ["preset", "image", "gradient", "solid", "none"].includes(src.bgMode)
				? src.bgMode
				: DEFAULT_CONFIG.bgMode;
			const colorMode = ["auto", "light", "dark"].includes(src.colorMode)
				? src.colorMode
				: DEFAULT_CONFIG.colorMode;
			const borderStyle = ["subtle", "crisp", "glass"].includes(src.borderStyle)
				? src.borderStyle
				: DEFAULT_CONFIG.borderStyle;
			const bgFit = ["cover", "contain", "fill"].includes(src.bgFit)
				? src.bgFit
				: DEFAULT_CONFIG.bgFit;
			return {
				version: 1,
				enabled: typeof src.enabled === "boolean" ? src.enabled : DEFAULT_CONFIG.enabled,
				themeId,
				colorMode,
				accentColor: typeof src.accentColor === "string" ? src.accentColor : "",
				bgMode,
				imageUrl: typeof src.imageUrl === "string" ? src.imageUrl : "",
				assetId: typeof src.assetId === "string" ? src.assetId : "",
				bgFit,
				bgPosition: typeof src.bgPosition === "string" && src.bgPosition.trim() ? src.bgPosition.trim() : "center center",
				gradientFrom: typeof src.gradientFrom === "string" && src.gradientFrom ? src.gradientFrom : DEFAULT_CONFIG.gradientFrom,
				gradientTo: typeof src.gradientTo === "string" && src.gradientTo ? src.gradientTo : DEFAULT_CONFIG.gradientTo,
				gradientAngle: Math.round(clamp(src.gradientAngle, 0, 360, DEFAULT_CONFIG.gradientAngle)),
				solidColor: typeof src.solidColor === "string" && src.solidColor ? src.solidColor : DEFAULT_CONFIG.solidColor,
				wallpaperOpacity: clamp(src.wallpaperOpacity, 0, 1, DEFAULT_CONFIG.wallpaperOpacity),
				bgBlur: Math.round(clamp(src.bgBlur, 0, 40, DEFAULT_CONFIG.bgBlur)),
				bgDim: clamp(src.bgDim, 0, 0.85, DEFAULT_CONFIG.bgDim),
				surfaceOpacity: clamp(src.surfaceOpacity, 0.25, 1, DEFAULT_CONFIG.surfaceOpacity),
				sidebarOpacity: clamp(src.sidebarOpacity, 0.25, 1, DEFAULT_CONFIG.sidebarOpacity),
				borderStyle
			};
		}

		function readCachedConfig() {
			try {
				if (typeof localStorage === "undefined") return null;
				const raw = localStorage.getItem(STORAGE_KEY);
				if (!raw) return null;
				return normalizeConfig(JSON.parse(raw));
			} catch {
				return null;
			}
		}

		function writeCachedConfig(cfg) {
			try {
				if (typeof localStorage !== "undefined") {
					localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
				}
			} catch { /* ignore quota errors */ }
		}

		function resolvePreset(cfg) {
			return PRESET_MAP.get(cfg.themeId) || THEME_PRESETS[0];
		}

		/** 计算当前最终明暗模式（dark | light）。 */
		function resolveEffectiveMode(cfg) {
			const preset = resolvePreset(cfg);
			if (cfg.colorMode === "dark" || cfg.colorMode === "light") return cfg.colorMode;
			if (preset.mode === "dark" || preset.mode === "light") return preset.mode;
			if (typeof document !== "undefined" && document.body?.hasAttribute("data-ds-dark-theme")) return "dark";
			if (typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches) return "dark";
			return "light";
		}

		/** 解析当前背景样式对象（供真实背景层和设置预览共用）。 */
		function computeBackgroundCss(cfg, preset) {
			if (!cfg.enabled || cfg.bgMode === "none") {
				return { active: false, backgroundImage: "none", backgroundColor: "transparent", backgroundSize: "cover", backgroundPosition: "center center" };
			}
			if (cfg.bgMode === "solid") {
				return { active: true, backgroundImage: "none", backgroundColor: cfg.solidColor, backgroundSize: "auto", backgroundPosition: "center center" };
			}
			if (cfg.bgMode === "gradient") {
				return {
					active: true,
					backgroundImage: `linear-gradient(${cfg.gradientAngle}deg, ${cfg.gradientFrom} 0%, ${cfg.gradientTo} 100%)`,
					backgroundColor: cfg.gradientFrom,
					backgroundSize: "cover",
					backgroundPosition: "center center"
				};
			}
			if (cfg.bgMode === "image") {
				const url = cfg.assetId
					? `${API_ASSET}?id=${encodeURIComponent(cfg.assetId)}`
					: cfg.imageUrl.trim();
				if (url) {
					const safe = url.replace(/[\\"]/g, (ch) => `\\${ch}`);
					const size = cfg.bgFit === "fill" ? "100% 100%" : cfg.bgFit;
					return {
						active: true,
						backgroundImage: `url("${safe}")`,
						backgroundColor: preset.baseBg,
						backgroundSize: size,
						backgroundPosition: cfg.bgPosition || "center center"
					};
				}
			}
			// preset 模式（或 image 模式未选图时回退到主题自带壁纸）
			return {
				active: true,
				backgroundImage: preset.wallpaper,
				backgroundColor: preset.baseBg,
				backgroundSize: "cover",
				backgroundPosition: "center center"
			};
		}

		/** 调亮或调暗一个 hex 颜色，用于生成 hover 态按钮色。 */
		function shiftBrightness(hex, delta) {
			const rgb = parseHexOrRgb(hex);
			if (!rgb) return hex;
			const next = rgb.map((c) => Math.max(0, Math.min(255, Math.round(c + delta))));
			return `#${next.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
		}

		/** 构建注入到 DSH 的设计令牌表（覆盖 --dsw-*）。 */
		function buildThemeTokens(cfg, preset, effectiveMode) {
			if (!cfg.enabled || preset.isOfficial) {
				if (!cfg.enabled || !cfg.accentColor) return {};
				const acc = cfg.accentColor;
				return {
					"--dsw-alias-state-business-primary": acc,
					"--dsw-alias-state-business-tertiary": rgba(acc, effectiveMode === "dark" ? 0.22 : 0.14),
					"--dsw-alias-link": acc,
					"--dsw-alias-button-info-fill": acc,
					"--dsw-alias-button-info-hover": shiftBrightness(acc, effectiveMode === "dark" ? 18 : -18)
				};
			}

			const dark = effectiveMode === "dark";
			const acc = cfg.accentColor || preset.accent;
			const borderAlpha = cfg.borderStyle === "crisp"
				? (dark ? [0.14, 0.22, 0.28, 0.36] : [0.10, 0.16, 0.22, 0.30])
				: cfg.borderStyle === "glass"
					? (dark ? [0.09, 0.14, 0.19, 0.26] : [0.07, 0.11, 0.16, 0.22])
					: (dark ? [0.05, 0.08, 0.12, 0.18] : [0.04, 0.07, 0.10, 0.15]);
			const b = preset.borderRgb;

			return {
				"--dsw-alias-bg-base": preset.baseBg,
				"--dsw-specific-sidebar-fill": preset.sidebarBg,
				"--dsw-alias-bg-layer-1": preset.layer1,
				"--dsw-alias-bg-layer-2": preset.layer2,
				"--dsw-alias-bg-layer-3": preset.layer3,
				"--dsw-alias-bg-module-platform": dark ? rgba(acc, 0.18) : rgba(acc, 0.10),
				"--dsw-alias-bg-overlay": preset.layer3,
				"--dsw-specific-input-major": preset.inputBg,
				"--dsw-specific-bubble": preset.bubbleBg,
				"--dsw-specific-bubble-highlight": preset.bubbleHighlight,
				"--dsw-specific-selector": dark ? "rgba(255, 255, 255, 0.08)" : "rgba(15, 23, 42, 0.06)",
				"--dsw-specific-sidebar-nav-item-hover": dark ? "rgba(255, 255, 255, 0.07)" : "rgba(15, 23, 42, 0.05)",
				"--dsw-specific-sidebar-nav-item-active": dark ? rgba(acc, 0.18) : rgba(acc, 0.12),
				"--dsw-specific-sidebar-nav-item-active-accent": dark ? rgba(acc, 0.24) : rgba(acc, 0.16),
				"--dsw-alias-interactive-bg-hover": dark ? "rgba(255, 255, 255, 0.08)" : "rgba(15, 23, 42, 0.055)",
				"--dsw-alias-interactive-bg-hover-solid": preset.layer3,
				"--dsw-alias-interactive-bg-active": dark ? rgba(acc, 0.22) : rgba(acc, 0.14),
				"--dsw-alias-label-primary": preset.textPrimary,
				"--dsw-alias-label-secondary": preset.textSecondary,
				"--dsw-alias-label-tertiary": preset.textTertiary,
				"--dsw-alias-label-caption": rgba(preset.textTertiary, 0.78),
				"--dsw-alias-border-l1": `rgba(${b}, ${borderAlpha[0]})`,
				"--dsw-alias-border-l2": `rgba(${b}, ${borderAlpha[1]})`,
				"--dsw-alias-border-l2-darkmode-thin": `rgba(${b}, ${borderAlpha[0]})`,
				"--dsw-alias-border-l3": `rgba(${b}, ${borderAlpha[2]})`,
				"--dsw-alias-border-l4": `rgba(${b}, ${borderAlpha[3]})`,
				"--dsw-alias-state-business-primary": acc,
				"--dsw-alias-state-business-tertiary": rgba(acc, dark ? 0.20 : 0.12),
				"--dsw-alias-link": acc,
				"--dsw-alias-brand-primary": preset.textPrimary,
				"--dsw-alias-brand-text": preset.textPrimary,
				"--dsw-alias-button-info-fill": acc,
				"--dsw-alias-button-info-hover": shiftBrightness(acc, dark ? 18 : -18),
				"--dsw-alias-button-elevated-fill": dark ? rgba(preset.layer2, 0.82) : rgba(preset.layer1, 0.90),
				"--dsw-alias-button-floating-fill": dark ? rgba(preset.layer2, 0.86) : rgba(preset.layer1, 0.92),
				"--dsw-alias-button-floating-hover": dark ? rgba(preset.layer3, 0.94) : preset.layer3,
				"--dsw-alias-button-ghost-active-fill": dark ? rgba(acc, 0.20) : rgba(acc, 0.12),
				"--dsw-alias-button-ghost-active-hover": dark ? rgba(acc, 0.28) : rgba(acc, 0.18),
				"--dsw-alias-button-ghost-active-border": rgba(acc, dark ? 0.45 : 0.35),
				"--dsw-alias-button-primary-dimmed": dark ? preset.layer3 : rgba(preset.borderRgb, 0.12),
				"--dsw-specific-sidebar-glass-fill": dark ? rgba(preset.layer2, 0.72) : rgba(preset.layer1, 0.78),
				"--dsw-specific-sidebar-glass-hover": dark ? rgba(preset.layer3, 0.84) : rgba(preset.layer1, 0.92),
				"--dsw-alias-card-fill": dark ? rgba(preset.layer1, 0.78) : rgba(preset.layer1, 0.84),
				"--dsw-alias-card-fill-hover": dark ? rgba(preset.layer2, 0.88) : rgba(preset.layer3, 0.92),
				"--dsw-alias-card-tile-fill": dark ? rgba(preset.layer2, 0.62) : rgba(preset.layer1, 0.68),
				"--dsw-alias-settings-card-fill": dark ? rgba(preset.layer1, 0.82) : rgba(preset.layer1, 0.88),
				"--dsw-alias-toast-bg": preset.layer3,
				"--dsw-alias-tooltip-bg": preset.layer3,
				"--dsw-alias-bg-multi-select": preset.layer2,
				"--dsw-alias-bg-skeleton": `rgba(${b}, ${dark ? 0.08 : 0.06})`,
				"--dsw-alias-bg-document-preview": preset.baseBg,
				"--dsw-specific-tip": dark ? rgba(preset.layer2, 0.82) : rgba(preset.layer3, 0.86),
				"--dsw-specific-login-input": dark ? rgba(preset.layer1, 0.85) : rgba(preset.layer1, 0.90),
				"--dsw-specific-guide-hero": dark ? preset.layer2 : preset.layer3,
				"--dsw-alias-markdown-code-block": preset.codeBg,
				"--dsw-alias-markdown-code-block-banner": preset.codeBanner,
				"--dsw-alias-markdown-inline-code": dark ? "rgba(255, 255, 255, 0.09)" : "rgba(15, 23, 42, 0.06)",
				"--dsw-alias-markdown-tag": dark ? "rgba(255, 255, 255, 0.09)" : "rgba(15, 23, 42, 0.06)",
				"--dsw-alias-scrollbar-bg-l1": `rgba(${b}, 0.18)`,
				"--dsw-alias-scrollbar-bg-l2": `rgba(${b}, 0.20)`,
				"--dsw-alias-scrollbar-hover-l1": `rgba(${b}, 0.34)`,
				"--dsw-alias-scrollbar-hover-l2": `rgba(${b}, 0.34)`,
				"--dsw-menu-surface-fill": dark ? rgba(preset.layer2, 0.82) : rgba(preset.layer1, 0.86),
				"--dsw-specific-menu": dark ? rgba(preset.layer2, 0.82) : rgba(preset.layer1, 0.86),
				"--dsw-linear-gradient-think": `linear-gradient(180deg, ${rgba(preset.baseBg, 0.9)} 20%, transparent 100%)`
			};
		}

		/** 生成主题 + 单层透明玻璃的样式表（零 MutationObserver、零包含块陷阱）。 */
		function buildDynamicCss(cfg, preset, effectiveMode, tokens, bg) {
			if (!cfg.enabled) return "";
			const lines = [];

			const tokenEntries = Object.entries(tokens);
			if (tokenEntries.length > 0) {
				const decls = tokenEntries.map(([k, v]) => `${k}:${v}`).join(";");
				lines.push(`body,body[data-ds-dark-theme]{${decls}}`);
			}

			if (bg.active) {
				const isDark = effectiveMode === "dark";
				const mainBase = preset.isOfficial ? (isDark ? "#151517" : "#ffffff") : preset.baseBg;
				const sideBase = preset.isOfficial ? (isDark ? "#1b1b1c" : "#f5f6f7") : preset.sidebarBg;
				const mainSurface = rgba(mainBase, cfg.surfaceOpacity);
				const sideSurface = rgba(sideBase, cfg.sidebarOpacity);
				const veilColor = `rgba(${preset.veilRgb}, ${cfg.bgDim})`;
				const dividerBorder = cfg.borderStyle === "crisp"
					? `1px solid rgba(${preset.borderRgb}, ${isDark ? 0.22 : 0.16})`
					: cfg.borderStyle === "glass"
						? `0.5px solid rgba(${preset.borderRgb}, ${isDark ? 0.16 : 0.12})`
						: `0.5px solid rgba(${preset.borderRgb}, ${isDark ? 0.08 : 0.06})`;
				const bleed = cfg.bgBlur > 0 ? Math.ceil(cfg.bgBlur * 1.8) : 0;

				lines.push(
					`html[data-dts-bg="on"]{--dts-main-surface:${mainSurface};--dts-sidebar-surface:${sideSurface};--dts-bg-veil:${veilColor};--dts-bg-blur:${cfg.bgBlur}px;--dts-bg-bleed:${bleed}px;--dts-divider:${dividerBorder}}`
				);
				lines.push(
					`#${BG_LAYER_ID}{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden}` +
					`#${BG_LAYER_ID} .dts-bg-media{position:absolute;inset:calc(-1 * var(--dts-bg-bleed,0px));background-repeat:no-repeat;transition:opacity .25s ease,filter .2s ease}` +
					`#${BG_LAYER_ID} .dts-bg-veil{position:absolute;inset:0;background:var(--dts-bg-veil,transparent);transition:background .25s ease}`
				);
				// 画布与外框让位：#root 仅用 position:relative + z-index:1，绝不加 filter/transform
				lines.push(
					`html[data-dts-bg="on"],html[data-dts-bg="on"] body{background:transparent!important}` +
					`html[data-dts-bg="on"] #root{position:relative;z-index:1;background:transparent!important}` +
					`html[data-dts-bg="on"] [class*="_frame"]{background:transparent!important;--dsh-windows-content-radius:0px!important}` +
					`html[data-dts-bg="on"][data-windows-titlebar] [class*="_frame"]::before{background:var(--dts-sidebar-surface)!important;border-bottom:var(--dts-divider)}` +
					`html[data-dts-bg="on"][data-windows-titlebar] body > span[style*="--dsw-specific-sidebar-fill"]{background-color:rgba(0,0,0,0)!important}`
				);
				// 单层着色：仅在 sidebarCol 与 centerCol/rightbarCol 各涂一次，避免多层 alpha 叠加发闷
				lines.push(
					`html[data-dts-bg="on"] [class*="_sidebarCol"]{background:var(--dts-sidebar-surface)!important;border-right:var(--dts-divider)!important}` +
					`html[data-dts-bg="on"] [class*="_centerCol"]{background:var(--dts-main-surface)!important;border-radius:0!important}` +
					`html[data-dts-bg="on"] [class*="_rightbarCol"]{background:var(--dts-main-surface)!important}`
				);
				// 内层根容器清为透明（只清我们已确认的官方布局根，不误伤弹窗/卡片/菜单）
				lines.push(
					`html[data-dts-bg="on"] [class*="hHd-Xa_root"],` +
					`html[data-dts-bg="on"] [class*="_sidebarCol"] > div,` +
					`html[data-dts-bg="on"] [class*="_sidebarCol"] [data-slot="sidebar"] > div,` +
					`html[data-dts-bg="on"] [class*="wSkVaW_root"],` +
					`html[data-dts-bg="on"] [class*="an3WzG_root"],` +
					`html[data-dts-bg="on"] [class*="_centerCol"] [class*="_root"][data-phase],` +
					`html[data-dts-bg="on"] [class*="_centerCol"] > [data-slot] > div,` +
					`html[data-dts-bg="on"] [class*="_rightbarCol"] > [data-slot] > div{background:transparent!important}`
				);
				// 插件页顶部栏（我的 / 发现）与移动端头部：去掉实底遮挡，保留轻微毛玻璃让滚过的内容不干扰文字
				lines.push(
					`html[data-dts-bg="on"] [class*="_centerCol"] [class*="_pageBarWorkspace"],` +
					`html[data-dts-bg="on"] [class*="_centerCol"] [class*="_pageBar"],` +
					`html[data-dts-bg="on"] [class*="_centerCol"] [class*="_searchHeader"],` +
					`html[data-dts-bg="on"] [class*="_centerCol"] [class*="_mobileBar"]{background:transparent!important;border-bottom-color:var(--dts-divider)!important;backdrop-filter:blur(12px) saturate(125%);-webkit-backdrop-filter:blur(12px) saturate(125%)}`
				);
				// 自动化任务页（0.2.x t-XoWW_* / 0.4.x olCj9W_*）：主页面、右侧详情抽屉、底部操作栏去实底
				lines.push(
					`html[data-dts-bg="on"] [class*="_centerCol"] [class*="olCj9W_page"],` +
					`html[data-dts-bg="on"] [class*="_centerCol"] [class*="t-XoWW_page"],` +
					`html[data-dts-bg="on"] [class*="_centerCol"] [class*="olCj9W_detail"],` +
					`html[data-dts-bg="on"] [class*="_centerCol"] [class*="t-XoWW_listPane"],` +
					`html[data-dts-bg="on"] [class*="_centerCol"] [class*="olCj9W_saveFooter"],` +
					`html[data-dts-bg="on"] [class*="_centerCol"] [class*="olCj9W_saveFailure"],` +
					`html[data-dts-bg="on"] [class*="_centerCol"] [class*="olCj9W_detailNotice"]{background:transparent!important}`
				);
				// 去除底部 sticky 输入区黑色渐变带，让壁纸自然延展到底部
				lines.push(
					`html[data-dts-bg="on"] [class*="wSkVaW_composerSeat"],` +
					`html[data-dts-bg="on"] [class*="_composerSeat"]{background:transparent!important;background-image:none!important}`
				);
				// 输入卡片与浮层保留清晰玻璃质感（浮层本身独立于侧边栏 fixed 按钮之外）
				lines.push(
					`html[data-dts-bg="on"] [class*="uV2eYG_card"],` +
					`html[data-dts-bg="on"] [class*="_composer"] [class*="_card"]{backdrop-filter:blur(16px) saturate(140%);-webkit-backdrop-filter:blur(16px) saturate(140%)}`
				);
			}

			return lines.join("\n");
		}

		/** 注入插件自身的设置面板样式表（与主题渲染解耦）。 */
		const UI_CSS = [
			".dts-panel{max-width:740px;display:flex;flex-direction:column;gap:20px;color:var(--dsw-alias-label-primary);padding-bottom:24px}",
			".dts-hero-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}",
			".dts-heading{margin:0;font-size:19px;font-weight:600;letter-spacing:-0.01em;line-height:26px}",
			".dts-sub{margin:2px 0 0;font-size:13px;color:var(--dsw-alias-label-tertiary);line-height:19px}",
			".dts-top-actions{display:flex;align-items:center;gap:10px}",
			".dts-status{font-size:12px;color:var(--dsw-alias-label-tertiary);padding:2px 8px;border-radius:999px;background:var(--dsw-alias-interactive-bg-hover)}",
			".dts-status[data-state=saving]{color:var(--dsw-alias-state-business-primary)}",
			".dts-status[data-state=error]{color:#ef4444;background:rgba(239,68,68,.12)}",
			".dts-toggle{position:relative;width:40px;height:22px;border-radius:999px;border:1px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-interactive-bg-hover);padding:0;cursor:pointer;flex:none;transition:background .18s ease,border-color .18s ease}",
			".dts-toggle[aria-checked=true]{background:var(--dsw-alias-button-info-fill,#4176e6);border-color:transparent}",
			".dts-toggle-knob{position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.28);transition:transform .18s ease;pointer-events:none}",
			".dts-toggle[aria-checked=true] .dts-toggle-knob{transform:translateX(18px)}",
			".dts-btn{box-sizing:border-box;height:30px;padding:0 12px;border-radius:8px;border:1px solid var(--dsw-alias-border-l3);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:background .15s ease,color .15s ease,border-color .15s ease}",
			".dts-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}",
			".dts-btn:disabled{opacity:.5;cursor:not-allowed}",
			".dts-btn-primary{background:var(--dsw-alias-button-info-fill,#4176e6);border-color:transparent;color:#fff}",
			".dts-btn-primary:hover:not(:disabled){background:var(--dsw-alias-button-info-hover,#5686fe);color:#fff}",
			// 实时预览卡片
			".dts-preview{position:relative;height:152px;border-radius:14px;overflow:hidden;border:1px solid var(--dsw-alias-border-l3);box-shadow:0 8px 28px rgba(0,0,0,.14)}",
			".dts-preview-bg{position:absolute;inset:-24px;background-repeat:no-repeat;transition:filter .2s ease,opacity .2s ease}",
			".dts-preview-veil{position:absolute;inset:0;transition:background .2s ease}",
			".dts-preview-ui{position:relative;z-index:1;display:grid;grid-template-columns:138px 1fr;height:100%}",
			".dts-preview-side{padding:14px 12px;display:flex;flex-direction:column;gap:8px;border-right:1px solid}",
			".dts-preview-dotrow{display:flex;align-items:center;gap:6px;margin-bottom:4px}",
			".dts-preview-dot{width:8px;height:8px;border-radius:50%}",
			".dts-preview-nav{height:10px;border-radius:5px;width:82%}",
			".dts-preview-nav-active{height:18px;border-radius:6px;width:100%}",
			".dts-preview-main{padding:14px 16px;display:flex;flex-direction:column;justify-content:space-between}",
			".dts-preview-msg{align-self:flex-end;padding:6px 12px;border-radius:12px;font-size:11.5px;font-weight:500;max-width:75%}",
			".dts-preview-reply{display:flex;flex-direction:column;gap:6px;max-width:78%}",
			".dts-preview-line{height:8px;border-radius:4px}",
			".dts-preview-input{height:28px;border-radius:10px;padding:0 10px;display:flex;align-items:center;justify-content:space-between;font-size:11px}",
			".dts-preview-send{width:18px;height:18px;border-radius:50%}",
			".dts-preview-badge{position:absolute;top:10px;right:12px;z-index:2;font-size:11px;font-weight:500;padding:2px 8px;border-radius:999px;background:rgba(0,0,0,.42);color:#fff;backdrop-filter:blur(8px)}",
			// 分区卡片
			".dts-card{border:1px solid var(--dsw-alias-border-l2);border-radius:12px;padding:16px;background:var(--dsw-alias-bg-layer-1);display:flex;flex-direction:column;gap:14px}",
			".dts-section-head{display:flex;align-items:center;justify-content:space-between;gap:8px}",
			".dts-section-title{margin:0;font-size:14px;font-weight:600;color:var(--dsw-alias-label-primary)}",
			".dts-section-hint{font-size:12px;color:var(--dsw-alias-label-tertiary)}",
			// 主题预设网格
			".dts-theme-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:10px}",
			".dts-theme-card{position:relative;border:1.5px solid var(--dsw-alias-border-l2);border-radius:11px;padding:6px;background:var(--dsw-alias-bg-layer-2);cursor:pointer;text-align:left;font:inherit;color:var(--dsw-alias-label-primary);display:flex;flex-direction:column;gap:7px;transition:transform .15s ease,border-color .15s ease,box-shadow .15s ease}",
			".dts-theme-card:hover{transform:translateY(-1px);border-color:var(--dsw-alias-border-l4)}",
			".dts-theme-card[aria-pressed=true]{border-color:var(--dsw-alias-state-business-primary,#4176e6);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-state-business-primary,#4176e6) 22%,transparent)}",
			".dts-theme-swatch{position:relative;height:62px;border-radius:7px;overflow:hidden;display:grid;grid-template-columns:34% 1fr}",
			".dts-swatch-side{border-right:1px solid rgba(128,128,128,.2);padding:7px 6px;display:flex;flex-direction:column;gap:4px}",
			".dts-swatch-bar{height:5px;border-radius:3px;width:85%}",
			".dts-swatch-main{padding:7px;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-end}",
			".dts-swatch-chip{width:38%;height:10px;border-radius:5px}",
			".dts-swatch-dot{width:10px;height:10px;border-radius:50%}",
			".dts-theme-check{position:absolute;top:5px;right:5px;width:18px;height:18px;border-radius:50%;color:#fff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.28)}",
			".dts-theme-meta{padding:0 2px 2px;display:flex;align-items:center;justify-content:space-between;gap:4px}",
			".dts-theme-name{font-size:12.5px;font-weight:600;line-height:17px}",
			".dts-theme-tag{font-size:10px;padding:1px 5px;border-radius:4px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-tertiary);flex:none}",
			// 分段选择器
			".dts-segs{display:inline-flex;flex-wrap:wrap;gap:4px;padding:3px;border-radius:10px;background:var(--dsw-alias-interactive-bg-hover);align-self:flex-start}",
			".dts-seg{height:28px;padding:0 12px;border:none;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;font-weight:500;cursor:pointer;transition:background .14s ease,color .14s ease}",
			".dts-seg[aria-pressed=true]{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);box-shadow:0 1px 3px rgba(0,0,0,.14)}",
			// 上传区与图库
			".dts-drop{border:1.5px dashed var(--dsw-alias-border-l3);border-radius:10px;padding:16px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:8px;cursor:pointer;transition:border-color .15s ease,background .15s ease}",
			".dts-drop[data-drag=true],.dts-drop:hover{border-color:var(--dsw-alias-state-business-primary,#4176e6);background:var(--dsw-alias-interactive-bg-hover)}",
			".dts-drop-title{font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary)}",
			".dts-drop-hint{font-size:11.5px;color:var(--dsw-alias-label-tertiary)}",
			".dts-gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:8px}",
			".dts-thumb{position:relative;aspect-ratio:16/10;border-radius:8px;overflow:hidden;border:2px solid transparent;cursor:pointer;padding:0;background:var(--dsw-alias-bg-layer-2)}",
			".dts-thumb[data-active=true]{border-color:var(--dsw-alias-state-business-primary,#4176e6)}",
			".dts-thumb img{width:100%;height:100%;object-fit:cover;display:block}",
			".dts-thumb-del{position:absolute;top:4px;right:4px;width:20px;height:20px;border:none;border-radius:50%;background:rgba(0,0,0,.62);color:#fff;font-size:13px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .15s ease}",
			".dts-thumb:hover .dts-thumb-del,.dts-thumb-del:focus-visible{opacity:1}",
			// 表单行与滑块
			".dts-row{display:flex;align-items:center;gap:12px;min-width:0}",
			".dts-label{width:96px;flex:none;font-size:12.5px;color:var(--dsw-alias-label-secondary)}",
			".dts-control{flex:1;min-width:0;display:flex;align-items:center;gap:10px}",
			".dts-input{flex:1;min-width:0;height:30px;padding:0 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;box-sizing:border-box}",
			".dts-input:focus{outline:none;border-color:var(--dsw-alias-state-business-primary,#4176e6)}",
			".dts-range{flex:1;min-width:0;accent-color:var(--dsw-alias-state-business-primary,#4176e6);cursor:pointer}",
			".dts-val{width:46px;text-align:right;font-size:12px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary);flex:none}",
			".dts-swatches{display:flex;flex-wrap:wrap;align-items:center;gap:7px}",
			".dts-swatch-btn{width:24px;height:24px;border-radius:50%;border:2px solid var(--dsw-alias-border-l2);padding:0;cursor:pointer;transition:transform .12s ease,border-color .12s ease}",
			".dts-swatch-btn:hover{transform:scale(1.1)}",
			".dts-swatch-btn[aria-pressed=true]{border-color:var(--dsw-alias-label-primary);box-shadow:0 0 0 2px var(--dsw-alias-bg-layer-1) inset}",
			".dts-color-input{width:34px;height:28px;border:1px solid var(--dsw-alias-border-l3);border-radius:7px;background:transparent;padding:2px;cursor:pointer;flex:none}",
			".dts-grad-chip{height:24px;padding:0 10px;border-radius:999px;border:1px solid var(--dsw-alias-border-l3);cursor:pointer;font:inherit;font-size:11.5px;font-weight:500;display:inline-flex;align-items:center;gap:6px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary)}",
			".dts-grad-chip:hover{color:var(--dsw-alias-label-primary)}",
			".dts-grad-dot{width:12px;height:12px;border-radius:50%;flex:none}",
			".dts-error{font-size:12px;color:#ef4444;background:rgba(239,68,68,.10);border:1px solid rgba(239,68,68,.25);padding:8px 10px;border-radius:8px}",
			".dts-disabled{opacity:.58}"
		].join("\n");

		function ensureStyleElement(id, cssText) {
			if (typeof document === "undefined") return null;
			let el = document.querySelector(`style[data-plugin-css="${id}"]`);
			if (!el) {
				el = document.createElement("style");
				el.dataset.plugin = PLUGIN_ID;
				el.dataset.pluginCss = id;
				document.head.appendChild(el);
			}
			if (el.textContent !== cssText) el.textContent = cssText;
			return el;
		}

		function removeStyleElement(id) {
			if (typeof document === "undefined") return;
			const el = document.querySelector(`style[data-plugin-css="${id}"]`);
			if (el) el.remove();
		}

		function ensureBgLayer() {
			if (typeof document === "undefined" || !document.body) return null;
			let layer = document.getElementById(BG_LAYER_ID);
			if (!layer) {
				layer = document.createElement("div");
				layer.id = BG_LAYER_ID;
				layer.setAttribute("aria-hidden", "true");
				const media = document.createElement("div");
				media.className = "dts-bg-media";
				const veil = document.createElement("div");
				veil.className = "dts-bg-veil";
				layer.appendChild(media);
				layer.appendChild(veil);
				document.body.insertBefore(layer, document.body.firstChild);
			}
			return layer;
		}

		function removeBgLayer() {
			if (typeof document === "undefined") return;
			const layer = document.getElementById(BG_LAYER_ID);
			if (layer) layer.remove();
		}

		/** 创建主题与背景控制器：统一管理状态、DOM 应用、DSH theme 服务同步与 Host 持久化。 */
		function createController(ctx) {
			let config = readCachedConfig() || { ...DEFAULT_CONFIG };
			let assets = [];
			let status = "idle"; // idle | saving | saved | error
			let statusMsg = "";
			let saveTimer = null;
			let disposeThemeOverride = null;
			let lastTokenSignature = "";
			let applying = false;
			let disposed = false;
			let lastSyncedMode = null;
			const listeners = new Set();

			function notify() {
				for (const fn of listeners) {
					try { fn(); } catch { /* ignore listener errors */ }
				}
			}

			function getSnapshot() {
				return { config, assets, status, statusMsg };
			}

			function subscribe(fn) {
				listeners.add(fn);
				return () => listeners.delete(fn);
			}

			function clearThemeOverride() {
				lastTokenSignature = "";
				if (typeof disposeThemeOverride === "function") {
					try { disposeThemeOverride(); } catch { /* noop */ }
					disposeThemeOverride = null;
				}
			}

			function syncHostThemeMode(effectiveMode) {
				const themeSvc = ctx && typeof ctx.get === "function" ? ctx.get("theme") : ctx?.theme;
				if (!themeSvc || typeof themeSvc.setTheme !== "function") return;
				if (lastSyncedMode === effectiveMode) return;
				try {
					const snap = typeof themeSvc.getTheme === "function" ? themeSvc.getTheme() : null;
					const activeScheme = snap?.active?.colorScheme;
					if (activeScheme !== effectiveMode) {
						themeSvc.setTheme(effectiveMode);
					}
					lastSyncedMode = effectiveMode;
				} catch { /* ignore if host rejects theme change */ }
			}

			function applyToDom({ syncMode = false } = {}) {
				if (typeof document === "undefined" || applying) return;
				applying = true;
				try {
					const preset = resolvePreset(config);
					const effectiveMode = resolveEffectiveMode(config);
					const bg = computeBackgroundCss(config, preset);
					const html = document.documentElement;

					if (!config.enabled) {
						html.removeAttribute("data-dts-active");
						html.removeAttribute("data-dts-bg");
						html.removeAttribute("data-dts-mode");
						removeStyleElement(THEME_STYLE_ID);
						removeBgLayer();
						clearThemeOverride();
						lastSyncedMode = null;
						return;
					}

					if (syncMode) {
						syncHostThemeMode(effectiveMode);
					}

					const tokens = buildThemeTokens(config, preset, effectiveMode);
					html.setAttribute("data-dts-active", "on");
					html.setAttribute("data-dts-mode", effectiveMode);
					html.setAttribute("data-dts-bg", bg.active ? "on" : "off");

					// 同步到官方 ThemeRuntime override 层（仅在 token 真实变化时更新，避免无意义重发 theme/change）
					const themeSvc = ctx && typeof ctx.get === "function" ? ctx.get("theme") : ctx?.theme;
					if (themeSvc && typeof themeSvc.overrideTokens === "function") {
						const signature = JSON.stringify(tokens);
						if (signature !== lastTokenSignature) {
							const entries = Object.entries(tokens);
							if (entries.length > 0) {
								const pairTokens = {};
								for (const [k, v] of entries) {
									pairTokens[k] = { light: v, dark: v };
								}
								try {
									const nextDispose = themeSvc.overrideTokens(PLUGIN_ID, pairTokens);
									clearThemeOverride();
									disposeThemeOverride = nextDispose;
									lastTokenSignature = signature;
								} catch { /* fallback to stylesheet only */ }
							} else {
								clearThemeOverride();
								lastTokenSignature = signature;
							}
						}
					}

					const css = buildDynamicCss(config, preset, effectiveMode, tokens, bg);
					ensureStyleElement(THEME_STYLE_ID, css);

					if (bg.active) {
						const layer = ensureBgLayer();
						if (layer) {
							const media = layer.querySelector(".dts-bg-media");
							if (media) {
								media.style.backgroundImage = bg.backgroundImage;
								media.style.backgroundColor = bg.backgroundColor;
								media.style.backgroundSize = bg.backgroundSize;
								media.style.backgroundPosition = bg.backgroundPosition;
								media.style.opacity = String(config.wallpaperOpacity);
								media.style.filter = config.bgBlur > 0 ? `blur(${config.bgBlur}px)` : "none";
							}
						}
					} else {
						removeBgLayer();
					}
				} finally {
					applying = false;
				}
			}

			async function pushConfigToHost(nextCfg, { replace = false } = {}) {
				if (typeof fetch !== "function" || disposed) return;
				status = "saving";
				statusMsg = "";
				notify();
				try {
					const res = await fetch(API_CONFIG, {
						method: "POST",
						headers: { "content-type": "application/json" },
						body: JSON.stringify({ config: nextCfg, replace })
					});
					const payload = await res.json().catch(() => null);
					if (!res.ok || !payload?.ok) {
						throw new Error(payload?.error || `HTTP ${res.status}`);
					}
					if (payload.value?.config) {
						config = normalizeConfig(payload.value.config);
						writeCachedConfig(config);
					}
					status = "saved";
					statusMsg = "";
					notify();
				} catch (err) {
					status = "error";
					statusMsg = pick("未连接到宿主存储，已缓存在本地", "Host offline, saved locally");
					notify();
				}
			}

			function scheduleSave(immediate = false, replace = false) {
				if (saveTimer !== null) {
					clearTimeout(saveTimer);
					saveTimer = null;
				}
				if (immediate) {
					void pushConfigToHost(config, { replace });
					return;
				}
				saveTimer = setTimeout(() => {
					saveTimer = null;
					void pushConfigToHost(config, { replace });
				}, 220);
			}

			function update(patch, { immediate = false, syncMode = false } = {}) {
				config = normalizeConfig({ ...config, ...patch });
				writeCachedConfig(config);
				applyToDom({ syncMode });
				notify();
				scheduleSave(immediate, false);
			}

			function selectTheme(themeId) {
				const preset = PRESET_MAP.get(themeId) || THEME_PRESETS[0];
				const next = {
					enabled: true,
					themeId: preset.id,
					accentColor: "",
					colorMode: "auto",
					bgMode: preset.isOfficial ? "none" : "preset"
				};
				lastSyncedMode = null;
				update(next, { immediate: true, syncMode: !preset.isOfficial });
			}

			function resetAll() {
				config = { ...DEFAULT_CONFIG };
				lastSyncedMode = null;
				writeCachedConfig(config);
				applyToDom({ syncMode: true });
				notify();
				scheduleSave(true, true);
			}

			async function loadFromHost() {
				if (typeof fetch !== "function" || disposed) return;
				try {
					const res = await fetch(API_CONFIG, { method: "GET" });
					if (!res.ok) return;
					const payload = await res.json().catch(() => null);
					if (!payload?.ok || disposed) return;
					if (payload.value?.config) {
						config = normalizeConfig(payload.value.config);
						writeCachedConfig(config);
					}
					if (Array.isArray(payload.value?.assets)) {
						assets = payload.value.assets;
					}
					applyToDom({ syncMode: false });
					notify();
				} catch { /* stay on cached/default config */ }
			}

			async function uploadFile(file) {
				if (!file) throw new Error(pick("未选择文件", "No file selected"));
				if (!/^image\/(png|jpeg|jpg|webp|gif|avif)$/i.test(file.type || "")) {
					throw new Error(pick("仅支持 PNG / JPG / WebP / GIF / AVIF 图片", "Supports PNG / JPG / WebP / GIF / AVIF only"));
				}
				if (file.size > MAX_UPLOAD_BYTES) {
					throw new Error(pick("图片大小不能超过 12MB", "Image must be 12MB or smaller"));
				}
				const dataBase64 = await new Promise((resolve, reject) => {
					const reader = new FileReader();
					reader.onload = () => resolve(String(reader.result || ""));
					reader.onerror = () => reject(new Error(pick("读取文件失败", "Failed to read file")));
					reader.readAsDataURL(file);
				});
				const res = await fetch(API_ASSETS, {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: JSON.stringify({
						name: file.name || "wallpaper",
						mime: file.type,
						dataBase64
					})
				});
				const payload = await res.json().catch(() => null);
				if (!res.ok || !payload?.ok || !payload.value?.asset) {
					throw new Error(payload?.error || pick("上传失败", "Upload failed"));
				}
				const asset = payload.value.asset;
				assets = [asset, ...assets.filter((item) => item.id !== asset.id)];
				update({ enabled: true, bgMode: "image", assetId: asset.id, imageUrl: "" }, { immediate: true });
				return asset;
			}

			async function deleteAsset(id) {
				const res = await fetch(`${API_ASSET}?id=${encodeURIComponent(id)}`, { method: "DELETE" });
				const payload = await res.json().catch(() => null);
				if (!res.ok || !payload?.ok) {
					throw new Error(payload?.error || pick("删除失败", "Delete failed"));
				}
				assets = assets.filter((item) => item.id !== id);
				if (config.assetId === id) {
					update({ assetId: "", bgMode: config.imageUrl ? "image" : "preset" }, { immediate: true });
				} else {
					notify();
				}
			}

			function dispose() {
				disposed = true;
				if (saveTimer !== null) {
					clearTimeout(saveTimer);
					saveTimer = null;
				}
				clearThemeOverride();
				removeStyleElement(THEME_STYLE_ID);
				removeBgLayer();
				if (typeof document !== "undefined") {
					document.documentElement.removeAttribute("data-dts-active");
					document.documentElement.removeAttribute("data-dts-bg");
					document.documentElement.removeAttribute("data-dts-mode");
				}
				listeners.clear();
			}

			return {
				getSnapshot,
				subscribe,
				update,
				selectTheme,
				resetAll,
				applyToDom,
				loadFromHost,
				uploadFile,
				deleteAsset,
				dispose
			};
		}

		/** 单例控制器（挂载在模块作用域，供设置面板读取）。 */
		let activeController = null;

		/** 实时迷你预览组件。 */
		function LivePreview({ config }) {
			const preset = resolvePreset(config);
			const effectiveMode = resolveEffectiveMode(config);
			const isDark = effectiveMode === "dark";
			const bg = computeBackgroundCss(config, preset);
			const acc = config.accentColor || preset.accent;
			const mainBase = preset.isOfficial ? (isDark ? "#151517" : "#ffffff") : preset.baseBg;
			const sideBase = preset.isOfficial ? (isDark ? "#1b1b1c" : "#f5f6f7") : preset.sidebarBg;
			const textMain = preset.isOfficial ? (isDark ? "#f5f6f7" : "#111827") : preset.textPrimary;
			const textMuted = preset.isOfficial ? (isDark ? "#9ca3af" : "#6b7280") : preset.textTertiary;

			return h("div", { className: "dts-preview" },
				bg.active && h("div", {
					className: "dts-preview-bg",
					style: {
						backgroundImage: bg.backgroundImage,
						backgroundColor: bg.backgroundColor,
						backgroundSize: bg.backgroundSize,
						backgroundPosition: bg.backgroundPosition,
						opacity: config.wallpaperOpacity,
						filter: config.bgBlur > 0 ? `blur(${Math.min(20, config.bgBlur * 0.6)}px)` : "none"
					}
				}),
				bg.active && h("div", {
					className: "dts-preview-veil",
					style: { background: `rgba(${preset.veilRgb}, ${config.bgDim})` }
				}),
				h("span", { className: "dts-preview-badge" },
					config.enabled ? pick(preset.nameZh, preset.nameEn) : pick("已关闭", "Off")
				),
				h("div", { className: "dts-preview-ui" },
					h("div", {
						className: "dts-preview-side",
						style: {
							background: bg.active ? rgba(sideBase, config.sidebarOpacity) : sideBase,
							borderRightColor: `rgba(${preset.borderRgb}, ${isDark ? 0.16 : 0.12})`
						}
					},
						h("div", { className: "dts-preview-dotrow" },
							h("span", { className: "dts-preview-dot", style: { background: "#ff5f57" } }),
							h("span", { className: "dts-preview-dot", style: { background: "#febc2e" } }),
							h("span", { className: "dts-preview-dot", style: { background: "#28c840" } })
						),
						h("div", { className: "dts-preview-nav-active", style: { background: rgba(acc, isDark ? 0.28 : 0.18) } }),
						h("div", { className: "dts-preview-nav", style: { background: rgba(textMuted, 0.26) } }),
						h("div", { className: "dts-preview-nav", style: { width: "64%", background: rgba(textMuted, 0.20) } }),
						h("div", { className: "dts-preview-nav", style: { width: "74%", background: rgba(textMuted, 0.16) } })
					),
					h("div", {
						className: "dts-preview-main",
						style: { background: bg.active ? rgba(mainBase, config.surfaceOpacity) : mainBase }
					},
						h("div", {
							className: "dts-preview-msg",
							style: { background: preset.bubbleBg, color: textMain }
						}, pick("帮我看看今天的主题效果", "Preview the active theme")),
						h("div", { className: "dts-preview-reply" },
							h("div", { className: "dts-preview-line", style: { width: "86%", background: rgba(textMain, 0.42) } }),
							h("div", { className: "dts-preview-line", style: { width: "62%", background: rgba(textMuted, 0.36) } })
						),
						h("div", {
							className: "dts-preview-input",
							style: {
								background: preset.inputBg,
								border: `1px solid rgba(${preset.borderRgb}, ${isDark ? 0.18 : 0.14})`,
								color: textMuted
							}
						},
							h("span", null, pick("输入消息…", "Message…")),
							h("span", { className: "dts-preview-send", style: { background: acc } })
						)
					)
				)
			);
		}

		/** 滑块行辅助组件。 */
		function SliderRow({ label, value, min, max, step, unit, onChange }) {
			return h("div", { className: "dts-row" },
				h("span", { className: "dts-label" }, label),
				h("div", { className: "dts-control" },
					h("input", {
						className: "dts-range",
						type: "range",
						min,
						max,
						step,
						value,
						onChange: (e) => onChange(Number(e.target.value))
					}),
					h("span", { className: "dts-val" }, `${value}${unit}`)
				)
			);
		}

		/** 「设置 → 主题与背景」独立页面。 */
		function SettingsPanel() {
			const ctrl = activeController;
			const [snap, setSnap] = useState(() => ctrl ? ctrl.getSnapshot() : { config: DEFAULT_CONFIG, assets: [], status: "idle", statusMsg: "" });
			const [dragOver, setDragOver] = useState(false);
			const [uploading, setUploading] = useState(false);
			const [errorText, setErrorText] = useState("");
			const fileRef = useRef(null);

			useEffect(() => {
				if (!ctrl) return;
				setSnap(ctrl.getSnapshot());
				return ctrl.subscribe(() => setSnap(ctrl.getSnapshot()));
			}, [ctrl]);

			const { config, assets, status, statusMsg } = snap;
			const [urlDraft, setUrlDraft] = useState(config.imageUrl || "");

			useEffect(() => {
				setUrlDraft(config.imageUrl || "");
			}, [config.imageUrl]);

			const handleUpload = useCallback(async (file) => {
				if (!ctrl || !file) return;
				setErrorText("");
				setUploading(true);
				try {
					await ctrl.uploadFile(file);
				} catch (err) {
					setErrorText(String(err?.message ?? err));
				} finally {
					setUploading(false);
				}
			}, [ctrl]);

			const handleDeleteAsset = useCallback(async (e, id) => {
				e.stopPropagation();
				if (!ctrl) return;
				setErrorText("");
				try {
					await ctrl.deleteAsset(id);
				} catch (err) {
					setErrorText(String(err?.message ?? err));
				}
			}, [ctrl]);

			const statusLabel = useMemo(() => {
				if (status === "saving") return pick("保存中…", "Saving…");
				if (status === "saved") return pick("已保存", "Saved");
				if (status === "error") return statusMsg || pick("保存失败", "Save failed");
				return "";
			}, [status, statusMsg]);

			if (!ctrl) {
				return h("div", { className: "dts-panel" },
					h("p", { className: "dts-sub" }, pick("插件尚未就绪，请刷新页面重试。", "Plugin not ready."))
				);
			}

			const bgModes = [
				{ id: "preset", label: pick("主题壁纸", "Theme") },
				{ id: "image", label: pick("图片", "Image") },
				{ id: "gradient", label: pick("渐变", "Gradient") },
				{ id: "solid", label: pick("纯色", "Solid") },
				{ id: "none", label: pick("纯配色", "None") }
			];

			return h("div", { className: "dts-panel" },
				// 顶栏标题 + 总开关
				h("div", { className: "dts-hero-bar" },
					h("div", null,
						h("h2", { className: "dts-heading" }, pick("主题与背景", "Theme & Background")),
						h("p", { className: "dts-sub" }, pick("一键切换配色与壁纸，所有本地图片独立保存在 ~/.dsh/theme-studio/assets/", "Switch themes and wallpapers; local images are stored separately in ~/.dsh/theme-studio/assets/"))
					),
					h("div", { className: "dts-top-actions" },
						statusLabel && h("span", { className: "dts-status", "data-state": status }, statusLabel),
						h("button", {
							type: "button",
							className: "dts-btn",
							onClick: () => ctrl.resetAll()
						}, pick("恢复默认", "Reset")),
						h("button", {
							type: "button",
							role: "switch",
							className: "dts-toggle",
							"aria-checked": config.enabled,
							"aria-label": pick("启用主题与背景", "Enable Theme & Background"),
							onClick: () => ctrl.update({ enabled: !config.enabled }, { immediate: true, syncMode: true })
						}, h("span", { className: "dts-toggle-knob" }))
					)
				),

				// 实时预览
				h(LivePreview, { config }),

				errorText && h("div", { className: "dts-error" }, errorText),

				// 1. 主题预设
				h("section", { className: `dts-card${config.enabled ? "" : " dts-disabled"}` },
					h("div", { className: "dts-section-head" },
						h("h3", { className: "dts-section-title" }, pick("主题预设", "Theme Presets")),
						h("span", { className: "dts-section-hint" }, pick(`${THEME_PRESETS.length} 套内置方案`, `${THEME_PRESETS.length} built-in presets`))
					),
					h("div", { className: "dts-theme-grid" },
						THEME_PRESETS.map((preset) => {
							const active = config.enabled && config.themeId === preset.id;
							const modeLabel = preset.isOfficial
								? pick("原生", "Native")
								: preset.mode === "dark"
									? pick("深色", "Dark")
									: pick("浅色", "Light");
							return h("button", {
								key: preset.id,
								type: "button",
								className: "dts-theme-card",
								"aria-pressed": active,
								onClick: () => ctrl.selectTheme(preset.id),
								title: pick(preset.descZh, preset.descEn)
							},
								h("div", { className: "dts-theme-swatch", style: { backgroundImage: preset.wallpaper } },
									h("div", { className: "dts-swatch-side", style: { background: rgba(preset.sidebarBg, 0.78) } },
										h("span", { className: "dts-swatch-bar", style: { background: rgba(preset.accent, 0.65) } }),
										h("span", { className: "dts-swatch-bar", style: { width: "68%", background: rgba(preset.textTertiary, 0.38) } }),
										h("span", { className: "dts-swatch-bar", style: { width: "54%", background: rgba(preset.textTertiary, 0.28) } })
									),
									h("div", { className: "dts-swatch-main", style: { background: rgba(preset.baseBg, 0.62) } },
										h("span", { className: "dts-swatch-chip", style: { background: rgba(preset.accent, 0.36) } }),
										h("span", { className: "dts-swatch-dot", style: { background: preset.accent } })
									),
									active && h("span", { className: "dts-theme-check", style: { background: config.accentColor || preset.accent } }, "✓")
								),
								h("div", { className: "dts-theme-meta" },
									h("span", { className: "dts-theme-name" }, pick(preset.nameZh, preset.nameEn)),
									h("span", { className: "dts-theme-tag" }, modeLabel)
								)
							);
						})
					)
				),

				// 2. 背景来源
				h("section", { className: `dts-card${config.enabled ? "" : " dts-disabled"}` },
					h("div", { className: "dts-section-head" },
						h("h3", { className: "dts-section-title" }, pick("背景设置", "Background")),
						h("span", { className: "dts-section-hint" }, pick("独立于主题预设自由搭配", "Mix freely with any theme"))
					),
					h("div", { className: "dts-segs", role: "tablist" },
						bgModes.map((m) =>
							h("button", {
								key: m.id,
								type: "button",
								className: "dts-seg",
								"aria-pressed": config.bgMode === m.id,
								onClick: () => ctrl.update({ bgMode: m.id, enabled: true }, { immediate: true })
							}, m.label)
						)
					),

					// 图片模式
					config.bgMode === "image" && h(React.Fragment, null,
						h("div", {
							className: "dts-drop",
							"data-drag": dragOver ? "true" : "false",
							onClick: () => fileRef.current?.click(),
							onDragOver: (e) => { e.preventDefault(); setDragOver(true); },
							onDragLeave: () => setDragOver(false),
							onDrop: (e) => {
								e.preventDefault();
								setDragOver(false);
								const file = e.dataTransfer?.files?.[0];
								if (file) void handleUpload(file);
							}
						},
							h("input", {
								ref: fileRef,
								type: "file",
								accept: "image/png,image/jpeg,image/webp,image/gif,image/avif",
								style: { display: "none" },
								onChange: (e) => {
									const file = e.target.files?.[0];
									e.target.value = "";
									if (file) void handleUpload(file);
								}
							}),
							h("span", { className: "dts-drop-title" }, uploading ? pick("正在上传…", "Uploading…") : pick("点击选择或拖入本地图片", "Click or drop a local image")),
							h("span", { className: "dts-drop-hint" }, pick("支持 PNG / JPG / WebP / GIF / AVIF，最大 12MB，自动存入独立壁纸库", "PNG / JPG / WebP / GIF / AVIF up to 12MB, saved as standalone asset files"))
						),

						h("div", { className: "dts-row" },
							h("span", { className: "dts-label" }, pick("网络图片 URL", "Image URL")),
							h("div", { className: "dts-control" },
								h("input", {
									className: "dts-input",
									type: "url",
									placeholder: "https://example.com/wallpaper.jpg",
									value: urlDraft,
									onChange: (e) => setUrlDraft(e.target.value),
									onKeyDown: (e) => {
										if (e.key === "Enter") {
											ctrl.update({ imageUrl: urlDraft.trim(), assetId: "", bgMode: "image" }, { immediate: true });
										}
									}
								}),
								h("button", {
									type: "button",
									className: "dts-btn dts-btn-primary",
									onClick: () => ctrl.update({ imageUrl: urlDraft.trim(), assetId: "", bgMode: "image" }, { immediate: true })
								}, pick("应用", "Apply"))
							)
						),

						h("div", { className: "dts-row" },
							h("span", { className: "dts-label" }, pick("填充方式", "Fit Mode")),
							h("div", { className: "dts-segs" },
								[
									{ id: "cover", label: pick("裁切铺满", "Cover") },
									{ id: "contain", label: pick("完整适应", "Contain") },
									{ id: "fill", label: pick("拉伸填满", "Stretch") }
								].map((f) => h("button", {
									key: f.id,
									type: "button",
									className: "dts-seg",
									"aria-pressed": config.bgFit === f.id,
									onClick: () => ctrl.update({ bgFit: f.id }, { immediate: true })
								}, f.label))
							)
						),

						assets.length > 0 && h("div", null,
							h("div", { className: "dts-section-hint", style: { marginBottom: "8px" } }, pick("已保存的本地壁纸", "Saved Wallpapers")),
							h("div", { className: "dts-gallery" },
								assets.map((asset) =>
									h("div", {
										key: asset.id,
										className: "dts-thumb",
										"data-active": config.assetId === asset.id ? "true" : "false",
										title: asset.name,
										onClick: () => ctrl.update({ bgMode: "image", assetId: asset.id, imageUrl: "" }, { immediate: true })
									},
										h("img", { src: asset.url, alt: asset.name, loading: "lazy" }),
										h("button", {
											type: "button",
											className: "dts-thumb-del",
											title: pick("删除此壁纸", "Delete"),
											onClick: (e) => void handleDeleteAsset(e, asset.id)
										}, "×")
									)
								)
							)
						)
					),

					// 自定义渐变模式
					config.bgMode === "gradient" && h(React.Fragment, null,
						h("div", { className: "dts-row" },
							h("span", { className: "dts-label" }, pick("起止颜色", "Colors")),
							h("div", { className: "dts-control" },
								h("input", {
									className: "dts-color-input",
									type: "color",
									value: config.gradientFrom,
									onChange: (e) => ctrl.update({ gradientFrom: e.target.value })
								}),
								h("input", {
									className: "dts-input",
									style: { maxWidth: "110px" },
									value: config.gradientFrom,
									onChange: (e) => ctrl.update({ gradientFrom: e.target.value })
								}),
								h("span", { className: "dts-section-hint" }, "→"),
								h("input", {
									className: "dts-color-input",
									type: "color",
									value: config.gradientTo,
									onChange: (e) => ctrl.update({ gradientTo: e.target.value })
								}),
								h("input", {
									className: "dts-input",
									style: { maxWidth: "110px" },
									value: config.gradientTo,
									onChange: (e) => ctrl.update({ gradientTo: e.target.value })
								})
							)
						),
						h(SliderRow, {
							label: pick("渐变角度", "Angle"),
							value: config.gradientAngle,
							min: 0,
							max: 360,
							step: 5,
							unit: "°",
							onChange: (v) => ctrl.update({ gradientAngle: v })
						}),
						h("div", { className: "dts-swatches" },
							GRADIENT_PRESETS.map((gp) =>
								h("button", {
									key: gp.nameZh,
									type: "button",
									className: "dts-grad-chip",
									onClick: () => ctrl.update({ gradientFrom: gp.from, gradientTo: gp.to, gradientAngle: gp.angle }, { immediate: true })
								},
									h("span", {
										className: "dts-grad-dot",
										style: { background: `linear-gradient(${gp.angle}deg, ${gp.from}, ${gp.to})` }
									}),
									pick(gp.nameZh, gp.nameEn)
								)
							)
						)
					),

					// 纯色模式
					config.bgMode === "solid" && h("div", { className: "dts-row" },
						h("span", { className: "dts-label" }, pick("背景颜色", "Color")),
						h("div", { className: "dts-control" },
							h("input", {
								className: "dts-color-input",
								type: "color",
								value: config.solidColor,
								onChange: (e) => ctrl.update({ solidColor: e.target.value })
							}),
							h("div", { className: "dts-swatches" },
								SOLID_SWATCHES.map((c) =>
									h("button", {
										key: c,
										type: "button",
										className: "dts-swatch-btn",
										style: { background: c },
										"aria-pressed": config.solidColor.toLowerCase() === c.toLowerCase(),
										onClick: () => ctrl.update({ solidColor: c }, { immediate: true })
									})
								)
							)
						)
					)
				),

				// 3. 视觉与配色调校
				h("section", { className: `dts-card${config.enabled ? "" : " dts-disabled"}` },
					h("div", { className: "dts-section-head" },
						h("h3", { className: "dts-section-title" }, pick("质感与配色调校", "Surface & Accent")),
						h("span", { className: "dts-section-hint" }, pick("拖动滑块实时预览", "Live preview as you slide"))
					),
					h(SliderRow, {
						label: pick("内容区透明度", "Canvas Opacity"),
						value: Math.round(config.surfaceOpacity * 100),
						min: 25,
						max: 100,
						step: 1,
						unit: "%",
						onChange: (v) => ctrl.update({ surfaceOpacity: v / 100 })
					}),
					h(SliderRow, {
						label: pick("侧边栏透明度", "Sidebar Opacity"),
						value: Math.round(config.sidebarOpacity * 100),
						min: 25,
						max: 100,
						step: 1,
						unit: "%",
						onChange: (v) => ctrl.update({ sidebarOpacity: v / 100 })
					}),
					h(SliderRow, {
						label: pick("壁纸透明度", "Wallpaper"),
						value: Math.round(config.wallpaperOpacity * 100),
						min: 0,
						max: 100,
						step: 1,
						unit: "%",
						onChange: (v) => ctrl.update({ wallpaperOpacity: v / 100 })
					}),
					h(SliderRow, {
						label: pick("背景模糊", "Blur"),
						value: config.bgBlur,
						min: 0,
						max: 40,
						step: 1,
						unit: "px",
						onChange: (v) => ctrl.update({ bgBlur: v })
					}),
					h(SliderRow, {
						label: pick("遮罩压暗", "Veil Dim"),
						value: Math.round(config.bgDim * 100),
						min: 0,
						max: 85,
						step: 1,
						unit: "%",
						onChange: (v) => ctrl.update({ bgDim: v / 100 })
					}),
					h("div", { className: "dts-row" },
						h("span", { className: "dts-label" }, pick("边框质感", "Borders")),
						h("div", { className: "dts-segs" },
							[
								{ id: "subtle", label: pick("极简", "Subtle") },
								{ id: "glass", label: pick("柔和玻璃", "Glass") },
								{ id: "crisp", label: pick("清晰", "Crisp") }
							].map((b) => h("button", {
								key: b.id,
								type: "button",
								className: "dts-seg",
								"aria-pressed": config.borderStyle === b.id,
								onClick: () => ctrl.update({ borderStyle: b.id }, { immediate: true })
							}, b.label))
						)
					),
					h("div", { className: "dts-row" },
						h("span", { className: "dts-label" }, pick("明暗模式", "Color Mode")),
						h("div", { className: "dts-segs" },
							[
								{ id: "auto", label: pick("跟随主题", "Auto") },
								{ id: "dark", label: pick("深色", "Dark") },
								{ id: "light", label: pick("浅色", "Light") }
							].map((m) => h("button", {
								key: m.id,
								type: "button",
								className: "dts-seg",
								"aria-pressed": config.colorMode === m.id,
								onClick: () => ctrl.update({ colorMode: m.id }, { immediate: true, syncMode: true })
							}, m.label))
						)
					),
					h("div", { className: "dts-row" },
						h("span", { className: "dts-label" }, pick("强调色", "Accent")),
						h("div", { className: "dts-swatches" },
							ACCENT_SWATCHES.map((sw) =>
								h("button", {
									key: sw.value || "auto",
									type: "button",
									className: "dts-swatch-btn",
									title: pick(sw.labelZh, sw.labelEn),
									style: {
										background: sw.value || `conic-gradient(${resolvePreset(config).accent}, #8b5cf6, #10b981, ${resolvePreset(config).accent})`
									},
									"aria-pressed": config.accentColor === sw.value,
									onClick: () => ctrl.update({ accentColor: sw.value }, { immediate: true })
								})
							),
							h("input", {
								className: "dts-color-input",
								type: "color",
								title: pick("自定义强调色", "Custom accent"),
								value: config.accentColor || resolvePreset(config).accent,
								onChange: (e) => ctrl.update({ accentColor: e.target.value })
							})
						)
					)
				)
			);
		}

		/** 需要的服务：slots（独立设置页）、theme（官方主题服务）。 */
		const inject = ["slots", "theme"];

		/**
		 * 客户端插件入口。
		 * @param ctx - 客户端 Cordis 上下文。
		 */
		function apply(ctx) {
			ensureStyleElement(UI_STYLE_ID, UI_CSS);
			const ctrl = createController(ctx);
			activeController = ctrl;

			// 立即应用缓存/默认主题，零闪烁；随后从 Host 同步真实配置与本地壁纸库
			ctrl.applyToDom({ syncMode: false });
			void ctrl.loadFromHost();

			// 监听官方主题切换（比如用户从「通用 → 外观」切换浅色/深色）
			if (typeof ctx.on === "function") {
				ctx.effect(() => ctx.on("theme/change", () => {
					ctrl.applyToDom({ syncMode: false });
				}), "dsh-theme-studio: theme sync");
			}

			// 注册独立的「设置 → 主题与背景」分区
			ctx.effect(
				() => ctx.slots.inject("settings.section", () => ctx.slots.register({
					name: "settings.section",
					id: "theme-studio",
					order: 12,
					label: () => pick("主题与背景", "Theme & Background")
				}, SettingsPanel)),
				"dsh-theme-studio: settings section"
			);

			// 卸载/HMR 时完整清理 DOM 与样式
			ctx.effect(() => () => {
				if (activeController === ctrl) activeController = null;
				ctrl.dispose();
				removeStyleElement(UI_STYLE_ID);
			}, "dsh-theme-studio: cleanup");
		}

		exports.apply = apply;
		exports.inject = inject;
		exports.__internals = {
			DEFAULT_CONFIG,
			THEME_PRESETS,
			BG_LAYER_ID,
			UI_STYLE_ID,
			THEME_STYLE_ID,
			normalizeConfig,
			computeBackgroundCss,
			buildThemeTokens,
			buildDynamicCss,
			resolveEffectiveMode,
			createController,
			SettingsPanel
		};
		return module.exports;
	}
});
