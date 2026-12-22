/* 首页短期对话决策。纯逻辑，共供网页与 Obsidian 使用；不访问网络或持久化用户画像。 */
(function () {
  const clean = value => String(value || "").trim();
  const unique = values => [...new Set(values.filter(Boolean))];
  const createState = () => ({ topic: "", facts: [], uncertainties: [], wanted: "", questions: [], discussed: [], direction: "", turns: 0 });

  // 追问沿用本轮已检索的藏书；只有确实换到新话题时才重新检索。
  function isContextualFollowup(input, history = []) {
    if (!history.length) return false;
    const q = clean(input).replace(/\s+/g, "");
    if (!q) return false;
    if (/^(换个(?:问题|话题)|另(?:外|一个)(?:问题|话题)|新问题|不谈(?:这个|刚才)|先不说(?:这个|刚才)|说点别的)/.test(q)) return false;
    if (/^(?:请)?(?:再|在)?(?:丰富|详细|具体|展开|多写|扩充|补充|深入|继续|更详细|多一点|详细一点)|(?:不少于|控制在|大约|约)?\s*\d{2,4}\s*字/.test(q)) return true;
    if (/^(?:那|那么|如果|这|这个|它|他|她)(?:怎么办|为什么|怎么做|然后呢|接下来呢|呢|对吗|是吗)/.test(q)) return true;

    const context = history.slice(-3).map(turn => `${clean(turn.question)} ${clean(turn.answer).slice(0, 1600)}`).join(" ").replace(/\s+/g, "");
    const focus = q.replace(/^(?:那|那么|如果|可是|但是|不过|所以|既然|关于|至于)/, "").replace(/[？?。！!呢吗吧啊呀]+$/g, "");
    const generic = new Set(["什么", "怎么", "如何", "为什么", "可以", "应该", "就是", "这个", "那个", "自己", "我的", "我们", "你说", "问题", "真的", "确实", "不好", "还是", "现在", "今天", "回答", "继续", "详细", "一些", "一点", "情况", "书里", "书中"]);
    const topical = new Set();
    for (const span of focus.match(/[\u3400-\u9fff]{2,}/g) || []) {
      for (let i = 0; i + 2 <= span.length; i++) {
        const term = span.slice(i, i + 2);
        if (!generic.has(term)) topical.add(term);
      }
    }
    if ([...topical].some(term => context.includes(term))) return true;
    return /^(?:这|这个|它|他|她|刚才|上面|前面|那个)/.test(q) && topical.size === 0;
  }

  function planTurn(input, state = createState(), history = []) {
    const q = clean(input);
    const recent = history.slice(-4);
    const explicit = {
      direct: /不要再问|别再问|直接(告诉|说|回答|给)|给我(建议|方案|结论)/.test(q),
      evidence: /原著|书中|书里|依据|出处|引用|哪一章|从.{1,32}(角度|观点)/.test(q),
      knowledge: /^(什么是|何为|解释|介绍|讲讲|如何理解)|是什么意思|概念|理论|原理|的定义|指什么/.test(q),
      compare: /比较|对比|区别|异同|不同(观点|思想|角度)|分别怎么看/.test(q),
      action: /具体(怎么做|步骤|方法|方案)|行动方案|帮我制定|如何执行/.test(q),
      decision: /要不要|该不该|是否应该|利弊|权衡|辞职|选择|决定/.test(q),
      chat: /^(我(很|有点|最近|现在|就是|只是)|最近|唉|哎|其实)/.test(q) || /我想(聊聊|说说)|只是(想聊|想说)/.test(q),
      noAdvice: /不需要建议|不用给.*建议|只是(想聊|想说)|先听我说/.test(q),
      noBooks: /不要.*(书|理论|知识)|先别.*(书|理论|知识)/.test(q)
    };
    const personal = /(?:我|自己).{0,16}(?:为什么|为何|总是|常常|一直|反复|觉得|感觉|否定|怀疑)|(?:为什么|为何).{0,6}我/.test(q);
    const intents = [];
    if (personal) intents.push("personal");
    if (explicit.chat) intents.push("chat");
    if (explicit.knowledge || explicit.evidence) intents.push("knowledge");
    if (explicit.compare) intents.push("compare");
    if (explicit.decision) intents.push("decision");
    if (explicit.action) intents.push("action");
    if (/分析|梳理|理解|怎么看|为什么/.test(q) && !explicit.knowledge) intents.push("explore");
    if (!intents.length) intents.push(recent.length && /^(那|它|这个|还有|为什么|怎么|如果)/.test(q) ? (state.wanted || "explore") : "explore");
    const primary = explicit.direct ? (explicit.decision ? "decision" : explicit.action ? "action" : personal ? "personal" : "explore")
      : personal ? "personal" : explicit.knowledge ? "knowledge" : explicit.compare ? "compare" : explicit.action ? "action"
      : explicit.decision ? "decision" : explicit.chat ? "chat" : intents[0];
    const clear = q.length >= 18 || explicit.direct || explicit.knowledge || explicit.action || explicit.compare;
    const askedRecently = recent.slice(-2).some(turn => /[？?]$/.test(clean(turn.answer)));
    const strategy = explicit.direct ? "direct" : primary === "knowledge" ? "explain"
      : primary === "compare" ? "compare" : primary === "action" ? "plan"
      : primary === "decision" ? (clear ? "analyse" : "clarify")
      : primary === "chat" || primary === "personal" ? (clear || askedRecently ? "listen" : "clarify")
      : clear ? "analyse" : "clarify";
    // 首页默认先查已导入书籍；用户明确拒绝书籍时跳过。
    const knowledge = !explicit.noBooks;
    const methods = !explicit.noAdvice && !explicit.noBooks && (primary === "action" || /书中方法|技能库/.test(q));
    const web = /最新|新闻|联网(查|搜)|搜索(网页|网络)|查(网页|网络)|外部资料/.test(q);
    return { input: q, intents: unique(intents), primary, strategy, knowledge, methods, web,
      direct: explicit.direct, noAdvice: explicit.noAdvice, askOne: strategy === "clarify" && !explicit.direct && !askedRecently,
      state: { ...state, wanted: primary, direction: strategy } };
  }

  function commitTurn(state, plan, answer) {
    const q = plan.input;
    const topic = (plan.direct || /^(那|它|这个|还有|为什么|怎么|如果)/.test(q)) && state.topic ? state.topic : q.slice(0, 90);
    const factual = !plan.direct && (/^(我|我的|自己|又|但是|主要|领导|收入)/.test(q) || /我已经|我在考虑/.test(q));
    const facts = factual && q.length > 5 ? unique([...state.facts, q.slice(0, 180)]).slice(-5) : state.facts;
    const questions = /[？?]|吗|要不要|怎么|为什么|什么/.test(q) ? unique([...state.questions, q.slice(0, 120)]).slice(-5) : state.questions;
    const uncertainties = /不确定|不知道|担心|犹豫|迷茫/.test(q) ? unique([...state.uncertainties, q.slice(0, 120)]).slice(-4) : state.uncertainties;
    return { topic, facts, uncertainties, wanted: plan.primary, questions,
      discussed: unique([...state.discussed, clean(answer).slice(0, 140)]).slice(-5),
      direction: plan.strategy, turns: state.turns + 1 };
  }

  function localReply(plan) {
    if (/决定.{0,10}犹豫|犹豫.{0,10}决定/.test(plan.input)) {
      return "重要决定前犹豫，可能是你同时在权衡失去什么、结果有多不确定，以及能否回头。这不一定说明你不够果断。先分清最担心的具体后果，再看哪些信息可以核实、哪些选择可以先小范围尝试；这样比逼自己立刻下结论更容易看清问题。";
    }
    if (plan.primary === "chat") {
      if (!plan.askOne) return "我在听。你刚补充的信息我会接着考虑；想继续说就继续说，想让我分析时也可以直接告诉我。";
      if (/迷茫/.test(plan.input)) return "听起来你现在还没看清下一步。最近是遇到了什么事，还是这种感觉持续了一段时间？";
      if (/工作.*累|累.*工作/.test(plan.input)) return "听起来这段时间的工作确实消耗你。你愿意说说，最累的是事情太多，还是某件事一直压在心上？";
      return "我在听。你可以接着说说刚才那件事；如果想让我帮你分析，也可以直接告诉我。";
    }
    if (plan.direct && /辞职|收入/.test(plan.input + plan.state.topic)) return "如果收入是主要顾虑，先核算可支撑的月数、下一份工作的把握和当前工作能否调整，再决定离职时间。现在的信息不足以替你判断是否辞职。";
    if (plan.direct || plan.primary === "decision") return "可以先比较现实约束、最坏情况能否承受，以及有没有可逆的过渡选项。当前本地模式无法可靠判断全部背景，我不会替你做决定。";
    if (plan.primary === "knowledge" || plan.primary === "compare") return "当前是本地模式。我能查找已导入书籍中的相关知识，但无法独立生成可靠的完整解释；可打开相关知识点阅读原文，或开启模型服务继续讨论。";
    if (plan.primary === "action") return "当前是本地模式。我可以查找已有方法，但无法只凭这句话制定可靠方案。请补充目标和限制，或开启模型服务继续分析。";
    return "当前没有可用的对话模型，本地模式只能做有限回应。开启已配置的联网对话，或配置本地模型后，可以继续自由交流。";
  }

  function localProductReply(input, books = []) {
    const q = clean(input);
    if (/不联网|离线|关(掉|闭)联网/.test(q) && /能|可以|怎么|用|聊/.test(q)) {
      return "可以离线使用书架、阅读原著、已拆解的知识和能力训练。自由生成新回答需要在插件设置中配置本地模型；关闭联网对话时不会请求云端模型。";
    }
    if (/(已经|不是|有没有).{0,8}(拆|导入).{0,8}(过|书)|拆过了/.test(q)) {
      const count = Array.isArray(books) ? books.length : 0;
      return count
        ? `是的，当前书架已有 ${count} 本书，可以离线查看已生成的拆解资料。拆解完成不等于每句话都有可核对的原著页码；原文定位要看这本书是否保留了可检索的正文。`
        : "当前书架没有可用的书籍记录。若刚完成导入，请回到书架检查拆解是否保存成功。";
    }
    return "";
  }

  // 离线只引用已导入书籍的拆解知识。必须与知识点标题有连续的实词重合，
  // 避免字符检索把无关书籍误当成答案；不推断用户的个人成因。
  function localKnowledgeReply(input, indexed = []) {
    const q = clean(input).replace(/[\s，。？！、；："“”()（）]/g, "");
    const generic = new Set(["什么", "为什么", "如何", "怎么", "问题", "自己", "一个", "重要", "可以", "应该", "感觉", "知道"]);
    const ranked = indexed.map(hit => {
      const title = clean(hit.k);
      if (!title || !clean(hit.d) || !clean(hit.bookTitle)) return null;
      let overlap = 0;
      for (let size = Math.min(6, title.length); size >= 2; size--) {
        for (let i = 0; i + size <= title.length; i++) {
          const part = title.slice(i, i + size);
          if (!generic.has(part) && q.includes(part)) { overlap = size; break; }
        }
        if (overlap) break;
      }
      return overlap >= 3 || (title.length === 2 && q.includes(title)) ? { hit, overlap } : null;
    }).filter(Boolean).sort((a, b) => b.overlap - a.overlap || clean(b.hit.k).length - clean(a.hit.k).length);
    if (!ranked.length) return null;
    const hit = ranked[0].hit;
    const descText = clean(hit.d);
    const descMatch = descText.match(/^[^。！？]*[。！？]?/);
    const description = (descMatch ? descMatch[0] : descText).slice(0, 180);
    if (!description) return null;
    return {
      reply: `你问到的内容，在已导入的《${hit.bookTitle}》拆解资料里有一条相关线索：“${hit.k}”——${description}\n\n这只是书中的一个思考角度，不能据此判断你的具体原因。可以点开下方知识点继续看上下文。`,
      candidates: [hit]
    };
  }

  // 只接受知识点名的连续实词命中；少量同义词用于连接常见个人表达。
  // 描述正文只作展示，不拿零散字词拼出看似相关的书籍结论。
  function matchBookEvidence(input, indexed = [], limit = 3) {
    // 回答篇幅与文风是生成要求，不应影响藏书知识点的相关度。
    const q = clean(input).split(/[，,。；;？！!?]/)
      .filter(part => !/^(?:请)?(?:回答内容|回答|答案).{0,24}(?:丰富|详细|简洁|字数|字左右|格式|语气)|^(?:请)?(?:字数|不少于|不超过|控制在|写.{0,4}字)/.test(part.trim()))
      .join("").replace(/[\s，。？！、；："“”()（）]/g, "");
    const stop = new Set(["什么", "为什么", "如何", "怎么", "自己", "一个", "问题", "觉得", "感觉", "常常", "总是", "可以", "应该", "是否", "书中", "书里", "的定义", "的意义", "的原因", "的影响", "的作用", "的核心"]);
    const aliases = [
      [/否定自己|自我否定|怀疑自己|觉得自己不够好/, ["自卑感", "自我价值", "自我评价", "自尊", "自我批评"]],
      [/讨好别人|讨好他人|讨好人|迎合别人|迎合他人|取悦别人|取悦他人|看人脸色/, ["追求认可导致不自由", "认可欲求使人际关系之卡旁落", "顺从行为", "在意他人评价", "追求认可与优越感", "自己决定自己的价值"]],
      [/认知失调/, ["认知失调"]],
    ];
    const preferredAliases = [
      [/否定自己|自我否定|怀疑自己|觉得自己不够好/, ["自我批判与自我惩罚", "青年的自卑与自我嫌恶", "生活曲线图与恒定自我评价", "自己决定自己的价值"]],
    ];
    const related = aliases.filter(([pattern]) => pattern.test(q)).flatMap(([, words]) => words);
    const preferred = preferredAliases.filter(([pattern]) => pattern.test(q)).flatMap(([, words]) => words);
    const ranked = indexed.map(hit => {
      const title = clean(hit.k);
      if (!title || !clean(hit.d) || !clean(hit.bookTitle)) return null;
      let score = q.includes(title) && title.length >= 2 ? 100 + title.length : 0;
      for (let size = Math.min(6, title.length); size >= 3; size--) {
        for (let i = 0; i + size <= title.length; i++) {
          const part = title.slice(i, i + size);
          if (!stop.has(part) && q.includes(part)) score = Math.max(score, size * 9);
        }
      }
      if (related.some(word => title.includes(word))) score = Math.max(score, 55);
      if (preferred.some(word => title.includes(word))) score = Math.max(score, 75);
      return score >= 36 ? { hit, score } : null;
    }).filter(Boolean).sort((a, b) => b.score - a.score || clean(a.hit.k).length - clean(b.hit.k).length);
    const seen = new Set();
    const floor = ranked.length ? Math.max(36, ranked[0].score - 35) : 36;
    const seenBooks = new Set();
    return ranked.filter(item => {
      if (item.score < floor) return false;
      const key = `${item.hit.bookId || item.hit.bookTitle}:${item.hit.k}`;
      if (seen.has(key)) return false;
      const bookKey = item.hit.bookId || item.hit.bookTitle;
      if (seenBooks.has(bookKey)) return false;
      seen.add(key); seenBooks.add(bookKey); return true;
    }).slice(0, limit).map(item => item.hit);
  }

  function summarizeBookEvidence(plan, hits = []) {
    if (!hits.length || plan.primary !== "personal") return "";
    const angles = hits.slice(0, 2).map(hit => {
      const point = clean(hit.d).split(/[；。！？]/)[0].slice(0, 66);
      return `《${hit.bookTitle}》谈到「${hit.k}」：${point}`;
    }).filter(Boolean);
    return `${angles.join("；")}。这些是书中讨论的一般现象，可以用来对照经历，但不能据此断定你个人的原因。`;
  }

  // 只在拆解知识点保存的原文锚点能精确命中时展示片段，避免错引相似章节。
  function extractOriginalExcerpt(text, anchor, maxChars = 150) {
    const source = clean(anchor);
    if (source.length < 6) return "";
    const full = String(text || "");
    const at = full.indexOf(source);
    if (at < 0) return "";
    const excerpt = full.slice(at, at + maxChars + 24).replace(/\s+/g, " ").trim();
    const tail = excerpt.search(/[。！？]/);
    const end = tail >= 0 ? Math.min(tail + 1, maxChars) : maxChars;
    return excerpt.slice(0, end).trim();
  }

  function promptFor(plan, history, candidates) {
    const prior = history.slice(-10).map(t => `用户：${clean(t.question).slice(0, 500)}\n智库：${clean(t.answer).slice(0, 900)}`).join("\n\n");
    const typeRule = plan.primary === "knowledge" ? "这是概念问题：先用一句话定义，再讲关键机制和一个具体例子，最后澄清常见误解。" : plan.primary === "personal" ? "这是个人经历或感受问题：先回应感受，给出几种可能的解释角度而不是断定原因；只有必要时问一个具体问题，不要诊断、贴标签或把书中理论直接套在用户身上。" : plan.primary === "compare" ? "这是比较问题：说清比较维度、共同点和关键差别。" : plan.primary === "action" ? "这是行动问题：结合目标与限制给出可尝试的小步骤，不替用户做决定。" : "按问题本身自然回应。";
    const requestedLength = clean(plan.input).match(/字数\s*(\d{2,4})(?:\s*字)?|(?:大约|约|控制在)?\s*(\d{2,4})\s*字/);
    const lengthRule = requestedLength ? `用户希望回答约 ${Math.min(1200, Math.max(100, Number(requestedLength[1] || requestedLength[2])))} 字，请在内容充分且不重复的前提下尽量接近。` : "回答长度以解决当前问题为准。";
    const rules = `直接回应用户最新的一句话，结合近期对话理解省略的上下文。${typeRule}不要固定套用书籍卡片、理论、提问或行动清单。${plan.direct ? "用户要求直接回答，本轮不要反问。" : "只有缺少会改变回答的关键信息时才简短澄清，不要连续追问。"}${plan.noAdvice ? "用户不想要建议，不主动给行动方案。" : ""}${lengthRule}不要使用方向箭头符号。区分事实、不确定判断与建议；对实时信息不能假装已经联网核实。不要编造书籍原文、引文、章节或页码。`;
    return {
      system: `你是智库的对话助手。${rules}直接输出给用户看的自然回答，可按需使用简洁 Markdown，不要输出 JSON 或内部策略。`,
      user: `${prior ? "近期对话：\n" + prior + "\n\n" : ""}用户最新输入：${plan.input}${plan.knowledge && candidates.length ? "\n\n上方已向用户展示的藏书线索（originalExcerpt 字段是精确定位的原文短片段，其他解释来自拆解知识；不要重复罗列，不要把拆解解释冒称原著引文，也不要据此断定个人经历）：\n" + JSON.stringify(candidates.slice(0, 4)) : ""}`
    };
  }

  function validateReply(reply, concepts, candidates) {
    const text = clean(reply);
    const titles = [...text.matchAll(/《([^》]+)》/g)].map(match => match[1]);
    const grounded = concepts.length && titles.every(title => concepts.some(c => c.book === title));
    if (titles.length && !grounded) return "书籍来源还没有核实，暂不能把这段内容作为原著观点。请打开已匹配的知识点核对，或继续讨论问题本身。";
    return text;
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { createState, isContextualFollowup, planTurn, commitTurn, localReply, localProductReply, localKnowledgeReply, matchBookEvidence, summarizeBookEvidence, extractOriginalExcerpt, promptFor, validateReply };
  if (typeof window !== "undefined") window.SBDialogue = { createState, isContextualFollowup, planTurn, commitTurn, localReply, localProductReply, localKnowledgeReply, matchBookEvidence, summarizeBookEvidence, extractOriginalExcerpt, promptFor, validateReply };
})();
