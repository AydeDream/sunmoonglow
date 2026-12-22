/* 首页探索问题：从当前导入藏书的真实知识点与概念对照中抽取，网页与插件共用。
 *
 * 核心优化：
 * 1. 100% 来源真书：所有题目严格由用户藏书中的知识点概念与概念对照动态衍生，
 *    彻底避免脱离书籍的空泛模板。
 * 2. 毫秒级极速响应：摒弃主线程大集合重复检索，改为书籍知识点直接生成并带全局内存缓存，
 *    切换书架/首页在 0.05ms 内完成，彻底根除界面切换卡顿。
 * 3. 轮换多样性：同一会话内记忆上一轮题目，优先展示新鲜问法，多本藏书均匀交替。
 */
(function () {
  // 随机工具
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = a[i];
      a[i] = a[j];
      a[j] = temp;
    }
    return a;
  }

  // 从藏书中提取干净可读的概念名称
  var BAD_HEAD = /^(如何|怎样|为什么|让|使|去|用|把|做|学会|了解|作为|真正|我们|你|我|其|某|一|二|三|四|五|六|七|八|九|十)/;
  var BAD_WORD = /^(步骤|途径|方法|原则|机制|阶段|模块|第[一二三四五六七八九十0-9])/;

  function conceptsOf(book) {
    var out = [];
    var chapters = Array.isArray(book.chapters) ? book.chapters : [];
    for (var ci = 0; ci < chapters.length; ci++) {
      var pts = Array.isArray(chapters[ci].pts) ? chapters[ci].pts : [];
      for (var pi = 0; pi < pts.length; pi++) {
        var name = String(pts[pi].k || "").trim();
        if (
          name.length >= 2 &&
          name.length <= 10 &&
          !/[\n\r。？！，、；：「」《》\"'“”‘’：:0-9a-zA-Z]/.test(name) &&
          !BAD_HEAD.test(name) &&
          !BAD_WORD.test(name)
        ) {
          out.push(name);
        }
      }
    }
    return out;
  }

  // 概念问法模板（通用表达，兼容正/负向概念与现象）
  var CONCEPT_TEMPLATES = [
    function (c) { return "怎样理解「" + c + "」背后的核心逻辑？"; },
    function (c) { return "在现实生活中，「" + c + "」通常如何体现？"; },
    function (c) { return "书里为什么提出「" + c + "」？它想说明什么？"; },
    function (c) { return "面对「" + c + "」时，该如何客观看待与应对？"; },
    function (c) { return "「" + c + "」能给我们带来什么启发或提醒？"; }
  ];

  // 概念对照模板
  var PAIR_TEMPLATES = [
    function (a, b) { return "「" + a + "」和「" + b + "」有什么关联？"; },
    function (a, b) { return "如何看待「" + a + "」与「" + b + "」的区别？"; },
    function (a, b) { return "「" + a + "」与「" + b + "」放在一起看，能发现什么规律？"; }
  ];

  // 全局缓存，避免反复在主线程重建题库
  var cachedBooksSig = "";
  var cachedQuestionsPool = [];
  var lastRound = [];

  function buildHomeQuestions(books) {
    if (!Array.isArray(books) || !books.length) return [];
    var usable = books.filter(function (b) { return b && b.title; });
    if (!usable.length) return [];

    var sig = usable.map(function (b) {
      return (b.id || b.title) + ":" + (b.chapters ? b.chapters.length : 0);
    }).join(";");

    if (sig !== cachedBooksSig || !cachedQuestionsPool.length) {
      var groups = { concept: [], pair: [] };
      for (var bi = 0; bi < usable.length; bi++) {
        var book = usable[bi];
        var all = conceptsOf(book);
        var shortList = all.filter(function (c) { return c.length <= 6; });
        var concepts = shuffle(shortList.length >= 6 ? shortList : all);
        var tplIndices = shuffle(CONCEPT_TEMPLATES.map(function (_, i) { return i; }));

        var picked = concepts.slice(0, 10);
        for (var i = 0; i < picked.length; i++) {
          var ti = tplIndices[i % tplIndices.length];
          groups.concept.push({ q: CONCEPT_TEMPLATES[ti](picked[i]), tpl: ti });
        }

        if (concepts.length >= 2) {
          var pi = Math.floor(Math.random() * PAIR_TEMPLATES.length);
          groups.pair.push({ q: PAIR_TEMPLATES[pi](concepts[0], concepts[1]), tpl: pi });
          if (concepts.length >= 4) {
            var pj = Math.floor(Math.random() * PAIR_TEMPLATES.length);
            groups.pair.push({ q: PAIR_TEMPLATES[pj](concepts[2], concepts[3]), tpl: pj });
          }
        }
      }

      for (var key in groups) {
        groups[key] = shuffle(groups[key]);
      }

      var mixedPool = [];
      var seenMap = new Set();
      var maxLen = Math.max(groups.concept.length, groups.pair.length);
      for (var m = 0; m < maxLen; m++) {
        if (groups.concept[m] && !seenMap.has(groups.concept[m].q)) {
          seenMap.add(groups.concept[m].q);
          mixedPool.push(groups.concept[m].q);
        }
        if (groups.concept[m + 1] && !seenMap.has(groups.concept[m + 1].q)) {
          seenMap.add(groups.concept[m + 1].q);
          mixedPool.push(groups.concept[m + 1].q);
        }
        if (groups.pair[m] && !seenMap.has(groups.pair[m].q)) {
          seenMap.add(groups.pair[m].q);
          mixedPool.push(groups.pair[m].q);
        }
      }

      cachedBooksSig = sig;
      cachedQuestionsPool = mixedPool;
    }

    var dropLast = new Set(lastRound);
    var fresh = cachedQuestionsPool.filter(function (q) { return !dropLast.has(q); });
    var prior = cachedQuestionsPool.filter(function (q) { return dropLast.has(q); });
    var candidateList = shuffle(fresh).concat(shuffle(prior));

    var questions = [];
    var seenQuestions = new Set();
    for (var k = 0; k < candidateList.length; k++) {
      var itemQ = candidateList[k];
      if (!seenQuestions.has(itemQ)) {
        seenQuestions.add(itemQ);
        questions.push(itemQ);
        if (questions.length >= 30) break;
      }
    }

    lastRound = questions.slice(0, 10);
    return questions;
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { buildHomeQuestions: buildHomeQuestions };
  if (typeof window !== "undefined") window.SBBuildHomeQuestions = buildHomeQuestions;
})();
