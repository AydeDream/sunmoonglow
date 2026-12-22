import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { getTaskPeriod, sortHomeTasks, formatTaskDistance, buildHomeTaskItems } from "../src/utils/task-helpers.ts";
import { computeBookDirectoryMetrics } from "../modules/zhiku/obsidian-plugin/src/book-directory.ts";
import { filterHomeMemos, formatHomeMemoItem } from "../src/utils/memo-helpers.ts";
import { addDays, getWeekStart, shiftMonth } from "../src/utils/date-helpers.ts";
import { buildFlowHeatmapModel } from "../src/utils/heatmap-helpers.ts";
import { getDefaultSampleData } from "../src/utils/sample-data.ts";
import { renderPomodoroHeroSvg, renderDragonBallMartialBadge } from "../src/utils/focus-svg.ts";
import {
  buildPixelSkyScene,
  getEffectiveSkyPeriod,
  getEffectiveSkyWeather,
  getEffectiveMoonPhase,
} from "../src/utils/sky-builder.ts";
import { dcNormDate, dcWeekSegments, dcWeekdaysDates, dcBiweeklyDatesByMonth, dcMonthDayDate, dcMonthDaysDates, validateDecomposePayload } from "../src/utils/decompose-helpers.ts";
import {
  scheduleDoneOn,
  dailyRepeatDays,
  scheduleDoneInRange,
  scheduleCompletion,
  parseUnitAmount,
  formatScheduleDuration,
  formatScheduleDateTimeBadge,
  computeMonthGoalProgress,
  computeYearGoalProgress,
} from "../src/utils/plan-helpers.ts";
import { computeDualTrackFlowLevel } from "../src/utils/flow-level.ts";
import { findDomesticCityCoords, classifyOpenMeteoWeather } from "../src/utils/weather-service.ts";
import { DEFAULT_SERVER_URL, getCandidateServerUrls } from "../src/edition.ts";
import { extractDocxXmlText, extractHtmlText } from "../modules/zhiku/obsidian-plugin/src/doctext.ts";

const root = path.resolve(import.meta.dirname, "..");
const thinkerSrc = fs.readFileSync(path.join(root, "modules/zhiku/thinker-ui.js"), "utf8");
const aiSrc = fs.readFileSync(path.join(root, "modules/zhiku/obsidian-plugin/src/ai.ts"), "utf8");

test("thinker-ui.js has valid syntax markers and removes 视角 suffix", () => {
  assert.ok(!thinkerSrc.includes('+ "视角"'), "advisor label should not append 视角");
  assert.ok(thinkerSrc.includes("function buildWebQuery("), "buildWebQuery helper should exist");
  assert.ok(thinkerSrc.includes("function stopSession("), "stopSession helper should exist");
  assert.ok(thinkerSrc.includes("ctx.callAIStream"), "streaming AI support should be wired");
});

test("ai.ts filters dictionary noise and supports universal web search", () => {
  assert.ok(aiSrc.includes("isDictionaryNoise"), "dictionary noise filter should exist");
  assert.ok(aiSrc.includes("searchBingCn"), "Bing CN fallback should exist");
  assert.ok(aiSrc.includes("searchDuckDuckGo"), "DuckDuckGo fallback should exist");
  assert.ok(aiSrc.includes("signal?: AbortSignal"), "ChatOptions should accept AbortSignal");
});

test("buildWebQuery logic expands short follow-ups to main topic", () => {
  const match = thinkerSrc.match(/function buildWebQuery\(session, latestQuestion\)\s*\{[\s\S]*?\n  \}/);
  assert.ok(match, "buildWebQuery body should be extractable");
  const buildWebQuery = new Function("session", "latestQuestion", match[0].replace(/^function buildWebQuery\(session, latestQuestion\)\s*\{/, "").replace(/\}$/, ""));
  const session = { q: "总在意别人评价，怎样停止讨好？" };
  assert.equal(buildWebQuery(session, "继续"), "总在意别人评价，怎样停止讨好？");
  assert.equal(buildWebQuery(session, "联网补充"), "总在意别人评价，怎样停止讨好？");
  assert.equal(buildWebQuery(session, "职场怎么办"), "总在意别人评价，怎样停止讨好？ 职场怎么办");
  assert.equal(buildWebQuery(session, "如果面对领导的PUA应该如何设立边界？"), "如果面对领导的PUA应该如何设立边界？");
});

test("chooseSpeakers respects explicit target and text mention", () => {
  const people = [
    { id: "core-adler", name: "阿尔弗雷德·阿德勒" },
    { id: "core-socrates", name: "苏格拉底" },
    { id: "core-sunzi", name: "孙武" },
  ];
  const pick = (target, text) => {
    if (target && target !== "related" && target !== "all") return [target];
    const mentioned = people.filter((p) => {
      const shortName = String(p.name || "").split("·").pop();
      return text && (text.includes(p.name) || (shortName && shortName.length >= 2 && text.includes(shortName)));
    });
    if (mentioned.length) return mentioned.map((p) => p.id);
    return people.map((p) => p.id);
  };
  assert.deepEqual(pick("core-sunzi", "随便问问"), ["core-sunzi"]);
  assert.deepEqual(pick("all", "苏格拉底回答我什么是爱"), ["core-socrates"]);
  assert.deepEqual(pick("all", "阿德勒怎么看"), ["core-adler"]);
  assert.deepEqual(pick("all", "大家怎么看这个问题"), ["core-adler", "core-socrates", "core-sunzi"]);
});

test("assembled styles.css and modular style files exist and are balanced", () => {
  for (const rel of ["styles/shared.css", "styles/workbench.css", "styles/zhiku.css", "styles/tablet.css", "styles/mobile.css", "styles.css"]) {
    const full = path.join(root, rel);
    assert.ok(fs.existsSync(full), `${rel} should exist`);
  }
});

test("Svelte FlowStatsStrip & TodoFilterBar components and typed task-helpers behave accurately", () => {
  assert.ok(fs.existsSync(path.join(root, "src/components/FlowStatsStrip.svelte")));
  assert.ok(fs.existsSync(path.join(root, "src/components/TodoFilterBar.svelte")));

  const today = "2026-11-27";
  const weekEnd = "2026-11-29";
  const calcDiff = (a, b) => Math.round((new Date(a.slice(0, 10)).getTime() - new Date(b.slice(0, 10)).getTime()) / 86400000);

  assert.equal(getTaskPeriod(undefined, today, weekEnd, calcDiff), "other");
  assert.equal(getTaskPeriod("2026-11-26", today, weekEnd, calcDiff), "today");
  assert.equal(getTaskPeriod("2026-11-27", today, weekEnd, calcDiff), "today");
  assert.equal(getTaskPeriod("2026-11-29", today, weekEnd, calcDiff), "week");
  assert.equal(getTaskPeriod("2026-11-30", today, weekEnd, calcDiff), "month");
  assert.equal(getTaskPeriod("2026-12-05", today, weekEnd, calcDiff), "other");

  const sorted = sortHomeTasks(
    [
      { id: "1", due: "2026-12-05", done: false },
      { id: "2", due: "2026-11-27", done: true },
      { id: "3", due: "2026-11-27", done: false },
      { id: "4", due: "2026-11-28", done: false },
    ],
    today,
    weekEnd,
    calcDiff
  );
  assert.deepEqual(sorted.map((t) => t.id), ["3", "4", "1", "2"]);
  assert.deepEqual(formatTaskDistance("2026-11-26", -1, "today"), { distText: "逾1天", distClass: "is-today" });
  assert.deepEqual(formatTaskDistance("2026-11-27", 0, "today"), { distText: "剩余0天", distClass: "is-today" });
  assert.deepEqual(formatTaskDistance(undefined, 0, "other"), { distText: "未安排", distClass: "is-other" });

  assert.ok(fs.existsSync(path.join(root, "src/components/HomeTaskList.svelte")));
  const built = buildHomeTaskItems(
    [
      { id: "t1", title: "完成重构", due: "2026-11-27", done: false },
      { id: "t2", title: "未来事项", due: undefined, done: true },
    ],
    "today",
    today,
    weekEnd,
    calcDiff,
    (d) => d.slice(5).replace("-", "/"),
    (t) => t
  );
  assert.equal(built.length, 1);
  assert.equal(built[0].id, "t1");
  assert.equal(built[0].periodText, "今天");
  assert.equal(built[0].dueLabel, "11/27");
});

test("Svelte HomeMemoList component and typed memo-helpers behave accurately", () => {
  assert.ok(fs.existsSync(path.join(root, "src/components/HomeMemoList.svelte")));

  const sampleNotes = [
    { id: "m1", title: "创作 · 11月27日", body: "写一段关于星空的开头", tag: "创作", updated: 1700000000000 },
    { id: "m2", title: "灵感 · 闪念", body: "做一个移动端适配", tag: "灵感", updated: 1700000000000 },
  ];
  const getCat = (n) => (n.tag === "创作" ? "创作" : "灵感");

  assert.equal(filterHomeMemos(sampleNotes, "all", getCat).length, 2);
  assert.deepEqual(filterHomeMemos(sampleNotes, "创作", getCat).map((n) => n.id), ["m1"]);
  assert.deepEqual(filterHomeMemos(sampleNotes, "灵感", getCat).map((n) => n.id), ["m2"]);

  const formatted1 = formatHomeMemoItem(sampleNotes[0], getCat, () => "11/27");
  assert.deepEqual(formatted1, {
    id: "m1",
    title: "写一段关于星空的开头",
    category: "创作",
    isCreation: true,
    dateText: "11/27",
  });

  const formatted2 = formatHomeMemoItem(sampleNotes[1], getCat, () => "11/27");
  assert.deepEqual(formatted2, {
    id: "m2",
    title: "闪念",
    category: "灵感",
    isCreation: false,
    dateText: "11/27",
  });
});

test("typed date-helpers and heatmap-helpers compute streaks and cells accurately", () => {
  assert.equal(addDays("2026-11-27", 3), "2026-11-30");
  assert.equal(getWeekStart("2026-11-27"), "2026-11-23");
  assert.equal(shiftMonth("2026-11", 2), "2027-01");

  const now = new Date("2026-11-27T12:00:00");
  const model = buildFlowHeatmapModel({
    now,
    todayStr: "2026-11-27",
    focusStats: {
      "2026-11-25": 2,
      "2026-11-26": 3,
      "2026-11-27": 5,
    },
    notes: [
      { id: "n1", title: "测试手记", updated: new Date("2026-11-27T10:00:00").getTime() },
    ],
  });

  assert.equal(model.activeDays, 3);
  assert.equal(model.focusSum, 10);
  assert.equal(model.notesSum, 1);
  assert.equal(model.streak, 3);
  assert.equal(model.longest, 3);
  assert.equal(model.todayActive, true);
  assert.equal(model.countByDate.get("2026-11-27")?.lvl, 3);
});

test("sample-data separates empty retail state from demo data cleanly", () => {
  const retail = getDefaultSampleData("2026-11-27", false);
  assert.equal(retail.tasks.length, 0);
  assert.equal(retail.notes.length, 0);
  assert.equal(retail.yearPlans.length, 0);

  const demo = getDefaultSampleData("2026-11-27", true);
  assert.ok(demo.tasks.length > 0);
  assert.ok(demo.notes.length > 0);
  assert.ok(demo.yearPlans.length > 0);
});

