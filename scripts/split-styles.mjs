import fs from "node:fs";
import path from "node:path";
import postcss from "postcss";

const rootDir = path.resolve(import.meta.dirname, "..");
const basePath = path.join(rootDir, "styles/base.css");
const css = fs.readFileSync(basePath, "utf8");
const ast = postcss.parse(css);

const shared = [];
const workbench = [];
const zhiku = [];

// Deduplicate exact same @keyframes (keep last) and exact identical consecutive/duplicate rules
const lastKfIndex = new Map();
ast.nodes.forEach((node, idx) => {
  if (node.type === "atrule" && node.name === "keyframes") {
    lastKfIndex.set(node.params, idx);
  }
});

function classify(node) {
  if (node.type === "comment") return "drop-if-orphan";
  if (node.type === "atrule") {
    if (node.name === "keyframes") return "shared";
    const text = node.toString();
    if (text.includes(".sb-root") || text.includes(".sb-th-") || text.includes(".sb-modal")) return "zhiku";
    if (text.includes(".istarry-v5-root")) return "workbench";
    return "shared";
  }
  if (node.type === "rule") {
    const sel = node.selector || "";
    if (sel.includes(".sb-root") || sel.includes(".sb-th-") || sel.includes(".sb-modal")) return "zhiku";
    if (sel.includes(".istarry-v5-root")) return "workbench";
    return "shared";
  }
  return "shared";
}

const buckets = { shared, workbench, zhiku };
let pendingComment = null;
let droppedDupes = 0;

const seenExact = { shared: new Set(), workbench: new Set(), zhiku: new Set() };

ast.nodes.forEach((node, idx) => {
  if (node.type === "comment") {
    pendingComment = node.toString();
    return;
  }
  if (node.type === "atrule" && node.name === "keyframes" && lastKfIndex.get(node.params) !== idx) {
    droppedDupes++;
    pendingComment = null;
    return;
  }
  if (node.type === "rule" && (!node.nodes || node.nodes.length === 0)) {
    droppedDupes++;
    pendingComment = null;
    return;
  }

  const target = classify(node);
  const text = node.toString();
  if (node.type === "rule" && seenExact[target].has(text)) {
    droppedDupes++;
    pendingComment = null;
    return;
  }
  if (node.type === "rule") seenExact[target].add(text);

  if (pendingComment) {
    buckets[target].push(pendingComment);
    pendingComment = null;
  }
  buckets[target].push(text);
});

const header = (title) => `/* ==================== ${title} ==================== */\n`;
fs.writeFileSync(path.join(rootDir, "styles/shared.css"), header("全局令牌 / 动画 / 公共弹窗样式") + shared.join("\n") + "\n");
fs.writeFileSync(path.join(rootDir, "styles/workbench.css"), header("心流工作台样式 (.istarry-v5-root)") + workbench.join("\n") + "\n");
fs.writeFileSync(path.join(rootDir, "styles/zhiku.css"), header("智慧书房 & 智囊团样式 (.sb-root)") + zhiku.join("\n") + "\n");

console.log({
  sharedLines: shared.join("\n").split("\n").length,
  workbenchLines: workbench.join("\n").split("\n").length,
  zhikuLines: zhiku.join("\n").split("\n").length,
  droppedDupes,
});
