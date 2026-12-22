import fs from "node:fs";
import postcss from "postcss";

const path = new URL("../styles.css", import.meta.url);
const css = fs.readFileSync(path, "utf8");
const marker = "/* 智库模块样式 */";
const position = css.indexOf(marker);
if (position < 0) throw new Error("找不到智库样式分界标记");

const workbench = postcss.parse(css.slice(0, position));
workbench.walkRules(rule => {
  if (rule.parent?.type === "atrule" && /keyframes$/i.test(rule.parent.name)) return;
  rule.selectors = rule.selectors.map(selector => {
    const trimmed = selector.trim();
    if (trimmed.startsWith(".istarry-v5-root")) return trimmed;
    if (/^(?::root|html|body)(?=\b|\[|\.|:|\s|$)/.test(trimmed)) {
      return trimmed.replace(/^(?::root|html|body)/, ".istarry-v5-root");
    }
    return `.istarry-v5-root ${trimmed}`;
  });
});

fs.writeFileSync(path, `${workbench.toString()}\n${css.slice(position)}`);