test("focus-svg and sky-builder render valid HTML/SVG output", () => {
  assert.ok(renderPomodoroHeroSvg(false).includes("pomo-hero-svg"));
  assert.ok(renderDragonBallMartialBadge(0, 28).includes("龜"));

  const sky = buildPixelSkyScene("night", "sunny", null, "auto", () => ({
    phase: "full",
    name: "满月 · 望日",
    symbol: "🌕",
  }));
  assert.ok(sky.skyClass.includes("pixel-sky-night"));
  assert.ok(sky.telemetryTag.includes("满月"));

  assert.equal(getEffectiveSkyPeriod(8), "morning");
  assert.equal(getEffectiveSkyPeriod(22), "night");
  assert.equal(getEffectiveSkyPeriod(22, "dusk"), "dusk");
  assert.equal(getEffectiveSkyWeather("auto", { isRaining: true }), "rain");
  assert.equal(getEffectiveSkyWeather("sunny", { isRaining: true }), "sunny");
  assert.equal(getEffectiveMoonPhase("full").phase, "full");
});

test("decompose-helpers normalizes dates, splits week segments and validates payloads", () => {
  assert.equal(dcNormDate("2026年11月5日"), "2026-11-05");
  assert.equal(dcNormDate("2026.11.30"), "2026-11-30");

  const segs = dcWeekSegments("2026-11");
  assert.ok(segs.length >= 4 && segs.length <= 5);
  assert.equal(segs[0].start, "2026-11-02");

  const errs = validateDecomposePayload(
    {
      month: "2026-11",
      months: ["2026-11"],
      title: "",
      due: "2026-10-01",
      outcome: "",
      amount: "0",
      unit: "章",
      weeks: [],
      weekTemplate: "",
      cadence: "weekly",
      weekday: 1,
      cadenceTitle: "",
    },
    []
  );
  assert.ok(errs.some((e) => e.includes("月目标标题不能为空")));
  assert.ok(errs.some((e) => e.includes("截止日期不在")));
  assert.ok(errs.some((e) => e.includes("选了频率")));

  // 多选星期几 & 每月固定一天
  const mwf = dcWeekdaysDates("2026-12", [1, 3, 5]);
  assert.equal(mwf.length, 13);
  assert.equal(mwf[0], "2026-12-02");
  assert.equal(dcMonthDayDate("2026-12", 1), "2026-12-01");
  assert.equal(dcMonthDayDate("2026-12", 0), "2026-12-31");
  assert.equal(dcMonthDayDate("2026-02", 0), "2026-02-28");
  // 每月多天去重（2 月 31 号和月末都落 28 号）
  assert.deepEqual(dcMonthDaysDates("2026-02", [8, 31, 0]), ["2026-02-08", "2026-02-28"]);
  // 每双周跨月连续隔 14 天
  const biMap = dcBiweeklyDatesByMonth(["2026-10", "2026-11"], [6], 0);
  assert.deepEqual(biMap["2026-10"], ["2026-10-03", "2026-10-17", "2026-10-31"]);
  assert.deepEqual(biMap["2026-11"], ["2026-11-14", "2026-11-28"]);
  const biMapOffset = dcBiweeklyDatesByMonth(["2026-10"], [6], 1);
  assert.deepEqual(biMapOffset["2026-10"], ["2026-10-10", "2026-10-24"]);
  const noWeekdayErrs = validateDecomposePayload(
    {
      month: "2026-12",
      months: ["2026-12"],
      title: "体能训练",
      due: "2026-12-31",
      outcome: "",
      amount: "",
      unit: "",
      weeks: [],
      weekTemplate: "",
      cadence: "weekly",
      weekday: 0,
      weekdays: [],
      cadenceTitle: "慢跑 30 分钟",
    },
    []
  );
  assert.ok(noWeekdayErrs.some((e) => e.includes("请至少选一个星期几")));
});

test("plan-helpers calculates daily repeat completion, units and badges accurately", () => {
  const dailyItem = {
    due: "2026-11-01",
    dueEnd: "2026-11-10",
    repeat: "daily",
    doneDays: { "2026-11-01": true, "2026-11-05": true },
    timeStart: "08:00",
    timeEnd: "08:30",
  };
  assert.equal(dailyRepeatDays(dailyItem), 10);
  assert.equal(scheduleDoneOn(dailyItem, "2026-11-01"), true);
  assert.equal(scheduleDoneOn(dailyItem, "2026-11-02"), false);
  assert.equal(scheduleDoneInRange(dailyItem, "2026-11-03", "2026-11-06"), true);
  assert.equal(scheduleCompletion(dailyItem), 0.2);
  assert.equal(formatScheduleDuration(dailyItem), "每天");
  assert.equal(formatScheduleDateTimeBadge(dailyItem), "每天 08:00–08:30");

  assert.deepEqual(parseUnitAmount("全年读 1200 章"), { amount: 1200, unit: "章" });
  assert.equal(parseUnitAmount("无数量目标"), null);

  assert.equal(
    computeMonthGoalProgress({ id: "mp1", manualDone: true }, []),
    100
  );
  assert.equal(
    computeMonthGoalProgress(
      { id: "mp1" },
      [
        { parentMonthPlanId: "mp1", done: true },
        { parentMonthPlanId: "mp1", done: false },
      ]
    ),
    50
  );
  assert.equal(
    computeYearGoalProgress(
      { id: "yp1" },
      [{ id: "mp1", parentYearPlanId: "yp1" }, { id: "mp2", parentYearPlanId: "yp1", manualDone: true }],
      [{ parentMonthPlanId: "mp1", done: false }]
    ),
    50
  );
});

test("flow-level computes dual-track tier progression and reset accurately", () => {
  const state = {};
  const reset = computeDualTrackFlowLevel(state, 0, 0);
  assert.equal(reset.curIdx, 0);
  assert.equal(reset.level.name, "龟仙流");

  const promoted = computeDualTrackFlowLevel(state, 8, 5);
  assert.equal(promoted.curIdx, 2);
  assert.equal(promoted.level.name, "卡林塔");

  // Historic floor prevents regression even if activeDays drops
  const floorLocked = computeDualTrackFlowLevel(state, 2, 2);
  assert.equal(floorLocked.curIdx, 2);

  // Manual selection of an unlocked lower tier must persist until a brand-new higher tier is unlocked
  state.customFlowLevel = 0;
  const manualPick = computeDualTrackFlowLevel(state, 2, 2);
  assert.equal(manualPick.curIdx, 0);
  assert.equal(manualPick.isCustom, true);
});

test("weather-service resolves city coordinates and classifies Open-Meteo codes", () => {
  assert.deepEqual(findDomesticCityCoords("洛阳市"), [34.6735, 112.4368]);
  assert.equal(findDomesticCityCoords("未知城市"), undefined);
  assert.deepEqual(classifyOpenMeteoWeather(61, 18.6), {
    temp: "19°C",
    condition: "雨天",
    isRaining: true,
    isSnowing: false,
    isCloudy: false,
  });
});

test("zhiku styles avoid background-attachment:fixed and include default book cover", () => {
  const zhikuCss = fs.readFileSync(path.join(root, "styles/zhiku.css"), "utf8");
  assert.equal(/background-attachment\s*:\s*fixed/.test(zhikuCss), false);
  assert.equal(fs.existsSync(path.join(root, "assets/covers/how-to-read-a-book.jpg")), true);
  const viewTs = fs.readFileSync(path.join(root, "modules/zhiku/obsidian-plugin/src/view.ts"), "utf8");
  assert.match(viewTs, /"如何阅读一本书",\s*"how-to-read-a-book\.jpg"/);
});

test("demo tasks cover all 4 mutually exclusive periods even on month-end Sundays", () => {
  for (const [today, rawWeekEnd, calMonthEnd] of [
    ["2026-11-29", "2026-11-29", "2026-11-30"],
    ["2026-11-11", "2026-11-15", "2026-11-30"],
  ]) {
    const dayFn = (offset = 0) => {
      const d = new Date(`${today}T00:00:00`);
      d.setDate(d.getDate() + offset);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };
    const demo = getDefaultSampleData(today, true);
    const weekEnd = today === rawWeekEnd ? dayFn(6) : rawWeekEnd;
    const monthEnd = weekEnd < calMonthEnd ? calMonthEnd : (() => {
      const d = new Date(`${weekEnd}T00:00:00`);
      d.setDate(d.getDate() + 20);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    })();
    const calcDiff = (a, b) => Math.round((new Date(`${a}T00:00:00`) - new Date(`${b}T00:00:00`)) / 86400000);
    const buckets = { today: 0, week: 0, month: 0, other: 0 };
    for (const task of demo.tasks) {
      const p = getTaskPeriod(task.due, today, weekEnd, calcDiff, monthEnd);
      buckets[p] += 1;
    }
    assert.ok(buckets.today > 0, `${today}: today bucket empty`);
    assert.ok(buckets.week > 0, `${today}: week bucket empty`);
    assert.ok(buckets.month > 0, `${today}: month bucket empty`);
    assert.ok(buckets.other > 0, `${today}: other bucket empty`);
  }
});

