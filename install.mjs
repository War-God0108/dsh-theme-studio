#!/usr/bin/env node
/**
 * dsh-theme-studio 安装 / 卸载脚本（幂等、可重复执行、自动备份）。
 *
 * 用法：
 *   node install.mjs                     # 默认安装到 desktop profile
 *   node install.mjs --profile web       # 安装到 web profile
 *   node install.mjs --dry-run           # 预览操作，不写入文件
 *   node install.mjs --uninstall         # 移除挂载项与插件目录
 *   node install.mjs --dsh-home <path>   # 指定自定义 DSH_HOME（测试用）
 */

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PKG_NAME = "dsh-theme-studio";
const ENTRY_ID = "theme-studio";
const SELF_DIR = dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
	const opts = {
		profile: process.env.DSH_PROFILE || "desktop",
		dshHome: process.env.DSH_HOME || join(homedir(), ".dsh"),
		dryRun: false,
		uninstall: false
	};
	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i];
		if (arg === "--dry-run") opts.dryRun = true;
		else if (arg === "--uninstall") opts.uninstall = true;
		else if (arg === "--profile" && argv[i + 1]) opts.profile = argv[++i];
		else if (arg === "--dsh-home" && argv[i + 1]) opts.dshHome = resolve(argv[++i]);
	}
	return opts;
}

/** 检测 cordis.patch.yml 中是否已挂载本插件的 insert 条目。 */
function hasInsertEntry(text) {
	const lines = text.split(/\r?\n/);
	for (let i = 0; i < lines.length; i++) {
		if (!/^\s*-\s*insert:\s*$/.test(lines[i])) continue;
		for (let j = i + 1; j < lines.length; j++) {
			const line = lines[j];
			if (line.trim() === "" || line.trim().startsWith("#")) continue;
			if (/^-\s/.test(line)) break;
			if (line.includes(`id: ${ENTRY_ID}`) && lines.slice(j, j + 4).some((l) => l.includes(PKG_NAME))) {
				return true;
			}
		}
	}
	return false;
}

/** 追加 insert 挂载条目（保留原文件内容，不重新序列化 YAML）。 */
function appendInsertEntry(text) {
	const eol = text.includes("\r\n") ? "\r\n" : "\n";
	const block = [
		`- insert:`,
		`    - id: ${ENTRY_ID}`,
		`      name: ${PKG_NAME}`
	].join(eol);
	const trimmed = text.trimEnd();
	if (trimmed === "" || trimmed === "[]") return `${block}${eol}`;
	return `${trimmed}${eol}${block}${eol}`;
}

/** 移除 insert 挂载条目（仅删本插件那一段）。 */
function removeInsertEntry(text) {
	const eol = text.includes("\r\n") ? "\r\n" : "\n";
	const lines = text.split(/\r?\n/);
	const out = [];
	for (let i = 0; i < lines.length; i++) {
		if (/^\s*-\s*insert:\s*$/.test(lines[i])) {
			let j = i + 1;
			let blockHasUs = false;
			const sub = [];
			while (j < lines.length && !/^-\s/.test(lines[j])) {
				sub.push(lines[j]);
				if (lines[j].includes(`id: ${ENTRY_ID}`) || lines[j].includes(PKG_NAME)) {
					blockHasUs = true;
				}
				j++;
			}
			// 仅当整个 insert 块只含本插件时整块移除
			const otherEntries = sub.filter((l) => /^\s*-\s*id:\s*/.test(l) && !l.includes(`id: ${ENTRY_ID}`));
			if (blockHasUs && otherEntries.length === 0) {
				i = j - 1;
				continue;
			}
		}
		out.push(lines[i]);
	}
	return out.join(eol).replace(/\n{3,}/g, "\n\n").trimEnd() + eol;
}

function backupFile(filePath, dryRun) {
	if (!existsSync(filePath)) return null;
	const backupPath = `${filePath}.bak-${PKG_NAME}`;
	if (!existsSync(backupPath) && !dryRun) {
		writeFileSync(backupPath, readFileSync(filePath));
	}
	return backupPath;
}

function run() {
	const opts = parseArgs(process.argv.slice(2));
	const targetPkgDir = join(opts.dshHome, "profiles", "node_modules", PKG_NAME);
	const profileDir = join(opts.dshHome, "profiles", opts.profile);
	const patchFile = join(profileDir, "cordis.patch.yml");

	console.log(`[${PKG_NAME}] DSH_HOME = ${opts.dshHome}`);
	console.log(`[${PKG_NAME}] profile  = ${opts.profile}`);
	console.log(`[${PKG_NAME}] target   = ${targetPkgDir}`);
	if (opts.dryRun) console.log(`[${PKG_NAME}] (dry-run 模式，不执行写入)`);

	if (opts.uninstall) {
		if (existsSync(patchFile)) {
			const before = readFileSync(patchFile, "utf8");
			if (hasInsertEntry(before)) {
				backupFile(patchFile, opts.dryRun);
				const after = removeInsertEntry(before);
				if (!opts.dryRun) writeFileSync(patchFile, after, "utf8");
				console.log(`[${PKG_NAME}] 已从 ${patchFile} 移除挂载条目`);
			} else {
				console.log(`[${PKG_NAME}] ${patchFile} 中未发现挂载条目，跳过`);
			}
		}
		if (existsSync(targetPkgDir)) {
			if (!opts.dryRun) rmSync(targetPkgDir, { recursive: true, force: true });
			console.log(`[${PKG_NAME}] 已删除插件目录 ${targetPkgDir}`);
		}
		console.log(`[${PKG_NAME}] 卸载完成（数据目录 ~/.dsh/theme-studio 保留，可按需手动删除）。请重启 DSH 生效。`);
		return;
	}

	// 1. 部署插件文件
	if (!opts.dryRun) {
		rmSync(targetPkgDir, { recursive: true, force: true });
		mkdirSync(targetPkgDir, { recursive: true });
		for (const item of ["package.json", "cordis.patch.yml", "README.md", "lib"]) {
			const src = join(SELF_DIR, item);
			if (existsSync(src)) cpSync(src, join(targetPkgDir, item), { recursive: true });
		}
	}
	console.log(`[${PKG_NAME}] 已部署插件文件到 ${targetPkgDir}`);

	// 2. 在 profile 的 cordis.patch.yml 中幂等追加挂载条目
	if (!opts.dryRun) mkdirSync(profileDir, { recursive: true });
	const existing = existsSync(patchFile) ? readFileSync(patchFile, "utf8") : "";
	if (hasInsertEntry(existing)) {
		console.log(`[${PKG_NAME}] ${patchFile} 已包含挂载条目，跳过`);
	} else {
		backupFile(patchFile, opts.dryRun);
		const next = appendInsertEntry(existing);
		if (!opts.dryRun) writeFileSync(patchFile, next, "utf8");
		console.log(`[${PKG_NAME}] 已在 ${patchFile} 添加挂载条目`);
	}

	console.log(`[${PKG_NAME}] 安装完成！请完全退出并重启 DSH，然后打开「设置 → 主题与背景」。`);
	console.log(`[${PKG_NAME}] 提示：如曾安装旧版 dsh-web-bg 或 dsh-web-bg-2，建议先卸载避免背景层叠加。`);
}

export { appendInsertEntry, hasInsertEntry, removeInsertEntry };

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
	run();
}