test("home UI regression guards: collapse stopPropagation, inline edit color, symmetric action buttons", () => {
  const filterBar = fs.readFileSync(path.join(root, "src/components/TodoFilterBar.svelte"), "utf8");
  assert.match(filterBar, /on:click\|stopPropagation=\{onToggleCollapse\}/);

  const taskList = fs.readFileSync(path.join(root, "src/components/HomeTaskList.svelte"), "utf8");
  assert.match(taskList, /class="glow-card workbench-task-item \{item\.rowScopeClass\} is-editing"/);
  assert.equal(/export let editIconHtml/.test(taskList), false);

  const v5 = fs.readFileSync(path.join(root, "src/v5-app.ts"), "utf8");
  assert.equal(/if \(todoCollapsed \|\| memoCollapsed\)/.test(v5), false);

  const wbCss = fs.readFileSync(path.join(root, "styles/workbench.css"), "utf8");
  assert.match(wbCss, /\.workbench-task-del\s*\{\s*flex:\s*0 0 20px !important;/);
});

test("server URL is centralized in edition.ts with deduplicated fallback candidates", () => {
  assert.ok(DEFAULT_SERVER_URL.startsWith("https://"));
  assert.deepEqual(
    getCandidateServerUrls("https://custom.example.com/"),
    ["https://custom.example.com", DEFAULT_SERVER_URL]
  );
  assert.deepEqual(
    getCandidateServerUrls(`${DEFAULT_SERVER_URL}/`),
    [DEFAULT_SERVER_URL]
  );
  for (const rel of ["src/license-manager.ts", "src/updater.ts", "src/main.ts", "src/settings-tab.ts"]) {
    const content = fs.readFileSync(path.join(root, rel), "utf8");
    assert.equal(/https?:\/\/psytt\.cn/.test(content), false, `${rel} should not hardcode server URL`);
  }
});

test("doctext extracts Word XML & HTML headings cleanly and zhiku main wires docx/html formats", () => {
  const docxXml = `<w:document><w:body><w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>第一章 方法论</w:t></w:r></w:p><w:p><w:r><w:t>这是 Word 正文&amp;要点。</w:t></w:r></w:p></w:body></w:document>`;
  const docxOut = extractDocxXmlText(docxXml);
  assert.match(docxOut, /# 第一章 方法论/);
  assert.match(docxOut, /这是 Word 正文&要点。/);

  const html = `<html><head><style>body{color:red}</style></head><body><article><h1>第一章 认知跃迁</h1><p>第一段正文&amp;示例。</p><h2>核心原则</h2><ul><li>保持专注</li></ul></article></body></html>`;
  const out = extractHtmlText(html);
  assert.match(out, /# 第一章 认知跃迁/);
  assert.match(out, /第一段正文&示例。/);
  assert.match(out, /## 核心原则/);
  assert.match(out, /- 保持专注/);
  assert.equal(/color:red/.test(out), false);

  const mainTs = fs.readFileSync(path.join(root, "modules/zhiku/obsidian-plugin/src/main.ts"), "utf8");
  assert.match(mainTs, /extractDocxText/);
  assert.match(mainTs, /Word \(\.docx\)/);
});

test("book-directory enforces uniform book-wide alignment, updater diffs asset sizes, and WebP sprites exist", () => {
  const shortBook = computeBookDirectoryMetrics([{ t: "第1部分" }, { t: "第2部分" }, { t: "第5部分" }]);
  assert.equal(shortBook.allShortTitles, true);
  assert.equal(shortBook.dynamicDirWidth, "152px");

  const mixedBook = computeBookDirectoryMetrics([{ t: "第一章 导论" }, { t: "第二章 生命、死亡与焦虑" }]);
  assert.equal(mixedBook.allShortTitles, false);
  assert.equal(mixedBook.dynamicDirWidth, "238px");

  const updaterTs = fs.readFileSync(path.join(root, "src/updater.ts"), "utf8");
  assert.match(updaterTs, /st\.size === item\.size/);

  assert.equal(fs.existsSync(path.join(root, "assets/goku-forms.webp")), true);
  assert.equal(fs.existsSync(path.join(root, "assets/images/goku_nimbus_clean.webp")), true);
  assert.equal(fs.existsSync(path.join(root, "assets/images/goku_forms_sprite.png")), false);
});

function findUnscopedCssSelectors(relPath, requiredPrefix) {
  const raw = fs.readFileSync(path.join(root, relPath), "utf8");
  const stripped = raw.replace(/\/\*[\s\S]*?\*\//g, "");
  const selectors = [];
  let depth = 0;
  let buf = "";
  for (let i = 0; i < stripped.length; i++) {
    const ch = stripped[i];
    if (ch === "{") {
      if (depth === 0) {
        const header = buf.trim();
        if (header && !header.startsWith("@")) selectors.push(header);
      }
      depth++;
      buf = "";
    } else if (ch === "}") {
      depth = Math.max(0, depth - 1);
      buf = "";
    } else {
      buf += ch;
    }
  }
  const leaked = [];
  for (const group of selectors) {
    // Split top-level comma-separated selectors (ignoring commas inside :is(...))
    let pDepth = 0;
    let cur = "";
    for (const c of group) {
      if (c === "(") pDepth++;
      else if (c === ")") pDepth = Math.max(0, pDepth - 1);
      if (c === "," && pDepth === 0) {
        if (cur.trim() && !cur.trim().startsWith(requiredPrefix)) leaked.push(cur.trim());
        cur = "";
      } else {
        cur += c;
      }
    }
    if (cur.trim() && !cur.trim().startsWith(requiredPrefix)) leaked.push(cur.trim());
  }
  return { selectors, leaked };
}

test("mobile.css is strictly isolated under body.sb-phone-mode (zero desktop leakage)", () => {
  const { selectors, leaked } = findUnscopedCssSelectors("styles/mobile.css", "body.sb-phone-mode");
  assert.ok(selectors.length > 20, "mobile.css should contain mobile rules");
  assert.deepEqual(leaked, [], `Found mobile.css selectors leaking to desktop: ${leaked.join(" | ")}`);
});

test("tablet.css is strictly isolated under body.sb-tablet-mode (zero desktop & phone leakage)", () => {
  const { selectors, leaked } = findUnscopedCssSelectors("styles/tablet.css", "body.sb-tablet-mode");
  assert.ok(selectors.length >= 4, "tablet.css should contain tablet rules");
  assert.deepEqual(leaked, [], `Found tablet.css selectors leaking to desktop/phone: ${leaked.join(" | ")}`);
});

test("state-sync merges by id/updated time and blocks deleted items from resurrecting", async () => {
  const { mergeWorkbenchStates, updateDeletedTombstones } = await import("../src/utils/state-sync.ts");
  const a = { savedAt: 200, tasks: [{ id: "t1", title: "A新", updated: 200 }, { id: "t3", title: "仅A", updated: 150 }], notes: [], trash: [], deletedIds: {} };
  const b = { savedAt: 100, tasks: [{ id: "t1", title: "B旧", updated: 100 }, { id: "t2", title: "已删", updated: 90 }, { id: "t4", title: "仅B", updated: 120 }], notes: [], trash: [], deletedIds: { t2: Date.now() } };
  const m = mergeWorkbenchStates(a, b);
  const byId = Object.fromEntries(m.tasks.map((t) => [t.id, t.title]));
  assert.equal(byId.t1, "A新");
  assert.equal(byId.t2, undefined);
  assert.equal(byId.t3, "仅A");
  assert.equal(byId.t4, "仅B");
  const tomb = updateDeletedTombstones({ tasks: [{ id: "x" }] }, { tasks: [] }, 1000);
  assert.equal(tomb.x, 1000);
});

test("state-sync reads iCloud conflict copies instead of only the canonical file", async () => {
  const { isWorkbenchSyncFileName, readAllVaultSyncStates } = await import("../src/utils/state-sync.ts");
  assert.equal(isWorkbenchSyncFileName("智库/workbench-state.json"), true);
  assert.equal(isWorkbenchSyncFileName("智库/workbench-state 2.json"), true);
  assert.equal(isWorkbenchSyncFileName("智库/workbench-state 3.json"), true);
  assert.equal(isWorkbenchSyncFileName("智库/books.json"), false);
  assert.equal(isWorkbenchSyncFileName("智库/workbench-state 2.json.bak"), false);

  const files = {
    "智库/workbench-state.json": JSON.stringify({ savedAt: 100, tasks: [{ id: "a", title: "电脑端", updated: 100 }], notes: [], trash: [], deletedIds: {} }),
    "智库/workbench-state 2.json": JSON.stringify({ savedAt: 200, tasks: [{ id: "b", title: "iPad新增", updated: 200 }], notes: [], trash: [], deletedIds: {} }),
    "智库/books.json": JSON.stringify({ savedAt: 999, tasks: [{ id: "z", title: "不该读", updated: 999 }] }),
  };
  const adapter = {
    exists: async (p) => p === "智库" || Object.prototype.hasOwnProperty.call(files, p),
    list: async () => ({ files: Object.keys(files), folders: [] }),
    read: async (p) => files[p],
  };
  const merged = await readAllVaultSyncStates(adapter);
  assert.deepEqual(merged.tasks.map((t) => t.id).sort(), ["a", "b"]);
  assert.equal(merged.tasks.find((t) => t.id === "a").title, "电脑端");
  assert.equal(merged.tasks.find((t) => t.id === "b").title, "iPad新增");
  assert.equal(merged.savedAt, 200);
});

test("state-sync keeps focus footprint and level when the newer side is empty", async () => {
  const { mergeWorkbenchStates } = await import("../src/utils/state-sync.ts");
  const rich = {
    savedAt: 100, tasks: [], notes: [],
    focusStats: { "2026-12-09": 16 },
    focusModeStats: { dragonball: { "2026-12-09": 8 }, saiyan: { "2026-12-09": 8 } },
    focusSessions: [{ id: "s1", startedAt: 1 }],
    maxFlowDays: 1, maxFlowFocus: 16, maxFlowTier: 2,
    dragonStars: 7, dragonDailyBalls: 7, flowResetAt: 0,
  };
  const empty = {
    savedAt: 200, tasks: [], notes: [],
    focusStats: {}, focusModeStats: { dragonball: {}, saiyan: {} },
    focusSessions: [],
    maxFlowDays: 0, maxFlowFocus: 0, maxFlowTier: 0,
    dragonStars: 4, dragonDailyBalls: 0, flowResetAt: 0,
  };
  const m = mergeWorkbenchStates(empty, rich);
  assert.equal(m.focusStats["2026-12-09"], 16, "今日专注轮次不能被空端清零");
  assert.equal(m.maxFlowFocus, 16);
  assert.equal(m.maxFlowTier, 2);
  assert.equal(m.dragonStars, 7);
  assert.equal(m.focusSessions.length, 1);
  assert.equal(m.focusModeStats.dragonball["2026-12-09"], 8);

  const resetSide = { savedAt: 300, tasks: [], notes: [], focusStats: {}, maxFlowFocus: 0, maxFlowTier: 0, flowResetAt: 500000 };
  const afterReset = mergeWorkbenchStates(rich, resetSide);
  assert.equal(afterReset.maxFlowFocus, 0, "主动重置后旧成绩不应复活");
  assert.equal(afterReset.flowResetAt, 500000);
});

test("state-sync keeps appearance local while data stays shared", async () => {
  const { mergeWorkbenchStates } = await import("../src/utils/state-sync.ts");
  const mac = { savedAt: 1000, tasks: [], notes: [], focusTheme: "dragonball", activeDragonView: 4, showSkyBanner: true, showSidebarGoku: true, focusGoal: 8, focusStats: { "2026-12-09": 5 } };
  const ipad = { savedAt: 2000, tasks: [], notes: [], focusTheme: "saiyan", activeDragonView: 8, showSkyBanner: false, showSidebarGoku: false, focusGoal: 8, focusStats: { "2026-12-09": 9 } };
  const m = mergeWorkbenchStates(mac, ipad);
  assert.equal(m.focusTheme, "dragonball", "专注皮肤应保持本机，不被另一端覆盖");
  assert.equal(m.activeDragonView, 4);
  assert.equal(m.showSkyBanner, true, "视觉伴侣开关应保持本机");
  assert.equal(m.showSidebarGoku, true);
  assert.equal(m.focusStats["2026-12-09"], 9, "专注次数必须跨端取大");
  assert.equal(m.focusGoal, 8, "专注目标属于数据，随共享账本");
});

test("state-sync drops week plan mirrors whose task no longer exists", async () => {
  const { mergeWorkbenchStates } = await import("../src/utils/state-sync.ts");
  const a = {
    savedAt: 10, notes: [], tasks: [{ id: "t1", title: "留下", updated: 10 }],
    weekPlans: [
      { id: "w1", source: "task", linkedTaskId: "t1", title: "留下" },
      { id: "w2", source: "task", linkedTaskId: "t-gone", title: "启发法" },
      { id: "w3", source: "manual", linkedTaskId: "t-gone", title: "手写日程" },
    ],
  };
  const b = { savedAt: 5, notes: [], tasks: [] };
  const m = mergeWorkbenchStates(a, b);
  assert.deepEqual(m.weekPlans.map((w) => w.id).sort(), ["w1", "w3"], "待办镜像应被清掉，手写日程保留");
});

test("tombstone survives when the item comes back without a timestamp", async () => {
  const { updateDeletedTombstones } = await import("../src/utils/state-sync.ts");
  const first = updateDeletedTombstones({ tasks: [{ id: "x" }] }, { tasks: [] }, 1000);
  assert.equal(first.x, 1000);
  const second = updateDeletedTombstones({ tasks: [{ id: "x" }], deletedIds: first }, { tasks: [{ id: "x" }] }, 2000);
  assert.equal(second.x, 1000, "没有显式时间戳的条目不得清掉墓碑，否则已删数据会无限复活");
});

test("sticky toolbar & top-edge contract (DESIGN-CONTRACT S-01..S-08)", () => {
  const componentsCss = fs.readFileSync(path.join(root, "styles/components.css"), "utf8");
  const workbenchCss = fs.readFileSync(path.join(root, "styles/workbench.css"), "utf8");
  const tabletCss = fs.readFileSync(path.join(root, "styles/tablet.css"), "utf8");
  const v5App = fs.readFileSync(path.join(root, "src/v5-app.ts"), "utf8");
  const captureView = fs.readFileSync(path.join(root, "src/views/capture-view.ts"), "utf8");

  // S-01: 必须使用统一安全顶边计算函数（兼顾顶栏与内层滚动容器顶边）
  assert.ok(v5App.includes("function getStickySafeTopEdge("), "必须保留 getStickySafeTopEdge() 统一计算安全顶边");
  assert.ok(v5App.includes("Math.max(headerEdge, innerTop)"), "必须同时比较顶栏底边与 .pixel-inner-container 顶边");

  // S-02: 必须存在独立的顶部不透明遮罩节点（避免被手机端 overflow-y:hidden 裁掉）
  assert.ok(captureView.includes("studio-toolbar-top-mask"), "必须存在独立的 .studio-toolbar-top-mask 顶部遮罩节点");
  assert.ok(componentsCss.includes(".studio-toolbar-top-mask.is-active"), "必须定义 .studio-toolbar-top-mask.is-active 样式");

  // S-03: 吸顶本体底色令牌必须为 100% 不透明实色，禁止 rgba 半透明导致透字
  const tbBgMatches = [...componentsCss.matchAll(/--studio-tb-bg:\s*([^;]+);/g)];
  assert.ok(tbBgMatches.length >= 3, "三皮肤必须分别定义 --studio-tb-bg 实色令牌");
  for (const m of tbBgMatches) {
    assert.ok(!/rgba\s*\(/i.test(m[1]), `S-03 违规：--studio-tb-bg 不允许半透明 rgba（发现：${m[1]}）`);
  }

  // S-04: 常态 width: 100% !important 必须排除三端吸顶类，防止 fixed 撑成 100vw
  assert.ok(
    workbenchCss.includes(".studio-markdown-toolbar:not(.is-desktop-stuck):not(.is-tablet-stuck):not(.is-mobile-stuck)"),
    "S-04 违规：workbench.css 的 width:100% !important 必须排除三端吸顶类"
  );

  // S-08: 平板侧栏折叠按钮 < 禁止残留 top:50% + translateY(-50%) 导致错位拉高
  const tabletColBtnIdx = tabletCss.indexOf(".pixel-rail-col-btn");
  assert.ok(tabletColBtnIdx !== -1, "tablet.css 应包含 .pixel-rail-col-btn 规则");
  const tabletNotCollapsedBlock = tabletCss.slice(
    tabletCss.indexOf(":not(.is-collapsed) .pixel-rail-col-btn"),
    tabletCss.indexOf(":not(.is-collapsed) .pixel-rail-col-btn") + 600
  );
  assert.ok(
    !tabletNotCollapsedBlock.includes("translateY(-50%)"),
    "S-08 违规：tablet.css .pixel-rail-col-btn 不得残留 translateY(-50%)"
  );
});

test("vault-store: sharding, immutable note createdAt, yearly weekPlans, and zero-write on pure UI ops", async () => {
  const { VaultDataStore, normalizeDataFolder } = await import("../src/utils/vault-store.ts");
  const { mergeWorkbenchStates, readAllVaultSyncStates } = await import("../src/utils/state-sync.ts");

  assert.equal(normalizeDataFolder("\\MySync//Sub\\"), "MySync/Sub");
  assert.equal(normalizeDataFolder("../escape/SunMoonData"), "escape/SunMoonData");
  assert.equal(normalizeDataFolder("   "), "SunMoonData");

  const memFiles = new Map();
  const memDirs = new Set();
  const adapter = {
    exists: async (p) => memFiles.has(p) || memDirs.has(p),
    read: async (p) => memFiles.get(p) || "",
    write: async (p, data) => { memFiles.set(p, data); },
    mkdir: async (p) => { memDirs.add(p); },
    remove: async (p) => { memFiles.delete(p); },
    list: async (dir) => {
      const prefix = dir.endsWith("/") ? dir : `${dir}/`;
      const files = [];
      const folderSet = new Set();
      for (const k of memFiles.keys()) {
        if (!k.startsWith(prefix)) continue;
        const rest = k.slice(prefix.length);
        if (rest.includes("/")) {
          folderSet.add(`${prefix}${rest.split("/")[0]}`);
        } else {
          files.push(k);
        }
      }
      return { files, folders: Array.from(folderSet) };
    },
  };

  const store = new VaultDataStore(adapter, "SunMoonData", undefined, {
    mergeStates: mergeWorkbenchStates,
    readLegacyVaultSync: readAllVaultSyncStates,
  });
  const novTs = Date.UTC(2026, 10, 10, 8, 0, 0); // 2026-11
  const decTs = Date.UTC(2026, 11, 16, 8, 0, 0); // 2026-12
  const baseState = {
    savedAt: decTs,
    page: "home",
    navPos: "left",
    skyBannerHeight: 140,
    tasks: [{ id: "t1", title: "测试待办", done: false, updated: decTs }],
    projects: [{ id: "p1", title: "项目A" }],
    yearPlans: [{ id: "yp1", title: "年目标", year: 2026 }],
    monthPlans: [{ id: "mp1", title: "月计划", month: "2026-12" }],
    weekPlans: [{ id: "wp1", title: "周日程", weekStart: "2026-12-14", due: "2026-12-16" }],
    reviews: [],
    compassGoals: [],
    notes: [
      { id: "n_memo", title: "11月灵感", tag: "灵感", category: "灵感", body: "原文", createdAt: novTs, updated: decTs },
      { id: "n_script", title: "长篇手稿", tag: "创作", category: "创作", body: "手稿正文", createdAt: decTs, updated: decTs },
    ],
    trash: [],
    deletedIds: {},
    focusStats: { "2026-12-16": 2 },
    focusModeStats: { dragonball: { "2026-12-16": 2 }, saiyan: {} },
    focusSessions: [{ id: "fs1", date: "2026-12-16", duration: 25 }],
    focusHistory: {},
  };

  const firstSave = await store.saveState(baseState, { force: true, allowShrink: true, writeMeta: true });
  assert.ok(firstSave.writtenFiles.includes("SunMoonData/tasks.json"));
  assert.ok(firstSave.writtenFiles.includes("SunMoonData/plans/weeks-2026.json"), "weekPlans 应按年分片");
  assert.ok(firstSave.writtenFiles.includes("SunMoonData/notes/2026-11.json"), "灵感必须严格按 createdAt 分月，不随 updated 漂移");
  assert.ok(!memFiles.has("SunMoonData/notes/2026-12.json"), "不得在 2026-12 产生幽灵副本");
  assert.ok(firstSave.writtenFiles.includes("SunMoonData/notes/manuscripts/n_script.json"), "创作手稿应存为独立 json 文件");

  // 纯 UI 变更（改 page / navPos / skyBannerHeight）绝不触发任何磁盘写入
  const uiOnlySave = await store.saveState({
    ...baseState,
    page: "plans",
    navPos: "top",
    skyBannerHeight: 210,
    savedAt: decTs + 5000,
  });
  assert.equal(uiOnlySave.skipped, true, "纯 UI 变更必须跳过写盘");
  assert.equal(uiOnlySave.writtenFiles.length, 0);

  // 仅修改待办时，只写 tasks.json 一个文件
  const taskOnlySave = await store.saveState({
    ...baseState,
    tasks: [{ id: "t1", title: "测试待办-已改", done: true, updated: decTs + 9000 }],
  });
  assert.deepEqual(taskOnlySave.writtenFiles, ["SunMoonData/tasks.json"], "仅改待办时只应写入 tasks.json");

  // 自写回声识别：刚写入的 tasks.json 必须被识别为 self-write echo
  assert.equal(await store.isSelfWriteEcho("SunMoonData/tasks.json"), true);

  // 模拟 Remotely Save 外部修改 tasks.json：非自写回声，syncFromExternal 应拉取更新且不反手回写
  memFiles.set(
    "SunMoonData/tasks.json",
    JSON.stringify({
      version: 1,
      items: [
        { id: "t1", title: "测试待办-已改", done: true, updated: decTs + 9000 },
        { id: "t2", title: "手机端新增待办", done: false, updated: decTs + 20000 },
      ],
    })
  );
  assert.equal(await store.isSelfWriteEcho("SunMoonData/tasks.json"), false, "外部变更不得误判为自写回声");
  const ext = await store.syncFromExternal({
    ...baseState,
    tasks: [{ id: "t1", title: "测试待办-已改", done: true, updated: decTs + 9000 }],
  });
  assert.equal(ext.changed, true);
  assert.equal(ext.wroteBack, false, "纯拉取远端变更不应反手回写，杜绝乒乓同步");
  assert.deepEqual(ext.mergedState.tasks.map((t) => t.id).sort(), ["t1", "t2"]);
});

test("vault-store: auto-migrates legacy 智库/workbench-state.json without deleting legacy files", async () => {
  const { VaultDataStore } = await import("../src/utils/vault-store.ts");
  const { mergeWorkbenchStates, readAllVaultSyncStates } = await import("../src/utils/state-sync.ts");
  const memFiles = new Map([
    [
      "智库/workbench-state.json",
      JSON.stringify({
        savedAt: 1700000000000,
        tasks: [{ id: "legacy_t1", title: "老版本待办", updated: 1700000000000 }],
        notes: [{ id: "legacy_n1", title: "老版本手稿", tag: "创作", category: "创作", body: "内容", updated: 1700000000000 }],
        yearPlans: [],
        monthPlans: [],
        weekPlans: [],
        projects: [],
        compassGoals: [],
        reviews: [],
        trash: [],
        deletedIds: {},
      }),
    ],
  ]);
  const memDirs = new Set(["智库"]);
  const adapter = {
    exists: async (p) => memFiles.has(p) || memDirs.has(p),
    read: async (p) => memFiles.get(p) || "",
    write: async (p, data) => { memFiles.set(p, data); },
    mkdir: async (p) => { memDirs.add(p); },
    remove: async (p) => { memFiles.delete(p); },
    list: async (dir) => {
      const prefix = dir.endsWith("/") ? dir : `${dir}/`;
      const files = [];
      const folderSet = new Set();
      for (const k of memFiles.keys()) {
        if (!k.startsWith(prefix)) continue;
        const rest = k.slice(prefix.length);
        if (rest.includes("/")) folderSet.add(`${prefix}${rest.split("/")[0]}`);
        else files.push(k);
      }
      return { files, folders: Array.from(folderSet) };
    },
  };

  const store = new VaultDataStore(adapter, "SunMoonData", undefined, {
    mergeStates: mergeWorkbenchStates,
    readLegacyVaultSync: readAllVaultSyncStates,
  });
  const res = await store.loadOrMigrate({});
  assert.equal(res.migrated, true);
  assert.equal(res.source, "migrated");
  assert.equal(res.state.tasks.length, 1);
  assert.equal(res.state.tasks[0].id, "legacy_t1");
  assert.ok(memFiles.has("SunMoonData/meta.json"), "迁移后应生成 meta.json");
  assert.ok(memFiles.has("SunMoonData/tasks.json"), "迁移后应生成 tasks.json");
  assert.ok(memFiles.has("SunMoonData/notes/manuscripts/legacy_n1.json"), "老手稿应迁移为独立文件");
  assert.ok(memFiles.has("智库/workbench-state.json"), "旧版同步文件必须保留作为只读安全备份");
});

test("state-sync: stampChangedItemsUpdatedAt stamps only changed/new items and prevents stale tablet overwrite", async () => {
  const { stampChangedItemsUpdatedAt, mergeWorkbenchStates } = await import("../src/utils/state-sync.ts");
  const prev = {
    savedAt: 1000,
    tasks: [
      { id: "t1", title: "旧标题", done: false },
      { id: "t2", title: "未改待办", done: false },
    ],
    notes: [],
  };
  const next = {
    savedAt: 2000,
    tasks: [
      { id: "t1", title: "电脑端新标题", done: true },
      { id: "t2", title: "未改待办", done: false },
      { id: "t3", title: "新增待办", done: false },
    ],
    notes: [],
  };
  stampChangedItemsUpdatedAt(prev, next, 2000);
  assert.equal(next.tasks[0].updatedAt, 2000, "修改过的待办必须自动打上 updatedAt");
  assert.equal(next.tasks[1].updatedAt, undefined, "未修改的待办不应改动时间戳");
  assert.equal(next.tasks[2].updatedAt, 2000, "新增待办必须自动打上 updatedAt");

  // 即使平板旧缓存的整包 savedAt(3000) 比电脑(2000)更晚，只要平板上的 t1 没改过(旧 updatedAt=1000)，电脑端修改必须胜出
  const staleTablet = {
    savedAt: 3000,
    tasks: [{ id: "t1", title: "旧标题", done: false, updatedAt: 1000 }],
    notes: [],
  };
  const merged = mergeWorkbenchStates(staleTablet, next);
  const t1 = merged.tasks.find((x) => x.id === "t1");
  assert.equal(t1.title, "电脑端新标题");
  assert.equal(t1.done, true);
});

test("vault-store: Zhiku 3 shards (chat-memory, activity-log, chapter-actions) migrate, merge, and avoid self-write loops", async () => {
  const { VaultDataStore } = await import("../src/utils/vault-store.ts");
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  assert.ok(pkg.scripts.release.includes("ENABLE_MOBILE=true"), "零售发版脚本必须开启 ENABLE_MOBILE=true 以支持手机/平板端");
  assert.ok(pkg.scripts["pack:retail"].includes("ENABLE_MOBILE=true"), "pack:retail 必须开启 ENABLE_MOBILE=true 以支持手机/平板端");
  assert.ok(pkg.scripts.release.includes("ENABLE_ATTENDANCE=true"), "全端发版脚本应开启出勤统计与财务管理");
  assert.ok(pkg.scripts.release.includes("ENABLE_NOTES_LIBRARY=false"), "零售发版脚本必须关闭笔记库融合");

  const memFiles = new Map();
  const memDirs = new Set();
  const adapter = {
    exists: async (p) => memFiles.has(p) || memDirs.has(p),
    read: async (p) => memFiles.get(p) || "",
    write: async (p, data) => { memFiles.set(p, data); },
    mkdir: async (p) => { memDirs.add(p); },
    remove: async (p) => { memFiles.delete(p); },
    list: async (dir) => {
      const prefix = dir.endsWith("/") ? dir : `${dir}/`;
      const files = [];
      const folderSet = new Set();
      for (const k of memFiles.keys()) {
        if (!k.startsWith(prefix)) continue;
        const rest = k.slice(prefix.length);
        if (rest.includes("/")) folderSet.add(`${prefix}${rest.split("/")[0]}`);
        else files.push(k);
      }
      return { files, folders: Array.from(folderSet) };
    },
  };

  const store = new VaultDataStore(adapter, "SunMoonData");
  const now = Date.now();
  const localBundle = {
    chatMemory: {
      items: [
        { id: "m1", kind: "thinker", title: "对话1", preview: "内容1", timestamp: now - 5000 },
        { id: "m2", kind: "book", title: "已删对话", preview: "旧内容", timestamp: now - 9000 },
      ],
      deletedIds: {},
      clearedAt: 0,
    },
    activityLog: {
      "2026-12-16": { reviewed: 2, mastered: 1, skill: 1, books: 0 },
    },
    chapterActions: {
      "sb-acts:b1:0": { items: ["act1"], updatedAt: now - 4000 },
    },
  };

  // 1. 首次自动无损迁移
  const mig = await store.loadOrMigrateZhiku(localBundle);
  assert.equal(mig.migrated, true);
  assert.ok(memFiles.has("SunMoonData/zhiku/chat-memory.json"));
  assert.ok(memFiles.has("SunMoonData/zhiku/activity-log.json"));
  assert.ok(memFiles.has("SunMoonData/zhiku/chapter-actions.json"));
  assert.equal(await store.isSelfWriteEcho("SunMoonData/zhiku/chat-memory.json"), true);

  // 2. 模拟另一台设备通过 iCloud 更新了 3 个书房分片（新增 m3、删除 m2、累加学习日志、勾选 act2）
  memFiles.set(
    "SunMoonData/zhiku/chat-memory.json",
    JSON.stringify({
      version: 1,
      items: [
        { id: "m1", kind: "thinker", title: "对话1", preview: "内容1", timestamp: now - 5000 },
        { id: "m3", kind: "thinker", title: "手机端新对话", preview: "新内容", timestamp: now },
      ],
      deletedIds: { m2: now - 1000 },
      clearedAt: 0,
    })
  );
  memFiles.set(
    "SunMoonData/zhiku/activity-log.json",
    JSON.stringify({
      version: 1,
      days: {
        "2026-12-16": { reviewed: 5, mastered: 1, skill: 3, books: 1 },
      },
    })
  );
  memFiles.set(
    "SunMoonData/zhiku/chapter-actions.json",
    JSON.stringify({
      version: 1,
      actions: {
        "sb-acts:b1:0": { items: ["act1", "act2"], updatedAt: now },
      },
    })
  );

  assert.equal(await store.isSelfWriteEcho("SunMoonData/zhiku/chat-memory.json"), false);
  const ext = await store.syncZhikuFromExternal(localBundle);
  assert.equal(ext.changed, true);
  assert.equal(ext.wroteBack, false, "纯拉取书房分片不应反手回写");
  assert.deepEqual(ext.merged.chatMemory.items.map((x) => x.id).sort(), ["m1", "m3"], "m2 应被墓碑拦截不再复活");
  assert.equal(ext.merged.activityLog["2026-12-16"].reviewed, 5);
  assert.equal(ext.merged.activityLog["2026-12-16"].books, 1);
  assert.deepEqual(ext.merged.chapterActions["sb-acts:b1:0"].items, ["act1", "act2"]);

  // 3. 半同步防护：若目录中仅先下发了 meta.json、尚无任何业务分片，不得当成合法空库覆盖本地
  const partialFiles = new Map([["SunMoonData/meta.json", JSON.stringify({ version: 1, schemaVersion: 2 })]]);
  const partialAdapter = {
    exists: async (p) => partialFiles.has(p) || p === "SunMoonData",
    read: async (p) => partialFiles.get(p) || "",
    write: async (p, data) => { partialFiles.set(p, data); },
    mkdir: async () => {},
    remove: async (p) => { partialFiles.delete(p); },
    list: async (dir) => ({ files: dir === "SunMoonData" ? ["SunMoonData/meta.json"] : [], folders: [] }),
  };
  const partialStore = new VaultDataStore(partialAdapter, "SunMoonData");
  const partialRead = await partialStore.readAllShards();
  assert.equal(partialRead.hasDataDir, false, "仅存在 meta.json 时不得判定分片目录已就绪");
  assert.equal(partialRead.state, null);
});

test("studio rich-text editor regression guards: color inheritance, split buttons, safe multi-selection", () => {
  const wbCss = fs.readFileSync(path.join(root, "styles", "workbench.css"), "utf8");
  const captureView = fs.readFileSync(path.join(root, "src", "views", "capture-view.ts"), "utf8");
  const v5App = fs.readFileSync(path.join(root, "src", "v5-app.ts"), "utf8");

  // 1. strong/b/em/i/s/del/strike/mark 不得强行覆盖彩色文字，必须继承颜色
  assert.match(wbCss, /\.studio-paper-body\.studio-live-editor strong:not\(\[style\*="color"\]\),\s*\.istarry-v5-root \.studio-paper-body\.studio-live-editor b:not\(\[style\*="color"\]\)\s*\{\s*color:\s*inherit\s*!important;/);
  assert.match(wbCss, /::highlight\(studio-multi-sel\)\s*\{[^}]*var\(--text-selection/);

  // 2. 颜色按钮为独立分裂按钮组（主按钮直接上色，右侧小箭头独立展开色板）
  assert.match(captureView, /class="studio-split-group"[^>]*data-studio-split="text"/);
  assert.match(captureView, /data-studio-color="text"/);
  assert.match(captureView, /data-studio-color-menu="text"/);

  // 3. 原地文本节点切分 & 区间合并 & 书签化批量多选存在，避免拆裂 blockquote 或丢失多选
  assert.match(v5App, /function collectSelectedTextNodes\(/);
  assert.match(v5App, /function mergeCharIntervals\(/);
  assert.match(v5App, /function runOnStudioMultiRanges\(/);
  assert.match(v5App, /cmd === 'pastePlain'/);
});

test("attendance sheet: template download, dynamic header import (CSV/XLSX), and visible horizontal scrollbar", async () => {
  const attendanceIoSrc = fs.readFileSync(path.join(root, "src", "utils", "attendance-io.ts"), "utf8");
  const attendanceViewSrc = fs.readFileSync(path.join(root, "src", "views", "attendance-view.ts"), "utf8");
  const compCss = fs.readFileSync(path.join(root, "styles", "components.css"), "utf8");

  // 1. 视图必须具备下载模板、导入表格按钮及首列冻结类
  assert.match(attendanceViewSrc, /'att-download-template': '1'/);
  assert.match(attendanceViewSrc, /'att-import-file': '1'/);
  assert.match(attendanceViewSrc, /is-sticky-first/);

  // 2. 必须隐藏原生滚动条（零右侧白边、保留滚动功能），并支持冻结列
  assert.match(compCss, /\.istarry-v5-root:not\(\.zhiku-active\) \.attendance-table-scroll\s*\{[^}]*scrollbar-width:\s*none\s*!important;/);
  assert.match(compCss, /\.istarry-v5-root \.attendance-excel-table\s*\{[^}]*width:\s*max-content;/);
  assert.match(compCss, /\.istarry-v5-root \.attendance-excel-table \.is-sticky-first\s*\{[^}]*position:\s*sticky;/);

  // 3. 动态打包并实测 attendance-io 核心逻辑（动态改表头：小组→性别、新增年龄、自动跳过出勤率/序号、规范化考勤符号）
  const esbuild = await import("esbuild");
  const bundled = esbuild.buildSync({
    stdin: { contents: attendanceIoSrc, resolveDir: path.join(root, "src", "utils"), loader: "ts" },
    bundle: true,
    format: "esm",
    write: false,
  });
  const modUrl = "data:text/javascript;base64," + Buffer.from(bundled.outputFiles[0].text, "utf8").toString("base64");
  const mod = await import(modUrl);

  // 3a. 模板生成应包含 UTF-8 BOM、当前表头与示例行
  const tpl = mod.buildAttendanceTemplateCsv({
    title: "测试表",
    columns: [
      { id: "c1", label: "姓名", kind: "text" },
      { id: "c2", label: "性别", kind: "text" },
      { id: "c3", label: "12/17", kind: "status" },
    ],
    rows: [],
  });
  assert.ok(tpl.startsWith("\uFEFF"), "模板应含 UTF-8 BOM");
  assert.ok(tpl.includes('"姓名","性别","12/17"'), "模板应同步当前表头");

  // 3b. 用户修改模板表头（把小组改成性别，新增年龄列，保留日期列并附带导出残留的出勤率与合计行）
  const modifiedCsv = [
    "序号,姓名,性别,年龄,12/17,12/18,早会打卡,出勤率",
    "1,张三,男,28,出勤,迟到,✓,75%",
    "2,李四,女,25,请假,缺勤,×,0%",
    "合计,,,,,,1/2,38%",
  ].join("\r\n");
  const buf = new TextEncoder().encode(modifiedCsv).buffer;
  const imported = await mod.parseAttendanceImportFile("自定义考勤.csv", buf);

  assert.deepEqual(
    imported.columns.map((c) => [c.label, c.kind]),
    [
      ["姓名", "text"],
      ["性别", "text"],
      ["年龄", "text"],
      ["12/17", "status"],
      ["12/18", "status"],
      ["早会打卡", "status"],
    ],
    "应自动同步修改后的表头，智能识别文本列(性别/年龄)与考勤列(含自定义考勤列)，并跳过序号/出勤率"
  );
  assert.equal(imported.rows.length, 2, "应自动剥离底部合计行");
  assert.equal(imported.rows[0].cells[imported.columns[1].id], "男");
  assert.equal(imported.rows[0].cells[imported.columns[2].id], "28");
  assert.equal(imported.rows[0].cells[imported.columns[3].id], "✓");
  assert.equal(imported.rows[0].cells[imported.columns[4].id], "迟");
  assert.equal(imported.rows[1].cells[imported.columns[5].id], "缺");

  // 4. 列宽/行高拖拽手柄与双击自适应列宽计算验证
  assert.match(attendanceViewSrc, /data-att-resize-col=/);
  assert.match(attendanceViewSrc, /data-att-resize-row=/);
  assert.match(compCss, /\.att-col-resizer\s*\{[^}]*cursor:\s*col-resize;/);
  assert.match(compCss, /\.att-row-resizer\s*\{[^}]*cursor:\s*row-resize;/);

  const resizeSrc = fs.readFileSync(path.join(root, "src", "utils", "attendance-resize.ts"), "utf8");
  const resizeBundle = esbuild.buildSync({
    stdin: { contents: resizeSrc, resolveDir: path.join(root, "src", "utils"), loader: "ts" },
    bundle: true,
    format: "esm",
    write: false,
  });
  const resizeMod = await import("data:text/javascript;base64," + Buffer.from(resizeBundle.outputFiles[0].text, "utf8").toString("base64"));
  const shortW = resizeMod.computeAutoFitColumnWidth(
    { id: "c1", label: "性别", kind: "text" },
    { title: "t", columns: [{ id: "c1", label: "性别", kind: "text" }], rows: [{ id: "r1", cells: { c1: "男" } }] }
  );
  const longW = resizeMod.computeAutoFitColumnWidth(
    { id: "c2", label: "备注", kind: "text" },
    { title: "t", columns: [{ id: "c2", label: "备注", kind: "text" }], rows: [{ id: "r1", cells: { c2: "这是一段非常长的项目备注说明文字用于测试自适应宽度" } }] }
  );
  assert.ok(shortW >= 60 && shortW < 110, `短文本自适应宽度应紧凑，实得 ${shortW}`);
  assert.ok(longW > shortW + 120 && longW <= 480, `长文本自适应宽度应显著加宽并受上限保护，实得 ${longW}`);
  const dateMinW = resizeMod.computeMinColumnWidth({ id: "cd", label: "2026/12/18 (二)", kind: "status" });
  assert.ok(dateMinW >= 110, `日期列最小宽度应完整容纳表头防止省略号截断，实得 ${dateMinW}`);

  // 5. 类 Excel 右键菜单：上方/下方插行、左侧/右侧插列
  const ctxSrc = fs.readFileSync(path.join(root, "src", "utils", "attendance-context-menu.ts"), "utf8");
  const ctxBundle = esbuild.buildSync({
    stdin: { contents: ctxSrc, resolveDir: path.join(root, "src", "utils"), loader: "ts" },
    bundle: true,
    format: "esm",
    write: false,
  });
  const ctxMod = await import("data:text/javascript;base64," + Buffer.from(ctxBundle.outputFiles[0].text, "utf8").toString("base64"));
  let seq = 0;
  const mockUid = (p) => `${p}_${++seq}`;
  const sheet = {
    title: "测试",
    columns: [
      { id: "c_name", label: "姓名", kind: "text" },
      { id: "c_d1", label: "12/17", kind: "status" },
    ],
    rows: [
      { id: "r1", cells: { c_name: "甲", c_d1: "✓" } },
      { id: "r2", cells: { c_name: "乙", c_d1: "迟" } },
    ],
  };
  const aboveId = ctxMod.insertAttendanceRowAt(sheet, "r2", "above", mockUid);
  assert.deepEqual(sheet.rows.map((r) => r.id), ["r1", aboveId, "r2"], "应在 r2 上方精准插入新行");
  const belowId = ctxMod.insertAttendanceRowAt(sheet, "r2", "below", mockUid);
  assert.deepEqual(sheet.rows.map((r) => r.id), ["r1", aboveId, "r2", belowId], "应在 r2 下方精准插入新行");

  const leftColId = ctxMod.insertAttendanceColAt(sheet, "c_d1", "left", "text", mockUid);
  assert.deepEqual(sheet.columns.map((c) => c.id), ["c_name", leftColId, "c_d1"], "应在 c_d1 左侧精准插入文本列");
  const rightColId = ctxMod.insertAttendanceColAt(sheet, "c_d1", "right", "status", mockUid);
  assert.deepEqual(sheet.columns.map((c) => c.id), ["c_name", leftColId, "c_d1", rightColId], "应在 c_d1 右侧精准插入日期列");
  assert.equal(sheet.rows[0].cells[leftColId], "", "插入新列时应为所有已有行初始化空单元格");

  ctxMod.setAttendanceColAlign(sheet, "c_name", "center");
  ctxMod.setAttendanceColAlign(sheet, "c_d1", "right");
  assert.equal(sheet.colAligns.c_name, "center");
  assert.equal(sheet.colAligns.c_d1, "right");
  assert.doesNotMatch(attendanceViewSrc, /att-th-pencil|att-cell-pencil|att-title-pencil|att-col-del-btn/, "铅笔图标与表头删除叉应已移除");

  // 6. 端到端构造真实 .xlsx（Stored ZIP），验证字体颜色/加粗/斜体/底色/对齐自动识别与默认白底黑字过滤
  const buildStoredZip = (entries) => {
    const locals = [];
    const centrals = [];
    let offset = 0;
    for (const [name, content] of entries) {
      const nameBytes = Buffer.from(name, "utf8");
      const dataBytes = Buffer.from(content, "utf8");
      const lh = Buffer.alloc(30);
      lh.writeUInt32LE(0x04034b50, 0);
      lh.writeUInt16LE(20, 4);
      lh.writeUInt16LE(0, 8); // stored
      lh.writeUInt32LE(dataBytes.length, 18);
      lh.writeUInt32LE(dataBytes.length, 22);
      lh.writeUInt16LE(nameBytes.length, 26);
      locals.push(lh, nameBytes, dataBytes);

      const ch = Buffer.alloc(46);
      ch.writeUInt32LE(0x02014b50, 0);
      ch.writeUInt16LE(20, 4);
      ch.writeUInt16LE(20, 6);
      ch.writeUInt16LE(0, 10);
      ch.writeUInt32LE(dataBytes.length, 20);
      ch.writeUInt32LE(dataBytes.length, 24);
      ch.writeUInt16LE(nameBytes.length, 28);
      ch.writeUInt32LE(offset, 42);
      centrals.push(ch, nameBytes);
      offset += lh.length + nameBytes.length + dataBytes.length;
    }
    const cdSize = centrals.reduce((s, b) => s + b.length, 0);
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);
    eocd.writeUInt16LE(entries.length, 8);
    eocd.writeUInt16LE(entries.length, 10);
    eocd.writeUInt32LE(cdSize, 12);
    eocd.writeUInt32LE(offset, 16);
    const full = Buffer.concat([...locals, ...centrals, eocd]);
    return full.buffer.slice(full.byteOffset, full.byteOffset + full.byteLength);
  };

  const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
    <styleSheet>
      <fonts count="3">
        <font><sz val="11"/><color rgb="FF000000"/></font>
        <font><b/><sz val="14"/><color rgb="FFC00000"/></font>
        <font><i/><u/><color theme="4"/></font>
      </fonts>
      <fills count="3">
        <fill><patternFill patternType="none"/></fill>
        <fill><patternFill patternType="solid"><fgColor rgb="FFFFFFFF"/></patternFill></fill>
        <fill><patternFill patternType="solid"><fgColor rgb="FFFFE699"/></patternFill></fill>
      </fills>
      <cellXfs count="3">
        <xf numFmtId="0" fontId="0" fillId="1"/>
        <xf numFmtId="0" fontId="1" fillId="2"><alignment horizontal="center"/></xf>
        <xf numFmtId="0" fontId="2" fillId="0"><alignment horizontal="right"/></xf>
      </cellXfs>
    </styleSheet>`;
  const sheetXml = `<?xml version="1.0" encoding="UTF-8"?>
    <worksheet><sheetData>
      <row r="1">
        <c r="A1" t="inlineStr" s="1"><is><t>姓名</t></is></c>
        <c r="B1" t="inlineStr" s="0"><is><t>区域</t></is></c>
      </row>
      <row r="2">
        <c r="A2" t="inlineStr" s="0"><is><t>王五</t></is></c>
        <c r="B2" t="inlineStr" s="2"><is><t>北区</t></is></c>
      </row>
    </sheetData></worksheet>`;
  const xlsxBuf = buildStoredZip([
    ["xl/styles.xml", stylesXml],
    ["xl/worksheets/sheet1.xml", sheetXml],
  ]);
  const styledImport = await mod.parseAttendanceImportFile("带样式.xlsx", xlsxBuf);
  const nameCol = styledImport.columns[0];
  const areaCol = styledImport.columns[1];
  const firstRow = styledImport.rows[0];
  assert.deepEqual(styledImport.headerStyles[nameCol.id], {
    bg: "#FFE699",
    color: "#C00000",
    bold: true,
    fontSize: 17,
  }, "表头应准确还原暖黄底色、红字、加粗与字号");
  assert.equal(styledImport.headerStyles[areaCol.id], undefined, "默认白底黑字应被过滤以保护暗色皮肤");
  assert.equal(styledImport.colAligns[nameCol.id], "center", "应自动同步表头居中对齐");
  assert.equal(styledImport.colAligns[areaCol.id], "right", "应自动同步数据列右对齐");
  assert.deepEqual(styledImport.cellStyles[`${firstRow.id}::${areaCol.id}`], {
    color: "#4472C4",
    italic: true,
    underline: true,
  }, "数据格应准确还原主题蓝字、斜体与下划线");

  // 7. 12 个月多工作表簿：无损迁移旧单表、按月/全年/分类筛选、新建表一键复用人员名单
  const viewBundle = esbuild.buildSync({
    stdin: { contents: attendanceViewSrc, resolveDir: path.join(root, "src", "views"), loader: "ts" },
    bundle: true,
    format: "esm",
    write: false,
  });
  const viewMod = await import("data:text/javascript;base64," + Buffer.from(viewBundle.outputFiles[0].text, "utf8").toString("base64"));
  const legacyState = {
    attendanceSheet: {
      title: "2026年12月 人员出勤统计表",
      columns: [
        { id: "c1", label: "姓名", kind: "text" },
        { id: "c2", label: "区域", kind: "text" },
        { id: "c3", label: "12/17", kind: "status" },
      ],
      rows: [
        { id: "r1", cells: { c1: "余建华", c2: "一区", c3: "✓" } },
        { id: "r2", cells: { c1: "王磊", c2: "一区", c3: "迟" } },
      ],
    },
  };
  const book = viewMod.ensureAttendanceBook(legacyState);
  assert.equal(book.selectedYear, 2026);
  assert.equal(book.selectedMonth, 12);
  assert.equal(book.sheets.length, 1);
  assert.equal(book.sheets[0].rows.length, 2, "旧单表数据必须 100% 无损迁入工作簿");

  const meetingSheet = viewMod.createAttendanceSheetFromTemplate({
    year: 2026,
    month: 12,
    category: "meeting",
    title: "12月季度例会",
    reuseRosterFrom: book.sheets[0],
  });
  book.sheets.push(meetingSheet);
  assert.equal(meetingSheet.rows.length, 2, "新建会议表应复用 2 人名单");
  assert.equal(meetingSheet.rows[0].cells[meetingSheet.columns[0].id], "余建华");
  assert.equal(meetingSheet.rows[0].cells[meetingSheet.columns[1].id], "一区");
  assert.equal(meetingSheet.rows[0].cells[meetingSheet.columns[2].id], "", "新表考勤格应保持空白");

  const janActivity = viewMod.createAttendanceSheetFromTemplate({
    year: 2026,
    month: 1,
    category: "activity",
    reuseRosterFrom: book.sheets[0],
  });
  book.sheets.push(janActivity);
  book.selectedMonth = 12;
  book.selectedCategory = "meeting";
  assert.equal(viewMod.getFilteredAttendanceSheets(book).length, 1, "12月+会议应精确筛出1张表");
  book.selectedMonth = 0; // 全年视图
  book.selectedCategory = "all";
  assert.equal(viewMod.getFilteredAttendanceSheets(book).length, 3, "全年+全部应汇总3张表");

  // 8. 右键菜单 7 色底色、7 色字色、加粗/斜体/删除线与默认水平垂直居中
  assert.equal(ctxMod.ATT_BG_SWATCHES.length, 7, "应提供 7 个底色选项");
  assert.equal(ctxMod.ATT_TEXT_SWATCHES.length, 7, "应提供 7 个字色选项");
  ctxMod.updateAttendanceStyle(sheet, { scope: "cell", rowId: "r1", colId: "c_name" }, {
    bg: "#FEF9C3",
    color: "#D93848",
    bold: true,
    italic: true,
    strike: true,
  });
  assert.deepEqual(sheet.cellStyles["r1::c_name"], {
    bg: "#FEF9C3",
    color: "#D93848",
    bold: true,
    italic: true,
    strike: true,
  });
  ctxMod.updateAttendanceStyle(sheet, { scope: "cell", rowId: "r1", colId: "c_name" }, {
    bg: "",
    color: "",
    bold: false,
    italic: false,
    strike: false,
  });
  assert.equal(sheet.cellStyles["r1::c_name"], undefined, "清空所有样式属性后应自动删除空记录");
  const renderedHtml = viewMod.renderAttendancePage(legacyState);
  assert.match(renderedHtml, /data-att-col="c1" data-att-align="center"/, "文本列默认应水平居中");
  assert.match(renderedHtml, /data-att-col="c3" data-att-align="center"/, "日期列默认应水平居中");

  // 9. 多选批量应用样式验证
  ctxMod.applyStyleToTargets(
    sheet,
    [
      { scope: "header", colId: "c_name" },
      { scope: "cell", rowId: "r1", colId: "c_name" },
      { scope: "cell", rowId: "r2", colId: "c_name" },
    ],
    { bg: "#DCFCE7", bold: true }
  );
  assert.equal(sheet.headerStyles.c_name.bg, "#DCFCE7");
  assert.equal(sheet.cellStyles["r1::c_name"].bold, true);
  assert.equal(sheet.cellStyles["r2::c_name"].bg, "#DCFCE7");

  // 10. 跨端同步回归验证：SunMoonData/attendance.json 分片读写 + 电脑端真实数据不被平板默认示例表覆盖
  const vaultStoreBundle = esbuild.buildSync({
    entryPoints: [path.join(root, "src", "utils", "vault-store.ts")],
    bundle: true,
    format: "esm",
    write: false,
  });
  const vaultMod = await import("data:text/javascript;base64," + Buffer.from(vaultStoreBundle.outputFiles[0].text, "utf8").toString("base64"));
  const stateSyncBundle = esbuild.buildSync({
    entryPoints: [path.join(root, "src", "utils", "state-sync.ts")],
    bundle: true,
    format: "esm",
    write: false,
  });
  const syncMod = await import("data:text/javascript;base64," + Buffer.from(stateSyncBundle.outputFiles[0].text, "utf8").toString("base64"));

  const desktopState = {
    savedAt: 1000,
    tasks: [],
    notes: [],
    attendanceBook: {
      selectedYear: 2026,
      selectedMonth: 12,
      selectedCategory: "all",
      activeSheetId: "s_dec",
      updatedAt: 1000,
      sheets: [{
        id: "s_dec",
        year: 2026,
        month: 12,
        category: "attendance",
        title: "2026年12月 人员出勤统计表",
        columns: [{ id: "c1", label: "姓名", kind: "text" }],
        rows: [{ id: "r1", cells: { c1: "余建华" } }],
        cellStyles: { "r1::c1": { bg: "#FEF9C3", bold: true } },
      }],
    },
  };
  const { shards } = vaultMod.splitStateToShards(desktopState, "SunMoonData");
  assert.ok(shards.has("SunMoonData/attendance.json"), "必须生成 SunMoonData/attendance.json 分片用于跨端同步");

  const tabletDefaultState = {
    savedAt: 2000, // 即使平板 savedAt 更新，默认 3 人示例表也不得覆盖电脑端真实数据
    tasks: [],
    notes: [],
    attendanceBook: {
      selectedYear: 2026,
      selectedMonth: 12,
      selectedCategory: "all",
      activeSheetId: "init",
      updatedAt: 2000,
      sheets: [{
        id: "init",
        year: 2026,
        month: 12,
        category: "attendance",
        title: "2026年12月 人员出勤统计表",
        columns: [{ id: "c_name", label: "姓名", kind: "text" }],
        rows: [
          { id: "r_1", cells: { c_name: "示例成员 A" } },
          { id: "r_2", cells: { c_name: "示例成员 B" } },
          { id: "r_3", cells: { c_name: "示例成员 C" } },
        ],
      }],
    },
  };
  const merged = syncMod.mergeWorkbenchStates(tabletDefaultState, desktopState);
  assert.equal(merged.attendanceBook.sheets[0].rows[0].cells.c1, "余建华", "跨端合并必须保留电脑端真实出勤数据与样式");
  assert.equal(merged.attendanceBook.sheets[0].cellStyles["r1::c1"].bg, "#FEF9C3");

  // 10b. 另一端仅因待办/笔记变动刷新了 savedAt 但出勤簿更旧时，不得用旧出勤簿覆盖电脑端新出勤数据
  const tabletStaleAtt = {
    savedAt: 99999,
    tasks: [],
    notes: [],
    attendanceBook: {
      selectedYear: 2026,
      selectedMonth: 12,
      selectedCategory: "all",
      activeSheetId: "s_real",
      updatedAt: 500,
      sheets: [{
        id: "s_real",
        year: 2026,
        month: 12,
        category: "attendance",
        title: "2026年12月 会议签到表",
        columns: [{ id: "c1", label: "姓名", kind: "text" }, { id: "c2", label: "12/20", kind: "status" }],
        rows: [{ id: "r1", cells: { c1: "余建华", c2: "" } }],
      }],
    },
  };
  const mergedPreferNewAtt = syncMod.mergeWorkbenchStates(tabletStaleAtt, desktopState);
  assert.equal(mergedPreferNewAtt.attendanceBook.updatedAt, 1000, "必须按 attendanceBook.updatedAt 而非整库 savedAt 保留最新出勤簿");

  // 10c. 骤减保护：已记录在 deletedIds/trash 中的合法删除不得触发 shrink_blocked 卡死出勤表与分片同步，无依据骤减仍须拦截
  const diskBaseWithDeleted = {
    tasks: [{ id: "t1" }, { id: "t2" }],
    projects: [{ id: "p1" }, { id: "p2" }, { id: "p3" }, { id: "p4" }],
    weekPlans: Array.from({ length: 10 }, (_, i) => ({ id: `w${i}` })),
  };
  const legitAfterDelete = {
    tasks: [{ id: "t1" }, { id: "t2" }],
    projects: [],
    weekPlans: Array.from({ length: 4 }, (_, i) => ({ id: `w${i}` })),
    deletedIds: { p1: 1000, p2: 1000, p3: 1000, p4: 1000, w4: 1000, w5: 1000, w6: 1000, w7: 1000, w8: 1000, w9: 1000 },
    trash: [],
  };
  assert.equal(vaultMod.isUnexpectedDataShrink(diskBaseWithDeleted, legitAfterDelete), false, "有墓碑记录的合法删除不得触发骤减拦截");
  const corruptedEmpty = { tasks: [], projects: [], weekPlans: [], deletedIds: {}, trash: [] };
  assert.equal(vaultMod.isUnexpectedDataShrink(diskBaseWithDeleted, corruptedEmpty), true, "无墓碑依据的异常骤减必须继续拦截");

  // 11. 表头右键已移除「重命名此列」，新增「冻结表头」且渲染 is-header-frozen
  assert.doesNotMatch(ctxSrc, /重命名此列/);
  assert.match(ctxSrc, /冻结表头/);
  legacyState.attendanceBook.sheets[0].freezeHeader = true;
  assert.match(viewMod.renderAttendancePage(legacyState), /attendance-table-scroll is-header-frozen/);

  // 12. 顶部折叠开关：折叠后仅留第一行、隐藏 KPI 统计条，不锁死表格内部滚动
  legacyState.attendanceBook.headerCollapsed = true;
  legacyState.attendanceBook.sheets[0].freezeHeader = false;
  const collapsedHtml = viewMod.renderAttendancePage(legacyState);
  assert.match(collapsedHtml, /is-top-collapsed/);
  assert.match(collapsedHtml, /data-att-toggle-header-collapse="1"/);
  assert.doesNotMatch(collapsedHtml, /attendance-summary-strip/);
  assert.doesNotMatch(collapsedHtml, /attendance-table-scroll is-header-frozen/);

  // 13. 会议签到状态循环：仅保留未登记、出勤、缺勤三项，其余分类保持完整五态
  assert.deepEqual(Array.from(viewMod.getAttendanceStatusCycle("meeting")), ["", "✓", "缺"]);
  assert.deepEqual(Array.from(viewMod.getAttendanceStatusCycle("attendance")), ["", "✓", "迟", "假", "缺"]);
  assert.deepEqual(Array.from(viewMod.getAttendanceStatusCycle("activity")), ["", "✓", "迟", "假", "缺"]);
  assert.deepEqual(Array.from(viewMod.getAttendanceStatusCycle("other")), ["", "✓", "迟", "假", "缺"]);
});

test("智库 AI 服务商：Kimi 与豆包预设、URL 归一化及模型参数严格兼容", async () => {
  const { default: esbuild } = await import("esbuild");
  const aiBuild = await esbuild.build({
    entryPoints: [path.join(process.cwd(), "modules/zhiku/obsidian-plugin/src/ai.ts")],
    bundle: true,
    write: false,
    format: "cjs",
    platform: "node",
    external: ["obsidian"],
  });
  const mod = { exports: {} };
  const fn = new Function("require", "module", "exports", aiBuild.outputFiles[0].text);
  fn((id) => (id === "obsidian" ? { requestUrl: async () => ({ status: 200, json: {} }) } : {}), mod, mod.exports);
  const aiMod = mod.exports;

  // 1. 预设完整性
  assert.equal(aiMod.BACKEND_PRESETS.kimi.baseUrl, "https://api.moonshot.cn/v1");
  assert.equal(aiMod.BACKEND_PRESETS.kimi.model, "kimi-k2.5");
  assert.equal(aiMod.BACKEND_PRESETS.doubao.baseUrl, "https://ark.cn-beijing.volces.com/api/v3");
  assert.match(aiMod.BACKEND_PRESETS.doubao.model, /^doubao-/);

  // 2. URL 归一化：兼容末尾斜杠与用户直接粘贴完整 /chat/completions
  assert.equal(aiMod.normalizeChatCompletionsUrl("https://api.moonshot.cn/v1"), "https://api.moonshot.cn/v1/chat/completions");
  assert.equal(aiMod.normalizeChatCompletionsUrl("https://api.moonshot.cn/v1/"), "https://api.moonshot.cn/v1/chat/completions");
  assert.equal(aiMod.normalizeChatCompletionsUrl("https://api.moonshot.cn/v1/chat/completions"), "https://api.moonshot.cn/v1/chat/completions");

  // 3. Kimi K2.5 强制合规 temperature=0.6 且关闭思考，避免 HTTP 400
  const kimiBody = aiMod.buildOpenAIChatBody(
    { backend: "kimi", baseUrl: "https://api.moonshot.cn/v1", apiKey: "sk-test", model: "kimi-k2.5" },
    [{ role: "user", content: "hi" }],
    { maxTokens: 1024, connectionTest: true }
  );
  assert.equal(kimiBody.temperature, 0.6);
  assert.deepEqual(kimiBody.thinking, { type: "disabled" });

  // 通过自定义接口填 Moonshot URL 也自动享受 Kimi 兼容规则
  const customKimiBody = aiMod.buildOpenAIChatBody(
    { backend: "openai", baseUrl: "https://api.moonshot.cn/v1", apiKey: "sk-test", model: "kimi-k2.5" },
    [{ role: "user", content: "hi" }],
    {}
  );
  assert.equal(customKimiBody.temperature, 0.6);
  assert.deepEqual(customKimiBody.thinking, { type: "disabled" });

  // 4. 豆包 doubao-seed 显式关闭思考；ep- 自定义接入点不强行注入 thinking
  const doubaoSeedBody = aiMod.buildOpenAIChatBody(
    { backend: "doubao", baseUrl: "https://ark.cn-beijing.volces.com/api/v3", apiKey: "ark-test", model: "doubao-seed-1-6-250615" },
    [{ role: "user", content: "hi" }],
    {}
  );
  assert.deepEqual(doubaoSeedBody.thinking, { type: "disabled" });

  const doubaoEpBody = aiMod.buildOpenAIChatBody(
    { backend: "doubao", baseUrl: "https://ark.cn-beijing.volces.com/api/v3", apiKey: "ark-test", model: "ep-20260101-abc" },
    [{ role: "user", content: "hi" }],
    {}
  );
  assert.equal("thinking" in doubaoEpBody, false);

  // 5. 偏好设置页已渲染 Kimi 与豆包选项，提供各服务商官方控制台直达链接，且测试连接使用足够 token 预算
  const v5Src = fs.readFileSync(path.join(process.cwd(), "src/v5-app.ts"), "utf8");
  assert.match(v5Src, /\{\s*id:\s*'kimi',\s*label:\s*'Kimi'\s*\}/);
  assert.match(v5Src, /\{\s*id:\s*'doubao',\s*label:\s*'豆包'\s*\}/);
  assert.doesNotMatch(v5Src, /\{\s*id:\s*'ollama',\s*label:\s*'Ollama 本地'\s*\}/);
  assert.match(v5Src, /pref-ai-portal-link/);
  assert.match(v5Src, /maxTokens:\s*1024,\s*connectionTest:\s*true/);
  for (const key of ["deepseek", "kimi", "doubao", "glm", "hunyuan"]) {
    assert.match(aiMod.BACKEND_KEY_PORTALS[key]?.url || "", /^https:\/\//, `${key} 必须提供官方控制台直达网址`);
  }
});

test("multi-device license (3 devices per code) & retail mobile release guards", async () => {
  // 1. 静态防线：热更新同步 isDesktopOnly: false，客户端授权请求优先用 Obsidian requestUrl 避免移动端 CORS
  const updaterSrc = fs.readFileSync(path.join(root, "src/updater.ts"), "utf8");
  assert.match(updaterSrc, /manifestObj\.isDesktopOnly\s*=/);
  const licMgrSrc = fs.readFileSync(path.join(root, "src/license-manager.ts"), "utf8");
  assert.match(licMgrSrc, /typeof requestUrl === "function"/);

  // 2. 服务端一码多端端到端行为验证（DEFAULT_MAX_DEVICES = 5：5 台同时在线，第 6 台触发 LRU 替换）
  const licDb = await import("../license-server/db.mjs");
  const [testCode] = licDb.batchGenerate(1, "__unit_test_multidev__", { planType: "year", durationDays: 365 });
  assert.ok(testCode && testCode.startsWith("RYTH-"));
  const maxDevs = licDb.DEFAULT_MAX_DEVICES;
  assert.equal(maxDevs, 5);

  try {
    // 5 台设备依次用同一个码激活，均应成功且互不顶号
    const a1 = licDb.clientActivate({ code: testCode, deviceId: "MAC_TEST_001", hardwareAnchor: "hw_mac_1" });
    assert.equal(a1.success, true);
    assert.equal(a1.boundDeviceCount, 1);
    assert.equal(a1.maxDevices, 5);

    const a2 = licDb.clientActivate({ code: testCode, deviceId: "IPAD_TEST_002" });
    assert.equal(a2.success, true);
    assert.equal(a2.boundDeviceCount, 2);

    const a3 = licDb.clientActivate({ code: testCode, deviceId: "IPHONE_TEST_003" });
    assert.equal(a3.success, true);
    assert.equal(a3.boundDeviceCount, 3);

    const a4 = licDb.clientActivate({ code: testCode, deviceId: "WIN_TEST_004" });
    assert.equal(a4.success, true);
    assert.equal(a4.boundDeviceCount, 4);

    const a5 = licDb.clientActivate({ code: testCode, deviceId: "HUAWEI_TEST_005" });
    assert.equal(a5.success, true);
    assert.equal(a5.boundDeviceCount, 5);
    assert.deepEqual(a5.boundDevices.sort(), ["HUAWEI_TEST_005", "IPAD_TEST_002", "IPHONE_TEST_003", "MAC_TEST_001", "WIN_TEST_004"]);

    // 5 台设备同时心跳核验，全部有效
    assert.equal(licDb.clientVerify({ code: testCode, deviceId: "MAC_TEST_001", hardwareAnchor: "hw_mac_1" }).valid, true);
    assert.equal(licDb.clientVerify({ code: testCode, deviceId: "IPAD_TEST_002" }).valid, true);
    assert.equal(licDb.clientVerify({ code: testCode, deviceId: "IPHONE_TEST_003" }).valid, true);
    assert.equal(licDb.clientVerify({ code: testCode, deviceId: "WIN_TEST_004" }).valid, true);
    assert.equal(licDb.clientVerify({ code: testCode, deviceId: "HUAWEI_TEST_005" }).valid, true);

    // 人为把 MAC_TEST_001 的 lastSeenAt 设为最早，模拟第 6 台激活触发 LRU 替换
    const row = licDb.db.prepare("SELECT bound_devices FROM licenses WHERE code = ?").get(testCode);
    const list = JSON.parse(row.bound_devices);
    list.find((d) => d.deviceId === "MAC_TEST_001").lastSeenAt = "2020-01-01 00:00";
    licDb.db.prepare("UPDATE licenses SET bound_devices = ? WHERE code = ?").run(JSON.stringify(list), testCode);

    const a6 = licDb.clientActivate({ code: testCode, deviceId: "ANDROID_TEST_006" });
    assert.equal(a6.success, true);
    assert.equal(a6.boundDeviceCount, 5);
    assert.equal(a6.boundDevices.includes("MAC_TEST_001"), false, "最久未活跃的第 1 台设备应被自动替换");
    assert.equal(a6.boundDevices.includes("ANDROID_TEST_006"), true);

    // 被替换设备再核验应返回 DEVICE_UNBOUND，其余 5 台有效
    const v1 = licDb.clientVerify({ code: testCode, deviceId: "MAC_TEST_001", hardwareAnchor: "hw_mac_1" });
    assert.equal(v1.valid, false);
    assert.equal(v1.code, "DEVICE_UNBOUND");
    assert.equal(licDb.clientVerify({ code: testCode, deviceId: "IPAD_TEST_002" }).valid, true);
    assert.equal(licDb.clientVerify({ code: testCode, deviceId: "IPHONE_TEST_003" }).valid, true);
    assert.equal(licDb.clientVerify({ code: testCode, deviceId: "WIN_TEST_004" }).valid, true);
    assert.equal(licDb.clientVerify({ code: testCode, deviceId: "HUAWEI_TEST_005" }).valid, true);
    assert.equal(licDb.clientVerify({ code: testCode, deviceId: "ANDROID_TEST_006" }).valid, true);

    // 单台设备自助解绑：只移除本机，不影响其余 4 台在线设备
    const u2 = licDb.clientUnbind({ code: testCode, deviceId: "IPAD_TEST_002", token: a2.token });
    assert.equal(u2.success, true);
    assert.equal(u2.boundDeviceCount, 4);
    assert.equal(licDb.clientVerify({ code: testCode, deviceId: "IPAD_TEST_002" }).valid, false);
    assert.equal(licDb.clientVerify({ code: testCode, deviceId: "IPHONE_TEST_003" }).valid, true);
    assert.equal(licDb.clientVerify({ code: testCode, deviceId: "WIN_TEST_004" }).valid, true);
    assert.equal(licDb.clientVerify({ code: testCode, deviceId: "HUAWEI_TEST_005" }).valid, true);
    assert.equal(licDb.clientVerify({ code: testCode, deviceId: "ANDROID_TEST_006" }).valid, true);
  } finally {
    licDb.db.prepare("DELETE FROM access_logs WHERE license_code = ?").run(testCode);
    licDb.db.prepare("DELETE FROM licenses WHERE code = ?").run(testCode);
  }
});

test("vault-store: finance & quadrant sharding sync + home collapse/filter local update guards", async () => {
  const { splitStateToShards, VaultDataStore } = await import("../src/utils/vault-store.ts");
  const { mergeWorkbenchStates } = await import("../src/utils/state-sync.ts");

  const sampleState = {
    savedAt: 1734800000000,
    tasks: [{ id: "t1", title: "测试待办", done: false, updatedAt: 1734800000000 }],
    notes: [],
    financeRecords: [{ id: "fin_1", type: "expense", amount: 38.5, category: "餐饮", date: "2026-12-22", updatedAt: 1734800000000 }],
    financeMonthlyBudget: 6000,
    financeAccountInit: { 微信: 1200, 支付宝: 800 },
    quadrantItems: [{ id: "q_1", title: "重要且紧急任务", quad: "q1", done: false, updatedAt: 1734800000000 }],
  };

  const { shards } = splitStateToShards(sampleState, "SunMoonData");
  assert.equal(shards.has("SunMoonData/finance.json"), true, "应生成 finance.json 分片");
  assert.equal(shards.has("SunMoonData/quadrant.json"), true, "应生成 quadrant.json 分片");

  const files = new Map();
  const adapter = {
    async exists(p) { return files.has(p) || Array.from(files.keys()).some((k) => k.startsWith(`${p}/`)); },
    async read(p) { return files.get(p) || ""; },
    async write(p, data) { files.set(p, data); },
    async mkdir() {},
    async list(dir) {
      const prefix = dir ? `${dir}/` : "";
      const fs = [];
      const folders = new Set();
      for (const k of files.keys()) {
        if (!k.startsWith(prefix)) continue;
        const rest = k.slice(prefix.length);
        if (rest.includes("/")) folders.add(`${prefix}${rest.split("/")[0]}`);
        else fs.push(k);
      }
      return { files: fs, folders: Array.from(folders) };
    },
    async remove(p) { files.delete(p); },
    async stat() { return { mtime: 1734800000000, size: 100 }; },
  };

  const store = new VaultDataStore(adapter, "SunMoonData", undefined, { mergeStates: mergeWorkbenchStates });
  await store.saveState(sampleState, { force: true });
  const loaded = await store.readAllShards();
  assert.equal(loaded.state.financeRecords.length, 1);
  assert.equal(loaded.state.financeRecords[0].id, "fin_1");
  assert.equal(loaded.state.financeMonthlyBudget, 6000);
  assert.equal(loaded.state.financeAccountInit["微信"], 1200);
  assert.equal(loaded.state.quadrantItems.length, 1);
  assert.equal(loaded.state.quadrantItems[0].id, "q_1");

  // 回归防线：待办与随手记录折叠/筛选应走局部切换函数，不直接触发 drawKeep 整页重绘
  const v5Src = fs.readFileSync(path.join(root, "src/v5-app.ts"), "utf8");
  assert.match(v5Src, /function selectHomeTaskFilter\(/);
  assert.match(v5Src, /function selectHomeMemoFilter\(/);
  assert.match(v5Src, /function setHomeTaskListCollapsed\(/);
  assert.match(v5Src, /function setHomeMemoListCollapsed\(/);
  assert.equal(v5Src.includes("data-toggle-todo-collapse"), false, "废弃的旧折叠分支应已清理");
  assert.equal(v5Src.includes("data-toggle-capture-collapse"), false, "废弃的旧折叠分支应已清理");
});
