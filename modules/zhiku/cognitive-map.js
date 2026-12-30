/* ============================================================
   智库 · 图解全书 (Visual Book Architecture & Mind Map)
   以核心思维导图、人物事件图与时空脉络图解全书思想结构
   网页端与 Obsidian 插件端共用核心引擎与视觉组件
   严格遵守全局零箭头（NO ARROWS）设计铁律
   ============================================================ */

(function () {
  // DOM 创建辅助函数
  function el(tag, cls, textOrChildren) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (textOrChildren != null) {
      if (Array.isArray(textOrChildren)) {
        textOrChildren.forEach(c => { if (c) node.append(c); });
      } else if (typeof textOrChildren === "object" && textOrChildren.nodeType) {
        node.append(textOrChildren);
      } else {
        node.textContent = String(textOrChildren);
      }
    }
    return node;
  }

  function svgEl(tag, attrs = {}) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v != null) node.setAttribute(k, String(v));
    }
    return node;
  }

  // 清洗书名
  function cleanTitle(t) {
    return String(t || "").replace(/[\s，,：:·《》「」]/g, "");
  }

  function hasVerifiedSource(source, book) {
    return !!(source && source.status === "verified" && source.sourceId === book.source?.id &&
      typeof source.quote === "string" && source.quote.trim() &&
      Number.isInteger(source.chapterIndex) && Number.isInteger(source.start));
  }


  /* ============================================================
     核心思维导图三级架构数据生成与缓存 (Mind Map Synthesizer)
     三级渐进结构：
       Level 1: 全书核心思想 (Root) + 主要思想支柱 (Themes)
       Level 2: 核心观点与逻辑联系 (Arguments)
       Level 3: 具体原著知识依据 (Evidence & Points)
     ============================================================ */

  const CURATED_MINDMAPS = {
    "影响力": {
      thesis: "顺从诱导的自动化心理机制：现代生活信息超载促使人类依赖心理捷径，说服专家借此通过核心心理武器在无意识中诱发顺从。",
      themes: [
        {
          id: "inf-t1",
          label: "启发式自动化武器",
          summary: "解释顺从行为的底层神经与心理学基础：按键即激发的固定行为模式。",
          connection: "为全书后续各大原则提供统一的心理学原理解释。",
          arguments: [
            {
              id: "inf-a1",
              label: "固定行为模式与触发特征",
              summary: "人类在特定诱因（如听到『因为』或看到高标价）下会像火鸡听到声响一样，不经思考地自动执行顺从程序。",
              ci: 3,
              points: ["固定行为模式与按一下就播放", "因为原则（触发特征）", "昂贵等于优质捷径"]
            },
            {
              id: "inf-a2",
              label: "对比原理的知觉放大",
              summary: "先后呈现两种反差刺激时，第二种刺激的差异会被主观夸大（如先看贵衣服再买配件）。",
              ci: 3,
              points: ["对比原理（知觉对比）", "以柔克刚的顺从机制"]
            }
          ]
        },
        {
          id: "inf-t2",
          label: "互惠原理与让步压迫",
          summary: "人际交往中强大的负债亏欠感，让人愿意以数倍价值回报微小恩惠。",
          connection: "社会学与进化心理学最深层的契约粘合剂，常被异化为说服武器。",
          arguments: [
            {
              id: "inf-a3",
              label: "亏欠感压迫与不平等交换",
              summary: "强加的恩惠同样能触发亏欠感，使接受者为了摆脱心理重负而答应不对等的高额请求。",
              ci: 4,
              points: ["互惠原则的效力", "接受恩惠即产生亏欠感", "互惠原则可触发不对等交换"]
            },
            {
              id: "inf-a4",
              label: "拒绝—后撤策略（让步互惠）",
              summary: "先提出极端的大请求被拒后，主动做出让步退回真实诉求，迫使对方产生互惠性让步压力而妥协。",
              ci: 4,
              points: ["拒绝-后撤策略（留面子法）", "知觉对比原理的叠加作用", "防范：明辨敌友而非一概拒绝"]
            }
          ]
        },
        {
          id: "inf-t3",
          label: "承诺与言行一致",
          summary: "人天生有一种言行一致的本能愿望；一旦做出选择，内外部力量都会迫使其捍卫承诺。",
          connection: "自我认同与社会声誉的强大杠杆，常被用于登门槛锁定。",
          arguments: [
            {
              id: "inf-a5",
              label: "登门槛技术与自我形象重塑",
              summary: "先诱导对方同意一个微不足道的微小请求，由此改变对方的自我认知，进而顺从更重大的目标。",
              ci: 5,
              points: ["承诺与一致原则", "登门槛手法", "承诺改变自我形象"]
            },
            {
              id: "inf-a6",
              label: "公开承诺与书面承诺的锁定效应",
              summary: "公开声明或亲笔写下的承诺最难以悔改，内在一致性压力迫使当事人全力践履。",
              ci: 5,
              points: ["书面承诺的效力", "书面声明的力量", "公开承诺的持久效力"]
            }
          ]
        },
        {
          id: "inf-t4",
          label: "社会认同原理",
          summary: "在不确定或模糊的情境中，人们倾向于以他人的行为作为衡量自己行为正确性的标尺。",
          connection: "集体决策与从众心理的核心法则，容易导致旁观者群体冷漠。",
          arguments: [
            {
              id: "inf-a7",
              label: "多元无知效应与旁观者冷漠",
              summary: "紧急状况下每个人都在假装冷静观察他人，导致所有人都得出『无危险』的致命误判。",
              ci: 6,
              points: ["社会认同原则的本质", "多元无知（旁观者效应）", "消除多元无知的精准求助法"]
            },
            {
              id: "inf-a8",
              label: "相似性引发的极端盲从",
              summary: "当示范者与我们自身处境或特征相似时，模仿效应最为剧烈（如维特效应）。",
              ci: 6,
              points: ["相似性放大社会认同（维特效应）", "抵御伪造社会证据的自省机制"]
            }
          ]
        },
        {
          id: "inf-t5",
          label: "权威的盲从力量",
          summary: "来自正统权威的命令能完全压倒个人的理智与道德审查，造成盲目服从。",
          connection: "文明社会秩序维系的重要机制，被虚假符号操控时的巨大破坏力。",
          arguments: [
            {
              id: "inf-a9",
              label: "权威符号对理智的绕道取代",
              summary: "仅仅是头衔、衣着制服、外部标志这些虚假符号，即可自动触发无条件服从。",
              ci: 7,
              points: ["米尔格拉姆服从实验", "服从权威的解释", "权威象征触发顺从", "头衔的权威效应"]
            },
            {
              id: "inf-a10",
              label: "针对权威的双重审查防御",
              summary: "遇到权威请求时向自己追问：这位专家是否真正具备资格？他在此时此地是否会说真话？",
              ci: 7,
              points: ["先承认缺点建立可信赖感", "防御权威的第一问：真正的专家吗", "防御权威的第二问：说的是真话吗"]
            }
          ]
        },
        {
          id: "inf-t6",
          label: "稀缺原则与心理抗拒",
          summary: "难以获得的机会被自然赋予更高价值；失去既得自由的恐惧会激发强烈的逆反心理。",
          connection: "经济学价值规律与心理学自由抗拒理论的交叉武器。",
          arguments: [
            {
              id: "inf-a11",
              label: "心理抗拒与对失去的本能厌恶",
              summary: "一旦选择自由受到限制，保留该自由的渴望就会成倍增加，从而盲目高估稀缺品价值。",
              ci: 8,
              points: ["稀缺原则与机会评估", "心理逆反与自由维护", "被禁信息的吸引力悖论"]
            },
            {
              id: "inf-a12",
              label: "从充裕到稀缺的骤变爆发力",
              summary: "体验过充足后突然出现的稀缺，以及存在对手争抢时的稀缺，最能引发情绪狂热与非理性疯抢。",
              ci: 8,
              points: ["从充裕到稀缺的骤变爆发力", "竞争性稀缺的狂热冲动", "防御稀缺的两步觉察法"]
            }
          ]
        },
        {
          id: "inf-t7",
          label: "喜好与积极关联",
          summary: "人们极难拒绝自己了解、喜欢或产生好感的人提出的任何要求。",
          connection: "人际吸引力与认知无意识晕轮效应的实操转化。",
          arguments: [
            {
              id: "inf-a13",
              label: "外表光环、相似性与赞美",
              summary: "外表晕轮效应自动辐射至才华与善良评定；我们由衷喜爱与自己相似及真诚恭维我们的人。",
              ci: 9,
              points: ["喜好原则的社交压力", "光环效应", "相似性产生好感", "赞美与顺从"]
            },
            {
              id: "inf-a14",
              label: "接触合作与关联原则",
              summary: "共同目标与拼图式合作能有效化解偏见；将信息与美好事物绑定能激发无意识顺从。",
              ci: 9,
              points: ["接触与合作", "共同目标促成合作", "关联原理", "午宴术"]
            }
          ]
        }
      ]
    },
    "百年孤独": {
      thesis: "布恩迪亚家族七代人在马孔多小镇的兴衰史，展现孤独、遗忘与不可逆的宿命循环如何吞噬一个家族与一座城镇。",
      themes: [
        {
          id: "bngd-t1",
          label: "孤独的人性困境与自我封闭",
          summary: "家族每一个成员都在用极致而狂热的执念对抗虚无，却最终在冷漠与傲慢中滑向深重的精神荒原。",
          connection: "全书精神内核与人物宿命的共同底色。",
          arguments: [
            {
              id: "bngd-a1",
              label: "为自尊而战的荒凉与权力的孤独",
              summary: "奥雷里亚诺·布恩迪亚上校发动三十二次内战，最终发现打仗只是源于膨胀的自尊，在权力的冰冷中陷入无力去爱的绝境。",
              ci: 8,
              points: ["奥雷里亚诺·布恩迪亚上校的结局", "上校打仗是为了自尊", "上校无力去爱", "奥雷里亚诺·布恩迪亚上校的晚年孤独"]
            },
            {
              id: "bngd-a2",
              label: "用仪式性重复消解内心的荒芜",
              summary: "上校熔化金币重做小金鱼、阿玛兰妲日织寿衣夜间拆毁、丽贝卡自我幽闭数十年，皆是以无意义的劳作对抗漫长虚空。",
              ci: 12,
              points: ["阿玛兰妲拒绝皮埃特罗·克雷斯皮", "阿玛兰姐织寿衣持守孤独", "丽贝卡的自我封闭"]
            }
          ]
        },
        {
          id: "bngd-t2",
          label: "失眠症、遗忘与时间原地打转",
          summary: "记忆的逐步丧失是文明瓦解的前兆；当遗忘吞噬历史，时间便不再向前，而是在宿命中原地空转。",
          connection: "魔幻现实主义最震撼的社会历史寓言。",
          arguments: [
            {
              id: "bngd-a3",
              label: "失眠症与对抗遗忘的标签法",
              summary: "失眠症夺走马孔多的记忆，人们给每件器物贴上名字与用途标签，直至制造记忆机器，揭示遗忘对人类存在的终极瓦解。",
              ci: 2,
              points: ["失眠症", "对抗失忆的标签法", "记忆机器"]
            },
            {
              id: "bngd-a4",
              label: "时间的闭环与同名子孙的性格重演",
              summary: "乌尔苏拉活过百岁，在双胞胎与同名子嗣身上清醒地察觉到时间在原地转圈，历史从未推进，只是不断自我重复。",
              ci: 16,
              points: ["家族命名传统与性格预言", "乌尔苏拉失明", "时间在原地转圈的感知"]
            }
          ]
        },
        {
          id: "bngd-t3",
          label: "外来工业资本与官方记忆抹杀",
          summary: "铁路与香蕉公司带来畸形的现代繁荣，最终以屠杀与谎言将马孔多掏空为废墟。",
          connection: "拉丁美洲近代殖民与新自由主义资本掠夺的血泪写照。",
          arguments: [
            {
              id: "bngd-a5",
              label: "香蕉公司的虚假制度与剥削掠夺",
              summary: "外来资本以代用券制度与敷衍医疗操控工人，借助法律拟制全盘否认工人的存在，摧毁本地自治与生活根基。",
              ci: 14,
              points: ["香蕉热潮与外来城镇", "香蕉公司的代用券制度", "法律否认工人存在"]
            },
            {
              id: "bngd-a6",
              label: "车站大屠杀与官方历史的暴力抹除",
              summary: "四号令下军警机枪扫射三千余名工人，事后官方却宣称『马孔多从未发生任何事情，工人皆已满意返乡』，唯有一人清醒保守记忆。",
              ci: 14,
              points: ["四号令与车站屠杀", "官方叙事的抹除", "何塞·阿尔卡蒂奥第二的清醒与孤独"]
            }
          ]
        },
        {
          id: "bngd-t4",
          label: "羊皮卷预言与终极抹去",
          summary: "吉卜赛先知早已将家族百年琐碎写在羊皮卷上；破译之日即是飓风抹去马孔多的终局。",
          connection: "全书结构与宿命论的闭环收束。",
          arguments: [
            {
              id: "bngd-a7",
              label: "羊皮卷将百年锁于同一瞬间",
              summary: "梅尔基亚德斯把一个世纪的琐碎集中在同一瞬间呈现，时间在此坍缩，家族的每一步挣扎皆是命定预言的注脚。",
              ci: 19,
              points: ["梅尔基亚德斯的指引", "奥雷里亚诺的幽闭研读", "羊皮卷的预言结构"]
            },
            {
              id: "bngd-a8",
              label: "不可逆的终局与无第二次机会",
              summary: "近亲结合诞生带猪尾巴的婴儿被蚂蚁拖走，奥雷里亚诺在破译最后一行时，狂风暴雨将马孔多自大地上彻底抹去。",
              ci: 19,
              points: ["家族命运的闭环", "记忆与怀念的双镜对立", "羊皮卷的预言结构"]
            }
          ]
        }
      ]
    },
    "道德经": {
      thesis: "道法自然与玄同：天地大道无为自化，执两用中，知常守静，以柔弱胜刚强，达致万物各遂其生的大和谐。",
      themes: [
        {
          id: "ddj-t1",
          label: "道法自然与天地创生",
          summary: "道作为超越感官经验的终极本体，生化天地万物而不占为己有。",
          connection: "全书宇宙观与哲学本体论根基。",
          arguments: [
            {
              id: "ddj-a1",
              label: "无名天地之始，有名万物之母",
              summary: "道隐于无形无名，生生不息；万物各得其位，生而不有，为而不恃，长而不宰，是为玄德。",
              ci: 0,
              points: ["道法自然", "无名天地之始", "玄之又玄"]
            },
            {
              id: "ddj-a2",
              label: "超越物累，复归于婴儿般的清净",
              summary: "五色令人目盲，五音令人耳聋；圣人为腹不为目，去甚去奢去泰，保全生命本真。",
              ci: 1,
              points: ["为腹不为目", "复归于婴儿", "致虚守静"]
            }
          ]
        },
        {
          id: "ddj-t2",
          label: "辩证运动与对立转化",
          summary: "事物发展到极点必向对立面转化；顺应柔弱与包容，方能在运动中长久。",
          connection: "老子高维辩证法的核心枢纽。",
          arguments: [
            {
              id: "ddj-a3",
              label: "反者道之动，弱者道之用",
              summary: "道的运动规律是物极必反、循环往复；柔弱才是生生之力的源泉，坚强则是死亡的同伴。",
              ci: 1,
              points: ["反者道之动", "弱者道之用", "柔弱胜刚强"]
            },
            {
              id: "ddj-a4",
              label: "有无相生，难易相成",
              summary: "天下皆知美之为美，斯恶已；世俗概念皆对待而生，圣人处无为之事，行不言之教。",
              ci: 0,
              points: ["有无相生", "处无为之事", "行不言之教"]
            }
          ]
        },
        {
          id: "ddj-t3",
          label: "处世心法：上善若水与居下不争",
          summary: "向水学习最高境界的智慧：滋养万物却甘处众人所不愿处之地，因其不争，天下莫能与之争。",
          connection: "个人修持与生存哲学的终极法门。",
          arguments: [
            {
              id: "ddj-a5",
              label: "水德润下，利万物而不争",
              summary: "水善利万物而不争，居众人之所恶，故几于道；居善地，心善渊，与善仁，言善信，事善能，动善时。",
              ci: 1,
              points: ["上善若水", "水善利万物", "夫唯不争故无尤"]
            },
            {
              id: "ddj-a6",
              label: "知其雄守其雌，深藏若虚",
              summary: "知其雄，守其雌，为天下溪；知其白，守其黑，为天下式。良贾深藏若虚，君子盛德容貌若愚。",
              ci: 2,
              points: ["知其雄守其雌", "大巧若拙", "深藏若虚"]
            }
          ]
        },
        {
          id: "ddj-t4",
          label: "治世之道：无为自化与守朴归真",
          summary: "统治者克制权欲与妄动干涉，百姓方能各得其乐，秩序自发生成。",
          connection: "社会政治哲学与道家高阶治理观。",
          arguments: [
            {
              id: "ddj-a7",
              label: "我无为而民自化，我好静而民自正",
              summary: "法令滋彰，盗贼多有；上位者少私寡欲，不以政令苛扰百姓，社会自然回归良善与安和。",
              ci: 3,
              points: ["我无为而民自化", "无为而治", "治大国若烹小鲜"]
            },
            {
              id: "ddj-a8",
              label: "小国寡民，守朴归真",
              summary: "甘其食，美其服，安其居，乐其俗；克制扩张与机巧争逐，回归从容、朴素而自足的理想社会。",
              ci: 3,
              points: ["小国寡民", "甘食美服", "被褐怀玉"]
            }
          ]
        }
      ]
    }
  };

  /**
   * 通用三级思维导图自动提炼合成器
   */
  function synthesizeMindMap(book) {
    const title = book.title || "";
    const cleanT = cleanTitle(title);
    for (const [key, map] of Object.entries(CURATED_MINDMAPS)) {
      if (cleanT.includes(cleanTitle(key)) || cleanTitle(key).includes(cleanT)) {
        return buildTreeFromCurated(book, map);
      }
    }

    const chapters = book.chapters || [];
    const overview = book.overview || {};
    const thesis = overview.insight || overview.problem || overview.learn || book.desc || `${title} 的核心逻辑与知识体系架构。`;

    const themes = [];
    const chapCount = chapters.length;

    if (chapCount <= 4) {
      chapters.forEach((chap, ci) => {
        themes.push(buildThemeFromChapter(book, chap, ci));
      });
    } else {
      const groupSize = Math.max(2, Math.ceil(chapCount / 5));
      for (let i = 0; i < chapCount; i += groupSize) {
        const slice = chapters.slice(i, i + groupSize);
        const startCi = i;
        const themeId = "auto-t-" + (themes.length + 1);
        const leadChap = slice[0];
        const themeLabel = (leadChap.t || `第 ${startCi + 1} 部分`).replace(/^(第[0-9一二三四五六七八九十百]+[章回节卷部]?|Chapter\s*\d+)[\s：:]*/i, "").trim() || `核心维度 ${themes.length + 1}`;

        const argumentsList = [];
        slice.forEach((c, idx) => {
          const currentCi = startCi + idx;
          const summary = c.summary || (c.pts?.[0]?.d) || "本章核心思想论述与原著展开。";
          const chapLabel = (c.t || `第 ${currentCi + 1} 章`).replace(/^(第[0-9一二三四五六七八九十百]+[章回节卷部]?|Chapter\s*\d+)[\s：:]*/i, "").trim() || `核心观点`;

          const pts = (c.pts || []).slice(0, 3);
          const evidenceNodes = pts.map((pt, pi) => ({
            id: `ev-${currentCi}-${pi}`,
            label: pt.k,
            role: "evidence",
            summary: pt.d,
            ci: currentCi,
            pi: pi,
            quote: pt.source?.quote || "",
            source: pt.source
          }));

          argumentsList.push({
            id: `arg-${currentCi}`,
            label: chapLabel,
            role: "argument",
            summary: String(summary).slice(0, 110),
            connection: `收录于《${c.t || `第 ${currentCi + 1} 章`}》，作为支撑全书主题的骨干论述。`,
            ci: currentCi,
            children: evidenceNodes,
            collapsed: true
          });
        });

        themes.push({
          id: themeId,
          label: themeLabel,
          role: "theme",
          summary: `涵盖第 ${startCi + 1} 至 ${Math.min(chapCount, startCi + groupSize)} 章，阐明全书在这一维度的核心立场与实践机制。`,
          connection: `支撑全书核心思想的一级支柱。`,
          children: argumentsList,
          collapsed: false
        });
      }
    }

    return {
      id: "root-" + (book.id || "main"),
      label: title,
      role: "core",
      thesis: thesis,
      summary: thesis,
      children: themes
    };
  }

  function buildThemeFromChapter(book, chap, ci) {
    const rawLabel = (chap.t || `第 ${ci + 1} 章`).replace(/^(第[0-9一二三四五六七八九十百]+[章回节卷部]?|Chapter\s*\d+)[\s：:]*/i, "").trim() || `核心主题 ${ci + 1}`;
    const pts = chap.pts || [];
    const args = [];

    if (pts.length) {
      const step = Math.max(1, Math.floor(pts.length / 3));
      for (let pi = 0; pi < pts.length && args.length < 3; pi += step) {
        const pt = pts[pi];
        args.push({
          id: `arg-${ci}-${pi}`,
          label: pt.k,
          role: "argument",
          summary: pt.d,
          connection: `本章重点知识支撑论点。`,
          ci: ci,
          pi: pi,
          quote: pt.source?.quote,
          source: pt.source,
          children: [
            {
              id: `ev-${ci}-${pi}`,
              label: pt.k + " 原著依据",
              role: "evidence",
              summary: pt.d,
              ci: ci,
              pi: pi,
              quote: pt.source?.quote,
              source: pt.source
            }
          ],
          collapsed: true
        });
      }
    } else {
      args.push({
        id: `arg-${ci}-0`,
        label: chap.t || `第 ${ci + 1} 章`,
        role: "argument",
        summary: chap.summary || "本章核心思想阐述。",
        ci: ci,
        children: []
      });
    }

    return {
      id: `theme-${ci}`,
      label: rawLabel,
      role: "theme",
      summary: chap.summary || `${book.title} 核心思想分论。`,
      connection: `全书重要思想支柱。`,
      children: args,
      collapsed: false
    };
  }

  function buildTreeFromCurated(book, curated) {
    const chapters = book.chapters || [];
    const themes = (curated.themes || []).map((t, ti) => {
      const args = (t.arguments || []).map((a, ai) => {
        const evidenceNodes = [];
        const ch = chapters[a.ci] || chapters[0];
        const chapPts = ch?.pts || [];

        (a.points || []).forEach((ptName, pti) => {
          const foundIndex = chapPts.findIndex(p => cleanTitle(p.k) === cleanTitle(ptName) || cleanTitle(p.k).includes(cleanTitle(ptName)) || cleanTitle(ptName).includes(cleanTitle(p.k)));
          const pt = foundIndex >= 0 ? chapPts[foundIndex] : null;
          const pi = foundIndex >= 0 ? foundIndex : 0;

          if (pt) {
            evidenceNodes.push({
              id: `ev-${ti}-${ai}-${pti}`,
              label: pt.k,
              role: "evidence",
              summary: pt.d,
              ci: a.ci,
              pi: pi,
              pointKey: pt.k,
              quote: pt.source?.quote || "",
              source: pt.source
            });
          }
        });

        if (!evidenceNodes.length && chapPts.length) {
          chapPts.slice(0, 2).forEach((pt, pi) => {
            evidenceNodes.push({
              id: `ev-${ti}-${ai}-${pi}`,
              label: pt.k,
              role: "evidence",
              summary: pt.d,
              ci: a.ci,
              pi: pi,
              pointKey: pt.k,
              quote: pt.source?.quote || "",
              source: pt.source
            });
          });
        }

        return {
          id: a.id || `arg-${ti}-${ai}`,
          label: a.label,
          role: "argument",
          summary: a.summary,
          connection: a.connection || `支撑主题《${t.label}》的关键逻辑切面。`,
          ci: a.ci,
          children: evidenceNodes,
          collapsed: true
        };
      });

      return {
        id: t.id || `theme-${ti}`,
        label: t.label,
        role: "theme",
        summary: t.summary,
        connection: t.connection || `支撑全书核心思想的一级支柱。`,
        children: args,
        collapsed: false
      };
    });

    return {
      id: "root-" + (book.id || "main"),
      label: book.title,
      role: "core",
      thesis: curated.thesis,
      summary: curated.thesis,
      children: themes
    };
  }

  function getOrBuildMindMap(book) {
    const cacheKey = "sb-mindmap-" + book.id;
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && parsed.children && parsed.children.length) {
          return parsed;
        }
      }
    } catch (_) {}

    const generated = synthesizeMindMap(book);
    try {
      localStorage.setItem(cacheKey, JSON.stringify(generated));
    } catch (_) {}
    return generated;
  }

  function saveMindMap(book, tree) {
    try {
      localStorage.setItem("sb-mindmap-" + book.id, JSON.stringify(tree));
    } catch (_) {}
  }


  /* ============================================================
     人物与事件关系图谱（小说、历史、传记专用）
     ============================================================ */
  function buildMacondoCharacterEventsView(book) {
    const chapters = book.chapters || [];
    const getCh = (ci) => chapters[ci] || { t: `第 ${ci + 1} 章` };

    const nodes = [
      // 第一代
      {
        id: "char-1-1",
        label: "何塞·阿尔卡蒂奥·布恩迪亚",
        role: "第一代开创者",
        level: 0,
        desc: "布恩迪亚家族第一代族长，带领众人穿越荒野建立马孔多。醉心于炼金术、科学探索与乌托邦理想，晚年因疯癫被捆在栗树下直至去世。",
        ci: 0,
        quote: "多年以后，面对行刑队，奥雷里亚诺·布恩迪亚上校将会回想起父亲带他去见识冰块的那个遥远的下午。"
      },
      {
        id: "char-1-2",
        label: "乌尔苏拉·伊瓜兰",
        role: "第一代主母 / 家族脊梁",
        level: 0,
        desc: "布恩迪亚家族的实际灵魂与经济支柱。活过百岁，在双胞胎与同名子嗣身上清醒洞察到时间在原地打转的宿命，至死守护家族生机。",
        ci: 2,
        quote: "乌尔苏拉不得不承认，在整个漫长的家族史中，时间并没有流逝，只是在原地打转。"
      },
      {
        id: "char-0-1",
        label: "梅尔基亚德斯",
        role: "吉卜赛先知 / 命运撰写者",
        level: 0,
        desc: "吉卜赛先知，超越生死与时间。在羊皮卷中用梵文预言了布恩迪亚家族百年的每一段琐碎，其幽灵长居羊皮卷书房指引后代破译。",
        ci: 0,
        quote: "梅尔基亚德斯把一个世纪的琐碎集中在同一瞬间呈现，使它们在同一个时间维度内共存。"
      },

      // 第二代
      {
        id: "char-2-1",
        label: "奥雷里亚诺·布恩迪亚上校",
        role: "第二代 / 起义领袖",
        level: 1,
        desc: "发动三十二次武装起义，逃过十四次暗杀、七十三次伏击与一次行刑队枪决。最终发现自己打仗只是为了膨胀的自尊，在晚年孤独地熔铸小金鱼。",
        ci: 8,
        quote: "他不得不发动三十二场战争，不得不违抗所有协定，不得不像头猪一样在荣耀的泥坑里打滚，最后才发现自尊的特权纯属虚妄。"
      },
      {
        id: "char-2-2",
        label: "何塞·阿尔卡蒂奥",
        role: "第二代 / 水手巨汉",
        level: 1,
        desc: "拥有罕见巨人般体魄与野性力量，随吉卜赛人出海环球后归来，强行与丽贝卡成婚占地，后在自家神秘中枪身亡。",
        ci: 6,
        quote: "血流从门下涌出，穿过客厅，流到街上，贴着墙根流向布恩迪亚家的厨房，停在乌尔苏拉脚边。"
      },
      {
        id: "char-2-3",
        label: "阿玛兰妲",
        role: "第二代 / 孤独持守者",
        level: 1,
        desc: "陷于对丽贝卡的嫉妒与克雷斯皮的自责中，决绝地拒绝所有爱情。在清醒的冷漠中日织寿衣、夜间拆毁，平静等待死神降临。",
        ci: 12,
        quote: "阿玛兰妲把寿衣织了拆，拆了织，在漫长的无意义劳作中持守她最后的自尊与孤独。"
      },
      {
        id: "char-2-4",
        label: "丽贝卡",
        role: "第二代养女 / 幽闭者",
        level: 1,
        desc: "带着父母遗骨来到马孔多的吃土少女，执着敢爱。丈夫死后在门窗紧闭的老宅中自我幽闭数十年，如同已入坟墓。",
        ci: 10,
        quote: "丽贝卡用一把生锈的钥匙锁上大门，在自造的黑暗中活过了大半个世纪。"
      },

      // 第三代与第四代
      {
        id: "char-3-1",
        label: "阿尔卡蒂奥",
        role: "第三代 / 残暴统治者",
        level: 2,
        desc: "学校教师，在上校离开后代管马孔多，陷入狂热的权力滥用与暴政，后在自由派战败后从容面对行刑队枪决。",
        ci: 5,
        quote: "阿尔卡蒂奥面对行刑队时，昂首挺胸，没有一丝屈服。"
      },
      {
        id: "char-4-1",
        label: "何塞·阿尔卡蒂奥第二",
        role: "第四代 / 历史真相保守者",
        level: 3,
        desc: "香蕉公司大罢工领袖。在车站大屠杀中侥幸存活，是全马孔多唯一清醒记住三千四百零八人屠杀真相的人，被全镇视为疯子。",
        ci: 14,
        quote: "何塞·阿尔卡蒂奥第二对全镇大喊：『他们把工人都杀了，装在二百节车厢的火车上扔进了大海！』但没人相信他。"
      },
      {
        id: "char-4-2",
        label: "奥雷里亚诺第二",
        role: "第四代 / 狂欢浪荡子",
        level: 3,
        desc: "与情妇佩特拉生活时牲畜疯狂繁衍暴富，沉溺于纸醉金迷与暴食比赛；晚年因连阴雨家道中落，靠卖彩票供女儿留学。",
        ci: 9,
        quote: "奥雷里亚诺第二把钞票贴满墙壁，在暴饮暴食中消磨时光。"
      },
      {
        id: "char-4-3",
        label: "美人儿蕾梅黛丝",
        role: "第四代 / 至纯仙子",
        level: 3,
        desc: "拥有不属于凡尘的超凡绝美与孩童般天真纯粹，彻底拒绝世俗规则与礼教，最终在晾晒亚麻床单时随风御空升天。",
        ci: 11,
        quote: "美人儿蕾梅黛丝向众人挥手告别，带着床单冉冉升上高空，永远消失在天际。"
      },
      {
        id: "char-4-4",
        label: "费尔南达",
        role: "第四代主母 / 封建规矩枷锁",
        level: 3,
        desc: "内陆高傲贵族之女，以刻板虚伪的宫廷规矩禁锢全家，将女儿梅梅强送修道院，成为扼杀家族生机的冰冷面具。",
        ci: 10,
        quote: "费尔南达在金质便壶与古老规矩中维持她幻想中的女王尊严。"
      },

      // 第五代与第六代
      {
        id: "char-6-1",
        label: "奥雷里亚诺·巴比伦尼亚",
        role: "第六代 / 羊皮卷破译者",
        level: 4,
        desc: "梅梅的私生子，终生幽闭于羊皮卷书房研读古籍，与姨妈阿玛兰妲·乌尔苏拉相爱，在飓风降临的最后一刻破译家族命运。",
        ci: 19,
        quote: "奥雷里亚诺在破译羊皮卷最后一行时领悟到：注定经受百年孤独的家族不会有第二次机会在大地上出现。"
      },
      {
        id: "char-6-2",
        label: "阿玛兰妲·乌尔苏拉",
        role: "第六代 / 绝唱重振者",
        level: 4,
        desc: "自欧洲学成归来，充满活力与现代气息，试图驱散老宅积灰与衰败重振家园。生下长着猪尾巴的男婴后大出血身亡。",
        ci: 18,
        quote: "阿玛兰妲·乌尔苏拉带来了现代的音乐与笑声，但这不过是百年大厦倒塌前最后的光晕。"
      },

      // 核心重大事件
      {
        id: "ev-event-1",
        label: "马孔多建立与探险",
        role: "历史事件",
        level: 0,
        desc: "布恩迪亚夫妇带领开拓者翻山越岭，在河畔建立仅有二十户泥竹小屋的与世隔绝小镇。",
        ci: 0,
        quote: "马孔多是那么新，许多东西都还没有名字，提起它们时还得用手指指点点。"
      },
      {
        id: "ev-event-2",
        label: "香蕉公司车站大屠杀",
        role: "历史事件",
        level: 3,
        desc: "三千四百零八名工人及其家属聚集在车站抗议剥削，军警架起机枪实施大屠杀，尸体被火车运往大海，官方历史彻底抹除这一惨案。",
        ci: 14,
        quote: "上千挺机枪同时开火，车站广场瞬间化为血海；官方随后宣布一切平安无事。"
      },
      {
        id: "ev-event-3",
        label: "羊皮卷破译与马孔多抹去",
        role: "历史事件",
        level: 4,
        desc: "第七代长猪尾巴的婴儿被红蚂蚁拖走，奥雷里亚诺破译羊皮卷揭开家族宿命，旋转飓风将马孔多自大地上彻底抹去。",
        ci: 19,
        quote: "那座镜子之城——或者蜃景之城——将被飓风抹去，从世人的记忆中根除。"
      }
    ];

    const edges = [
      { from: "char-1-1", to: "char-1-2", type: "夫妻 / 共同拓荒" },
      { from: "char-1-1", to: "char-2-1", type: "父子" },
      { from: "char-1-1", to: "char-2-2", type: "父子" },
      { from: "char-1-1", to: "char-2-3", type: "父女" },
      { from: "char-1-2", to: "char-2-4", type: "养母女" },
      { from: "char-0-1", to: "char-1-1", type: "知己与启蒙" },
      { from: "char-2-1", to: "char-3-1", type: "叔侄 / 权力移交" },
      { from: "char-2-2", to: "char-2-4", type: "野性结合" },
      { from: "char-2-3", to: "char-2-4", type: "终生仇怨" },
      { from: "char-3-1", to: "char-4-1", type: "父子" },
      { from: "char-3-1", to: "char-4-2", type: "父子" },
      { from: "char-4-2", to: "char-4-4", type: "夫妻 / 形同陌路" },
      { from: "char-4-1", to: "ev-event-2", type: "惨案唯一见证者" },
      { from: "char-6-1", to: "char-6-2", type: "近亲相爱" },
      { from: "char-6-1", to: "ev-event-3", type: "最终破译者" },
      { from: "char-0-1", to: "char-6-1", type: "跨越百年指引" }
    ];

    return {
      id: "characters",
      label: "人物与事件关系",
      kind: "characters",
      description: "呈现布恩迪亚家族七代人物世系、角色羁绊与重大历史事件交互网络。",
      levels: ["第一代与先知", "第二代起义与情仇", "第三代过渡", "第四代繁盛与创伤", "第五六代绝唱"],
      nodes,
      edges
    };
  }

  /* ============================================================
     时间与逻辑脉络视图（历史发展、事件演变与理论论证）
     严格原则：没有可靠演进数据或深度推演脉络的不显示，坚决不拿章节目录冒充演进阶段。
     ============================================================ */
  function buildTimelineLogicView(book) {
    const title = book.title || "";
    const cleanT = cleanTitle(title);

    // 1. 针对《道德经》的思想演化与论证推演脉络
    if (cleanT.includes("道德经")) {
      return {
        id: "timeline",
        label: "时间与逻辑脉络",
        kind: "timeline",
        description: "按照老子思想展开的逻辑推演次序，呈现从宇宙本体到个人心法、再到治国实践的四大推演阶段。",
        nodes: [
          {
            id: "tl-1",
            label: "观物察天 · 体认大道本体",
            phase: "一、宇宙本体论",
            time: "推演起点",
            desc: "道是天地万物的终极本源。无名天地之始，有名万物之母。超越世俗感官经验，体会天地运化生生不息而不据为己有的玄德。",
            ci: 0,
            quote: "道生一，一生二，二生三，三生万物。万物负阴而抱阳，冲气以为和。"
          },
          {
            id: "tl-2",
            label: "执两用中 · 洞悉对立转化",
            phase: "二、高维辩证法",
            time: "机理推导",
            desc: "反者道之动，弱者道之用。世间一切美恶、长短、高下皆相对待而生；事物走到极点必向其对立面转化，顺应柔弱方得持久。",
            ci: 1,
            quote: "天下皆知美之为美，斯恶已；皆知善之为善，斯不善已。故有无相生，难易相成。"
          },
          {
            id: "tl-3",
            label: "反求诸己 · 守雌抱朴修持",
            phase: "三、生存哲学",
            time: "心法践履",
            desc: "上善若水，水善利万物而不争。致虚极，守静笃。克制人性的贪婪狂妄与机巧竞争，回归如婴儿般纯粹自足的生命本真。",
            ci: 2,
            quote: "上善若水。水善利万物而不争，处众人之所恶，故几于道。夫唯不争，故无尤。"
          },
          {
            id: "tl-4",
            label: "治世践履 · 清静无为自化",
            phase: "四、治道大同",
            time: "终极秩序",
            desc: "我无为而民自化，我好静而民自正。上位者不以苛政扰民，不以智巧害生，百姓安居乐业，达致小国寡民、复归其根的大和谐境界。",
            ci: 3,
            quote: "我无为而民自化，我好静而民自正，我无事而民自富，我无欲而民自朴。"
          }
        ]
      };
    }

    // 2. 针对《思考，快与慢》的双系统决策演变脉络
    if (cleanT.includes("思考快与慢") || cleanT.includes("思考，快与慢")) {
      return {
        id: "timeline",
        label: "时间与逻辑脉络",
        kind: "timeline",
        description: "从认知双系统神经机制，逐步推演到启发式偏见、过度自信、风险决策与两个自我之争的认知跃迁全流程。",
        nodes: [
          {
            id: "tl-k1",
            label: "认知底层：系统1直觉与系统2深思的分工冲突",
            phase: "一、双系统框架",
            time: "机制基石",
            desc: "系统1自主无意识极速运行，易受直觉与启动效应欺骗；系统2掌控深思理性，但天性怠惰自负。人类决策的本质是两者的权力交织。",
            ci: 0,
            quote: "系统1的运行是无意识且快速的，不怎么费脑力，没有感觉，完全处于自主控制状态。"
          },
          {
            id: "tl-k2",
            label: "判断陷阱：启发法替代与代表性思维偏差",
            phase: "二、启发式偏差",
            time: "经验法则",
            desc: "面对难题时，大脑本能用简单问题替代复杂问题，从而陷入小数定律、锚定效应、可得性偏差与因果性偏见的系统性误判。",
            ci: 1,
            quote: "当面对难以解决的问题时，我们常常会解答一个相对容易的问题，而且往往意识不到替代的发生。"
          },
          {
            id: "tl-k3",
            label: "控制错觉：过度自信与后见之明的因果幻象",
            phase: "三、过度自信",
            time: "叙事谬误",
            desc: "眼见即为事实（WYSIATI）促成人类对已知事物的高估与对无知的忽视，导致对运气与偶然性事件进行虚假因果编造。",
            ci: 2,
            quote: "我们对某一件事的信心主要取决于我们能否讲述出一个连贯的故事，即使我们所知甚少也不要紧。"
          },
          {
            id: "tl-k4",
            label: "价值重构：前景理论与损失厌恶的决策机理",
            phase: "四、选择前景论",
            time: "经济学颠覆",
            desc: "打破理性人假设：面对收益时人们倾向规避风险，面对损失时人们倾向偏好冒险；对痛苦的感受强度远甚于同等数量的快乐。",
            ci: 3,
            quote: "损失厌恶是一种普遍的人性偏好。失去一笔钱所带来的痛苦，大于得到同等金额所带来的快乐。"
          },
          {
            id: "tl-k5",
            label: "终极拷问：经验自我与记忆自我的峰终撕裂",
            phase: "五、两个自我",
            time: "幸福本质",
            desc: "人们评判一段经历并决定未来的，不是亲历过程的经验自我，而是由峰值与终点决定的记忆自我。认知错觉主导着人生的整体幸福评价。",
            ci: 4,
            quote: "记忆自我与经验自我之间存在着根本分歧。最终留下来指导决定的，往往是被峰终定律重构过的记忆。"
          }
        ]
      };
    }

    // 3. 针对《人类简史》的四次历史跃升脉络
    if (cleanT.includes("人类简史")) {
      return {
        id: "timeline",
        label: "时间与逻辑脉络",
        kind: "timeline",
        description: "梳理智人从微不足道的非洲灵长类，通过认知、农业、融合与科学四次革命，跃升为地球统治者的大历史演进逻辑。",
        nodes: [
          {
            id: "tl-s1",
            label: "认知革命：虚构故事构建超大规模协作网络",
            phase: "一、认知跃升",
            time: "约7万年前",
            desc: "智人发展出讨论虚构事物的语言能力，通过神话、传说与信仰凝聚超出血缘限制的万人协作，彻底击败其他古人类物种。",
            ci: 0,
            quote: "智人之所以能统治世界，是因为我们能创造并在信仰中共同生活在由虚构概念构成的秩序里。"
          },
          {
            id: "tl-s2",
            label: "农业革命：人类驯化小麦还是小麦驯化人类？",
            phase: "二、文明陷阱",
            time: "约1.2万年前",
            desc: "采集者转变为农夫，生活方式更劳累、饮食更单一，却促成了人口指数爆炸与定居私有制的诞生，拉开了阶级与帝国序幕。",
            ci: 1,
            quote: "农业革命可以说是史上最大的骗局。我们以为自己驯化了小麦，其实是小麦驯化了我们。"
          },
          {
            id: "tl-s3",
            label: "人类的融合统一：金钱、帝国与世界宗教的力量",
            phase: "三、全球互联",
            time: "公元前千纪",
            desc: "金钱创造了跨文明无差别信任，帝国将异质文明纳入统辖，普世宗教提供终极神圣合法性，三大媒介推动全人类走向不可逆的一体化。",
            ci: 2,
            quote: "金钱是有史以来最普遍也最有效的互信系统。只要有钱，即使仇敌也能和平交易。"
          },
          {
            id: "tl-s4",
            label: "科学革命：承认无知与帝国资本的双螺旋驱动",
            phase: "四、技术爆发",
            time: "约500年前",
            desc: "人类首次敢于公开承认自身的无知，以经验观察和数学求证为武器，结合资本主义对未来经济增长的预期，引爆了指数级技术革命。",
            ci: 3,
            quote: "现代科学革命是一场无知的革命。正是因为敢于承认不知道，人类才真正踏上了追求力量之路。"
          }
        ]
      };
    }

    // 4. 针对《被讨厌的勇气》的个体觉醒心法递进
    if (cleanT.includes("被讨厌的勇气")) {
      return {
        id: "timeline",
        label: "时间与逻辑脉络",
        kind: "timeline",
        description: "阿德勒个体心理学的层层推演：从否定创伤的目的论，到课题分离的自由，再到共同体感觉的幸福归宿。",
        nodes: [
          {
            id: "tl-a1",
            label: "目的论革命：否定心理创伤的决定论束缚",
            phase: "一、打破宿命",
            time: "思想起点",
            desc: "决定我们自身的不是过去的经历，而是我们为当前目的对过去经历赋予的意义。任何创伤都只是回避现实改变的借口。",
            ci: 0,
            quote: "决定我们自身的不是‘经验本身’，而是‘我们赋予经验的意义’。"
          },
          {
            id: "tl-a2",
            label: "关系根源：一切烦恼皆来自于人际关系",
            phase: "二、照见本质",
            time: "烦恼剖析",
            desc: "自卑感源于人际比较中的主观解释而非客观事实。渴望被认可的欲望，实质上是想要迎合他人的期待而放弃自我人生。",
            ci: 1,
            quote: "人的烦恼皆来自于人际关系。如果这个世界上只有一个人，那么烦恼就会彻底消失。"
          },
          {
            id: "tl-a3",
            label: "课题分离：不畏惧被讨厌是获得自由的门槛",
            phase: "三、自由之始",
            time: "实践心法",
            desc: "辨明某种选择的结果最终由谁承担。不干涉他人的课题，也不让别人干涉自己的课题；拥有被他人讨厌的勇气，才能获得真正的自由。",
            ci: 2,
            quote: "自由就是被别人讨厌。毫不在意别人的评价、不害怕被人讨厌，贯彻自己的生活方式。"
          },
          {
            id: "tl-a4",
            label: "共同体感觉：自我接纳、他者信赖与他者贡献",
            phase: "四、终极幸福",
            time: "归宿境界",
            desc: "幸福即贡献感。不求他人回报地信赖他人，将自己作为共同体的一部分为他人奉献，从而在当下体会深刻的生命价值与归属感。",
            ci: 3,
            quote: "幸福即贡献感。只要能够体会到‘我对别人有用’，就能感受到自己的价值与幸福。"
          }
        ]
      };
    }

    // 5. 如果书籍本身自带结构化 timeline 数据，予以呈现
    if (Array.isArray(book.timeline) && book.timeline.length >= 2) {
      return {
        id: "timeline",
        label: "时间与逻辑脉络",
        kind: "timeline",
        description: "按照真实历史脉络与思想演化阶段呈现核心推演节点。",
        nodes: book.timeline
      };
    }

    // 6. 其他无可靠历史阶段或理论论证脉络的书籍（如《西西弗神话》、《局外人》等）：
    // 严格遵循规范：没有可靠数据的视图坚决不显示，绝不使用章节目录充当伪逻辑脉络。
    return null;
  }

  /* ============================================================
     视图收集总入口 (Build Visual Book Views)
     按优先级动态整合视图：
       1. 核心思维导图（默认，所有书皆有）
       2. 人物与事件关系（有角色网络时展示）
       3. 时间与逻辑脉络（有历史演进或推演脉络时展示）
     ============================================================ */
  function buildVisualBookViews(book) {
    const views = [];

    // 1. 核心思维导图 (Default view, 永远置顶)
    views.push({
      id: "mindmap",
      label: "核心思维导图",
      kind: "mindmap",
      description: "三级渐进架构：全书核心思想 → 主要支柱主题 → 重要观点阐释 → 原著知识依据。"
    });

    // 2. 人物与事件关系（根据内容智能判断）
    const title = book.title || "";
    const cleanT = cleanTitle(title);
    const domain = book.domain || "";
    const isFictionOrBio = cleanT.includes("百年孤独") || cleanT.includes("马斯克") || cleanT.includes("蛤蟆先生") || cleanT.includes("局外人") || domain.includes("文学") || domain.includes("小说") || domain.includes("传记");

    if (cleanT.includes("百年孤独")) {
      views.push(buildMacondoCharacterEventsView(book));
    }

    // 3. 时间与逻辑脉络（历史发展、理论推演等，严格基于真实依据，无数据不显示）
    const timelineView = buildTimelineLogicView(book);
    if (timelineView) {
      views.push(timelineView);
    }

    return views;
  }

  // 保持向后兼容别名
  const buildGraphExploreViews = buildVisualBookViews;


  /* ============================================================
     布局 1：核心思维导图画布 (3-Level Mind Map Canvas)
     真正可交互：支持折叠/展开、拖拽平移、缩放聚焦、一键恢复与搜索高亮
     ============================================================ */
  function renderMindMapCanvas(wrap, book, onSelect, searchQuery, onOpenPoint, onOpenSource, onRequestReAI) {
    const rootData = getOrBuildMindMap(book);
    const container = el("div", "sb-mindmap-container");

    // 状态管理
    let scale = 1.0;
    let tx = 40;
    let ty = 60;
    let isDragging = false;
    let startX = 0;
    let startY = 0;

    // 创建 SVG 画布
    const svg = svgEl("svg", {
      class: "sb-mindmap-svg",
      width: "100%",
      height: "100%"
    });

    // 变换视口层
    const viewportGroup = svgEl("g", { class: "sb-mindmap-viewport" });
    const edgesGroup = svgEl("g", { class: "sb-mindmap-edges" });
    const nodesGroup = svgEl("g", { class: "sb-mindmap-nodes" });
    viewportGroup.append(edgesGroup, nodesGroup);
    svg.appendChild(viewportGroup);

    function updateTransform() {
      viewportGroup.setAttribute("transform", `translate(${tx}, ${ty}) scale(${scale})`);
    }

    // 缩放聚焦与一键恢复
    function fitView() {
      scale = 0.92;
      tx = 50;
      ty = 80;
      updateTransform();
    }

    function zoomBy(factor) {
      scale = Math.min(2.4, Math.max(0.35, scale * factor));
      updateTransform();
    }

    // 交互事件绑定：平移与滚轮缩放
    svg.onpointerdown = (e) => {
      // 仅当点击在空白背景或线路上时平移
      if (e.target.closest?.(".sb-mm-node-card") || e.target.closest?.(".sb-mm-toggle-btn")) return;
      isDragging = true;
      startX = e.clientX - tx;
      startY = e.clientY - ty;
      svg.setPointerCapture(e.pointerId);
      setCssStylesSafe(svg, { cursor: "grabbing" });
    };

    svg.onpointermove = (e) => {
      if (!isDragging) return;
      tx = e.clientX - startX;
      ty = e.clientY - startY;
      updateTransform();
    };

    svg.onpointerup = (e) => {
      if (isDragging) {
        isDragging = false;
        try { svg.releasePointerCapture(e.pointerId); } catch (_) {}
        setCssStylesSafe(svg, { cursor: "default" });
      }
    };

    svg.onpointercancel = () => {
      isDragging = false;
      setCssStylesSafe(svg, { cursor: "default" });
    };

    svg.onwheel = (e) => {
      e.preventDefault();
      const rect = svg.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const zoomFactor = e.deltaY < 0 ? 1.12 : 0.89;
      const newScale = Math.min(2.4, Math.max(0.35, scale * zoomFactor));

      // 围绕鼠标指针缩放
      tx = mouseX - (mouseX - tx) * (newScale / scale);
      ty = mouseY - (mouseY - ty) * (newScale / scale);
      scale = newScale;
      updateTransform();
    };

    // 核心布局计算与渲染
    function layoutAndRender() {
      edgesGroup.replaceChildren();
      nodesGroup.replaceChildren();

      // 计算节点树的纵向排布
      let currentY = 40;
      const themeGap = 42;
      const argGap = 24;
      const evGap = 16;

      const rootX = 60;
      const rootW = 240;
      const rootH = 110;

      const themeX = 380;
      const themeW = 210;
      const themeH = 70;

      const argX = 680;
      const argW = 240;
      const argH = 60;

      const evX = 1010;
      const evW = 230;
      const evH = 48;

      const renderedNodes = [];
      const renderedEdges = [];

      // 遍历 Level 1 Themes
      const themes = rootData.children || [];
      const themeLayouts = [];

      themes.forEach((theme) => {
        const themeStartY = currentY;
        const argLayouts = [];

        if (!theme.collapsed) {
          (theme.children || []).forEach((arg) => {
            const argStartY = currentY;
            const evLayouts = [];

            if (!arg.collapsed) {
              (arg.children || []).forEach((evNode) => {
                const nodePos = {
                  data: evNode,
                  x: evX,
                  y: currentY,
                  w: evW,
                  h: evH,
                  level: 3
                };
                evLayouts.push(nodePos);
                renderedNodes.push(nodePos);
                currentY += evH + evGap;
              });
            }

            // 若有子节点，参数卡片 Y 轴居中于子节点群；否则按自身高度递增
            const argComputedY = evLayouts.length
              ? (evLayouts[0].y + evLayouts[evLayouts.length - 1].y + evH) / 2 - argH / 2
              : currentY;

            const argPos = {
              data: arg,
              x: argX,
              y: argComputedY,
              w: argW,
              h: argH,
              level: 2,
              childrenLayouts: evLayouts
            };
            argLayouts.push(argPos);
            renderedNodes.push(argPos);

            if (!evLayouts.length) {
              currentY += argH + argGap;
            } else {
              currentY = Math.max(currentY, argComputedY + argH + argGap);
            }

            // 连线：Argument -> Evidences
            evLayouts.forEach(evPos => {
              renderedEdges.push({
                fromX: argPos.x + argPos.w,
                fromY: argPos.y + argPos.h / 2,
                toX: evPos.x,
                toY: evPos.y + evPos.h / 2,
                fromData: arg,
                toData: evPos.data
              });
            });
          });
        }

        const themeComputedY = argLayouts.length
          ? (argLayouts[0].y + argLayouts[argLayouts.length - 1].y + argH) / 2 - themeH / 2
          : currentY;

        const themePos = {
          data: theme,
          x: themeX,
          y: themeComputedY,
          w: themeW,
          h: themeH,
          level: 1,
          childrenLayouts: argLayouts
        };
        themeLayouts.push(themePos);
        renderedNodes.push(themePos);

        if (!argLayouts.length) {
          currentY += themeH + themeGap;
        } else {
          currentY = Math.max(currentY, themeComputedY + themeH + themeGap);
        }

        // 连线：Theme -> Arguments
        argLayouts.forEach(aPos => {
          renderedEdges.push({
            fromX: themePos.x + themePos.w,
            fromY: themePos.y + themePos.h / 2,
            toX: aPos.x,
            toY: aPos.y + aPos.h / 2,
            fromData: theme,
            toData: aPos.data
          });
        });
      });

      // Root 居中于所有主题
      const rootComputedY = themeLayouts.length
        ? (themeLayouts[0].y + themeLayouts[themeLayouts.length - 1].y + themeH) / 2 - rootH / 2
        : 60;

      const rootPos = {
        data: rootData,
        x: rootX,
        y: rootComputedY,
        w: rootW,
        h: rootH,
        level: 0
      };
      renderedNodes.unshift(rootPos);

      // 连线：Root -> Themes
      themeLayouts.forEach(tPos => {
        renderedEdges.push({
          fromX: rootPos.x + rootPos.w,
          fromY: rootPos.y + rootPos.h / 2,
          toX: tPos.x,
          toY: tPos.y + tPos.h / 2,
          fromData: rootData,
          toData: tPos.data
        });
      });

      // 1. 绘制三次贝塞尔优雅连线（Zero Arrows，温润线条）
      renderedEdges.forEach(e => {
        const dx = (e.toX - e.fromX) * 0.52;
        const d = `M ${e.fromX} ${e.fromY} C ${e.fromX + dx} ${e.fromY}, ${e.toX - dx} ${e.toY}, ${e.toX} ${e.toY}`;
        const path = svgEl("path", {
          d,
          class: "sb-mm-edge-line",
          fill: "none"
        });
        edgesGroup.appendChild(path);
      });

      // 2. 绘制节点卡片
      renderedNodes.forEach(nodePos => {
        const { data, x, y, w, h, level } = nodePos;
        const g = svgEl("g", {
          class: `sb-mm-node-g sb-mm-level-${level}`,
          transform: `translate(${x}, ${y})`,
          "data-id": data.id,
          "data-level": level
        });

        const isMatched = searchQuery && (
          (data.label || "").toLocaleLowerCase().includes(searchQuery) ||
          (data.summary || "").toLocaleLowerCase().includes(searchQuery)
        );

        const card = svgEl("rect", {
          width: w,
          height: h,
          rx: level === 3 ? 6 : (level === 0 ? 12 : 8),
          class: `sb-mm-node-card ${isMatched ? "is-search-matched" : ""}`
        });
        g.appendChild(card);

        // 节点内容排版
        if (level === 0) {
          // Root 核心思想大卡
          const tag = svgEl("text", { x: 16, y: 24, class: "sb-mm-kicker" });
          tag.textContent = "全书核心主旨";
          const title = svgEl("text", { x: 16, y: 50, class: "sb-mm-root-title" });
          title.textContent = data.label.length > 12 ? data.label.slice(0, 11) + "…" : data.label;
          const sub = svgEl("text", { x: 16, y: 76, class: "sb-mm-root-sub" });
          const thesisText = data.thesis || data.summary || "";
          sub.textContent = thesisText.length > 18 ? thesisText.slice(0, 17) + "…" : thesisText;
          const sub2 = svgEl("text", { x: 16, y: 94, class: "sb-mm-root-sub" });
          sub2.textContent = thesisText.length > 18 ? thesisText.slice(17, 34) + "…" : "";

          g.append(tag, title, sub, sub2);
        } else if (level === 1) {
          // Theme 支柱主题
          const tag = svgEl("text", { x: 14, y: 20, class: "sb-mm-theme-tag" });
          tag.textContent = "思想支柱";
          const title = svgEl("text", { x: 14, y: 44, class: "sb-mm-theme-title" });
          title.textContent = data.label.length > 11 ? data.label.slice(0, 10) + "…" : data.label;

          const childCount = (data.children || []).length;
          const badge = svgEl("text", { x: 14, y: 60, class: "sb-mm-count-text" });
          badge.textContent = `${childCount} 项核心观点`;

          g.append(tag, title, badge);
        } else if (level === 2) {
          // Argument 核心观点
          const title = svgEl("text", { x: 14, y: 24, class: "sb-mm-arg-title" });
          title.textContent = data.label.length > 13 ? data.label.slice(0, 12) + "…" : data.label;
          const desc = svgEl("text", { x: 14, y: 44, class: "sb-mm-arg-desc" });
          const sumText = data.summary || "";
          desc.textContent = sumText.length > 15 ? sumText.slice(0, 14) + "…" : sumText;

          g.append(title, desc);
        } else {
          // Evidence 知识依据
          const icon = svgEl("text", { x: 12, y: 28, class: "sb-mm-ev-icon" });
          icon.textContent = "📚";
          const title = svgEl("text", { x: 32, y: 22, class: "sb-mm-ev-title" });
          title.textContent = data.label.length > 11 ? data.label.slice(0, 10) + "…" : data.label;
          const chTag = svgEl("text", { x: 32, y: 38, class: "sb-mm-ev-ch" });
          chTag.textContent = data.ci != null ? `原著第 ${data.ci + 1} 章证据` : "重点知识依据";

          g.append(icon, title, chTag);
        }

        // 折叠 / 展开微型交互按钮 (+ / −)
        const hasChildren = (data.children || []).length > 0;
        if (hasChildren && level > 0) {
          const btnG = svgEl("g", {
            class: "sb-mm-toggle-btn",
            transform: `translate(${w}, ${h / 2})`,
            cursor: "pointer"
          });
          const btnCircle = svgEl("circle", { r: 9, class: "sb-mm-btn-circle" });
          const btnText = svgEl("text", { x: 0, y: 4, "text-anchor": "middle", class: "sb-mm-btn-text" });
          btnText.textContent = data.collapsed ? "+" : "−";

          btnG.append(btnCircle, btnText);
          btnG.onclick = (ev) => {
            ev.stopPropagation();
            data.collapsed = !data.collapsed;
            saveMindMap(book, rootData);
            layoutAndRender();
          };
          g.appendChild(btnG);
        }

        // 点击卡片选中节点并唤起右侧信息面板
        g.onclick = () => {
          onSelect(data, "mindmap");
        };

        nodesGroup.appendChild(g);
      });

      updateTransform();
    }

    container.append(svg);
    wrap.appendChild(container);

    layoutAndRender();
    updateTransform();
  }


  /* ============================================================
     布局 2：树状世系图 (Hierarchical Family Tree Layout · 大字清晰化 & 交互拖拽)
     ============================================================ */
  function renderTreeCanvas(wrap, view, onSelect, filterCi, maxCi) {
    const rawNodes = view.nodes || [];
    const nodes = rawNodes.filter(n => (filterCi < 0 || n.ci === filterCi) && (maxCi >= 900 || n.ci == null || n.ci <= maxCi));
    const edges = view.edges || [];
    const svg = svgEl("svg", { class: "sb-explore-svg sb-explore-tree-svg", viewBox: "0 0 920 680" });

    // 计算分层高度
    const levels = view.levels || ["第一代", "第二代", "第三代", "第四代", "第五代", "第六代"];
    const rowH = 104;
    const startY = 48;

    // 按 level 分组节点并计算水平位置
    const levelGroups = new Map();
    nodes.forEach(n => {
      const lvl = n.level || 0;
      if (!levelGroups.has(lvl)) levelGroups.set(lvl, []);
      levelGroups.get(lvl).push(n);
    });

    const nodeCoords = new Map();
    levelGroups.forEach((groupNodes, lvl) => {
      const count = groupNodes.length;
      const y = startY + lvl * rowH;
      const totalW = 760;
      const stepX = totalW / (count + 1);
      groupNodes.forEach((n, idx) => {
        const x = 90 + stepX * (idx + 1);
        nodeCoords.set(n.id, { x, y });
      });
    });

    // 辅助转换屏幕像素坐标到 SVG 内部视口坐标
    function getSVGPoint(clientX, clientY) {
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const ctm = svg.getScreenCTM();
      if (ctm) {
        return pt.matrixTransform(ctm.inverse());
      }
      const rect = svg.getBoundingClientRect();
      const scaleX = 920 / (rect.width || 920);
      const scaleY = 680 / (rect.height || 680);
      return {
        x: (clientX - rect.left) * scaleX,
        y: (clientY - rect.top) * scaleY
      };
    }

    // 绘制连线
    const edgeEntries = [];
    const edgesGroup = svgEl("g", { class: "sb-tree-edges" });
    edges.forEach(e => {
      const path = svgEl("path", { class: "sb-tree-path", cursor: "pointer" });
      path.onclick = (ev) => {
        ev.stopPropagation();
        onSelect(e, "edge");
      };
      edgesGroup.appendChild(path);
      edgeEntries.push({ e, path });
    });
    svg.appendChild(edgesGroup);

    function updateEdgePaths() {
      edgeEntries.forEach(({ e, path }) => {
        const p1 = nodeCoords.get(e.from);
        const p2 = nodeCoords.get(e.to);
        if (!p1 || !p2) return;
        const midY = (p1.y + p2.y) / 2;
        path.setAttribute("d", `M ${p1.x} ${p1.y + 24} C ${p1.x} ${midY}, ${p2.x} ${midY}, ${p2.x} ${p2.y - 24}`);
      });
    }
    updateEdgePaths();

    // 绘制代际背景标签
    levels.forEach((lvlName, lvlIdx) => {
      const y = startY + lvlIdx * rowH;
      const text = svgEl("text", { x: 18, y: y + 4, class: "sb-tree-lvl-label" });
      text.textContent = lvlName;
      svg.appendChild(text);
    });

    // 绘制人物卡片节点 (136px 宽，步长间距完全不重叠，支持鼠标拖拽节点与位置微调)
    const nodesGroup = svgEl("g", { class: "sb-tree-nodes" });
    nodes.forEach(n => {
      const pt = nodeCoords.get(n.id);
      if (!pt) return;
      const cardG = svgEl("g", {
        transform: `translate(${pt.x}, ${pt.y})`,
        class: "sb-tree-node-card",
        "data-id": n.id,
        "data-label": n.label,
        cursor: "grab"
      });
      const rect = svgEl("rect", { x: -68, y: -24, width: 136, height: 48, rx: 8, class: "sb-tree-rect" });
      const isLongName = (n.label || "").length >= 8;
      const nameText = svgEl("text", {
        x: 0,
        y: -3,
        "text-anchor": "middle",
        class: "sb-tree-name" + (isLongName ? " is-long-name" : "")
      });
      nameText.textContent = n.label;
      const roleText = svgEl("text", { x: 0, y: 14, "text-anchor": "middle", class: "sb-tree-role" });
      roleText.textContent = n.role || "家族成员";
      cardG.append(rect, nameText, roleText);

      // 拖拽人物节点交互
      let isDragging = false;
      let startClientX = 0;
      let startClientY = 0;
      let startNodeX = pt.x;
      let startNodeY = pt.y;
      let hasMoved = false;

      const onMouseDown = (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        isDragging = true;
        hasMoved = false;
        startClientX = e.clientX;
        startClientY = e.clientY;
        const currPt = nodeCoords.get(n.id) || pt;
        startNodeX = currPt.x;
        startNodeY = currPt.y;
        setCssStylesSafe(cardG, { cursor: "grabbing" });
        cardG.classList.add("is-dragging");

        const onMouseMove = (me) => {
          if (!isDragging) return;
          const dx = me.clientX - startClientX;
          const dy = me.clientY - startClientY;
          if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
            hasMoved = true;
          }
          if (hasMoved) {
            const pStart = getSVGPoint(startClientX, startClientY);
            const pNow = getSVGPoint(me.clientX, me.clientY);
            const svgDx = pNow.x - pStart.x;
            const svgDy = pNow.y - pStart.y;
            const newX = Math.round(startNodeX + svgDx);
            const newY = Math.round(startNodeY + svgDy);
            nodeCoords.set(n.id, { x: newX, y: newY });
            cardG.setAttribute("transform", `translate(${newX}, ${newY})`);
            updateEdgePaths();
          }
        };

        const onMouseUp = () => {
          if (!isDragging) return;
          isDragging = false;
          setCssStylesSafe(cardG, { cursor: "grab" });
          cardG.classList.remove("is-dragging");
          window.removeEventListener("mousemove", onMouseMove);
          window.removeEventListener("mouseup", onMouseUp);

          if (!hasMoved) {
            onSelect(n, "node");
          }
        };

        window.addEventListener("mousemove", onMouseMove);
        window.addEventListener("mouseup", onMouseUp);
      };

      cardG.addEventListener("mousedown", onMouseDown);
      nodesGroup.appendChild(cardG);
    });
    svg.appendChild(nodesGroup);

    // 画布背景平移支持
    let isBgPanning = false;
    let bgStartX = 0;
    let bgStartY = 0;
    let scrollStartLeft = 0;
    let scrollStartTop = 0;

    svg.addEventListener("mousedown", (e) => {
      const isCard = e.target.closest && e.target.closest(".sb-tree-node-card");
      if (isCard) return;
      if (e.button !== 0) return;
      isBgPanning = true;
      bgStartX = e.clientX;
      bgStartY = e.clientY;
      scrollStartLeft = wrap.scrollLeft;
      scrollStartTop = wrap.scrollTop;
      setCssStylesSafe(wrap, { cursor: "grabbing" });

      const onBgMove = (me) => {
        if (!isBgPanning) return;
        const dx = me.clientX - bgStartX;
        const dy = me.clientY - bgStartY;
        wrap.scrollLeft = scrollStartLeft - dx;
        wrap.scrollTop = scrollStartTop - dy;
      };

      const onBgUp = () => {
        isBgPanning = false;
        setCssStylesSafe(wrap, { cursor: "" });
        window.removeEventListener("mousemove", onBgMove);
        window.removeEventListener("mouseup", onBgUp);
      };

      window.addEventListener("mousemove", onBgMove);
      window.addEventListener("mouseup", onBgUp);
    });

    wrap.appendChild(svg);
  }

  /* ============================================================
     布局 3：时间脉络线 (Timeline Layout · 左翼右翼交替律动)
     ============================================================ */
  function renderTimelineCanvas(wrap, view, onSelect, filterCi, maxCi, onOpenSource, book) {
    const rawNodes = view.nodes || [];
    const nodes = rawNodes.filter(n => (filterCi < 0 || n.ci === filterCi) && (maxCi >= 900 || n.ci == null || n.ci <= maxCi));
    const container = el("div", "sb-explore-timeline-flow");

    // 时间轴主骨干（居中贯穿主轴）
    const spine = el("div", "sb-timeline-spine");
    container.appendChild(spine);

    nodes.forEach((item, idx) => {
      const isLeft = idx % 2 === 0;
      const card = el("div", "sb-timeline-item " + (isLeft ? "is-left" : "is-right"));
      card.setAttribute("data-id", item.id);
      card.setAttribute("data-label", item.label);

      const dot = el("div", "sb-timeline-dot");
      const body = el("div", "sb-timeline-card-body");

      // 横向头部：左侧阶段与标题，右侧原著出处跳转
      const head = el("div", "sb-timeline-card-head");
      const headLeft = el("div", "sb-timeline-head-left");
      const phase = el("span", "sb-timeline-phase", item.phase || `阶段 ${idx + 1}`);
      const title = el("h4", "sb-timeline-title", item.label);
      headLeft.append(phase, title);

      if (item.time) {
        const time = el("span", "sb-timeline-time-badge", item.time);
        headLeft.appendChild(time);
      }
      head.appendChild(headLeft);

      if (onOpenSource && hasVerifiedSource(item.source, book)) {
        const chName = `第 ${item.ci + 1} 章`;
        const jumpBtn = el("button", "sb-timeline-source-btn", item.quote ? `原著出处 · ${chName}` : `原著 · ${chName}`);
        jumpBtn.type = "button";
        jumpBtn.onclick = (e) => {
          e.stopPropagation();
          onOpenSource(item.source.chapterIndex, item.source.quote);
        };
        head.appendChild(jumpBtn);
      }

      body.append(head);
      body.onclick = () => onSelect(item, "node");
      card.append(dot, body);
      container.appendChild(card);
    });

    wrap.appendChild(container);
  }

  /* ============================================================
     布局 4：有向机制因果图 (Directed Causal DAG Layout)
     ============================================================ */
  function renderDirectedCanvas(wrap, view, onSelect, filterCi) {
    const nodes = (view.nodes || []).filter(n => filterCi < 0 || n.ci == null || n.ci === filterCi);
    const edges = view.edges || [];
    const svg = svgEl("svg", { class: "sb-explore-svg", viewBox: "0 0 960 600" });

    const colLabels = view.levels || ["起点", "关联内容"];
    const colCount = Math.max(2, colLabels.length);
    const colX = Array.from({ length: colCount }, (_, i) => 130 + i * (700 / (colCount - 1)));

    // 绘制列层级标题徽章
    colLabels.forEach((title, idx) => {
      const hText = svgEl("text", {
        x: colX[idx],
        y: 30,
        "text-anchor": "middle",
        class: "sb-directed-col-title"
      });
      hText.textContent = title;
      svg.appendChild(hText);
    });

    const colNodes = Array.from({ length: colCount }, () => []);
    nodes.forEach(n => {
      const lvl = Math.min(colCount - 1, Math.max(0, n.level || 0));
      colNodes[lvl].push(n);
    });

    const nodeCoords = new Map();
    colNodes.forEach((list, colIdx) => {
      const count = list.length;
      const stepY = 480 / Math.max(1, count + 1);
      list.forEach((n, rowIdx) => {
        const x = colX[colIdx];
        const y = 75 + stepY * (rowIdx + 1);
        nodeCoords.set(n.id, { x, y });
      });
    });

    // 绘制连线
    const edgesG = svgEl("g", { class: "sb-directed-edges" });
    edges.forEach(e => {
      const p1 = nodeCoords.get(e.from);
      const p2 = nodeCoords.get(e.to);
      if (!p1 || !p2) return;
      const mx = (p1.x + p2.x) / 2;
      const d = `M ${p1.x + 88} ${p1.y} C ${mx} ${p1.y}, ${mx} ${p2.y}, ${p2.x - 88} ${p2.y}`;
      const path = svgEl("path", { d, class: "sb-directed-path" });
      edgesG.appendChild(path);
      const hit = svgEl("path", { d, class: "sb-directed-path-hit", role: "button", tabindex: "0", "aria-label": `${e.type || "关联"}：查看关系依据` });
      hit.onclick = (ev) => {
        ev.stopPropagation();
        onSelect(e, "edge");
      };
      hit.onkeydown = (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          hit.onclick(ev);
        }
      };
      edgesG.appendChild(hit);

      // 关系微标签
      if (e.type) {
        const my = (p1.y + p2.y) / 2;
        const tagG = svgEl("g", { class: "sb-edge-tag-wrap" });
        const tagText = svgEl("text", { x: mx, y: my + 3, "text-anchor": "middle", class: "sb-edge-tag" });
        tagText.textContent = e.type;
        tagG.appendChild(tagText);
        edgesG.appendChild(tagG);
      }
    });
    svg.appendChild(edgesG);

    // 绘制节点卡片 (176px 宽，两行文本智能换行)
    const nodesG = svgEl("g", { class: "sb-directed-nodes" });
    nodes.forEach(n => {
      const pt = nodeCoords.get(n.id);
      if (!pt) return;
      const gNode = svgEl("g", {
        transform: `translate(${pt.x}, ${pt.y})`,
        class: "sb-directed-node",
        "data-id": n.id,
        "data-label": n.label,
        cursor: "pointer"
      });
      const rect = svgEl("rect", { x: -88, y: -24, width: 176, height: 48, rx: 8, class: "sb-directed-rect" });
      gNode.appendChild(rect);

      // 智能分两行显示
      const label = n.label || "";
      let line1 = label;
      let line2 = "";
      if (label.includes("：")) {
        const parts = label.split("：");
        line1 = parts[0] + "：";
        line2 = parts.slice(1).join("：");
      } else if (label.includes(" / ")) {
        const parts = label.split(" / ");
        line1 = parts[0];
        line2 = parts.slice(1).join(" / ");
      } else if (label.length > 9) {
        line1 = label.slice(0, 8);
        line2 = label.slice(8);
      }

      if (line2) {
        const txt1 = svgEl("text", { x: 0, y: -4, "text-anchor": "middle", class: "sb-directed-text-line1" });
        txt1.textContent = line1;
        const txt2 = svgEl("text", { x: 0, y: 12, "text-anchor": "middle", class: "sb-directed-text-line2" });
        txt2.textContent = line2;
        gNode.append(txt1, txt2);
      } else {
        const txt = svgEl("text", { x: 0, y: 4, "text-anchor": "middle", class: "sb-directed-text" });
        txt.textContent = line1;
        gNode.appendChild(txt);
      }

      gNode.onclick = () => onSelect(n, "node");
      nodesG.appendChild(gNode);
    });
    svg.appendChild(nodesG);

    wrap.appendChild(svg);
  }

  /* ============================================================
     布局 5：关系网络图 (Concept & Person Relational Network)
     ============================================================ */
  function renderNetworkCanvas(wrap, view, onSelect, filterCi) {
    const nodes = (view.nodes || []).filter(n => filterCi < 0 || n.ci == null || n.ci === filterCi);
    const edges = view.edges || [];
    const svg = svgEl("svg", { class: "sb-explore-svg", viewBox: "0 0 1000 640" });

    // 环状均匀发散布局，充分利用画布高度防止底部裁切
    const total = Math.max(1, nodes.length);
    const rNet = 215;
    const cx = 500;
    const cy = 315;
    const coords = new Map();

    nodes.forEach((n, i) => {
      const ang = (i / total) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(ang) * rNet;
      const y = cy + Math.sin(ang) * rNet;
      coords.set(n.id, { x, y });
    });

    // 绘制连线
    const edgesG = svgEl("g", { class: "sb-net-edges" });
    edges.forEach(e => {
      const p1 = coords.get(e.from);
      const p2 = coords.get(e.to);
      if (!p1 || !p2) return;
      const line = svgEl("line", { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, class: "sb-net-line", cursor: "pointer" });
      line.onclick = (ev) => {
        ev.stopPropagation();
        onSelect(e, "edge");
      };
      edgesG.appendChild(line);
      if (e.type) {
        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2;
        const tagG = svgEl("g", { class: "sb-edge-tag-pill" });
        const tagBg = svgEl("rect", { x: mx - 32, y: my - 10, width: 64, height: 20, rx: 4, class: "sb-edge-tag-bg" });
        const t = svgEl("text", { x: mx, y: my + 4, "text-anchor": "middle", class: "sb-edge-tag" });
        t.textContent = e.type;
        tagG.append(tagBg, t);
        edgesG.appendChild(tagG);
      }
    });
    svg.appendChild(edgesG);

    // 绘制节点 (胶囊质感卡片，Songti 典雅字态)
    const nodesG = svgEl("g", { class: "sb-net-nodes" });
    nodes.forEach(n => {
      const pt = coords.get(n.id);
      if (!pt) return;
      const nodeG = svgEl("g", {
        transform: `translate(${pt.x}, ${pt.y})`,
        class: "sb-net-node",
        "data-id": n.id,
        "data-label": n.label,
        cursor: "pointer"
      });

      const label = n.label || "";
      const isLong = label.length > 7;
      const cardW = isLong ? 142 : 118;
      const cardH = isLong ? 44 : 38;

      const rect = svgEl("rect", {
        x: -cardW / 2,
        y: -cardH / 2,
        width: cardW,
        height: cardH,
        rx: cardH / 2,
        class: "sb-net-capsule"
      });
      nodeG.appendChild(rect);

      if (isLong && label.includes(" ")) {
        const parts = label.split(" ");
        const t1 = svgEl("text", { x: 0, y: -2, "text-anchor": "middle", class: "sb-net-label" });
        t1.textContent = parts[0];
        const t2 = svgEl("text", { x: 0, y: 13, "text-anchor": "middle", class: "sb-net-label-sub" });
        t2.textContent = parts.slice(1).join(" ");
        nodeG.append(t1, t2);
      } else if (isLong) {
        const t1 = svgEl("text", { x: 0, y: -2, "text-anchor": "middle", class: "sb-net-label" });
        t1.textContent = label.slice(0, 5);
        const t2 = svgEl("text", { x: 0, y: 13, "text-anchor": "middle", class: "sb-net-label-sub" });
        t2.textContent = label.slice(5);
        nodeG.append(t1, t2);
      } else {
        const text = svgEl("text", { x: 0, y: 4, "text-anchor": "middle", class: "sb-net-label" });
        text.textContent = label;
        nodeG.appendChild(text);
      }

      nodeG.onclick = () => onSelect(n, "node");
      nodesG.appendChild(nodeG);
    });
    svg.appendChild(nodesG);

    wrap.appendChild(svg);
  }

  /* ============================================================
     布局 6：方法实操流程图 (Step-by-Step Flowchart)
     ============================================================ */
  function renderFlowCanvas(wrap, view, onSelect) {
    const nodes = view.nodes || [];
    const container = el("div", "sb-explore-flowchart");

    nodes.forEach((n, i) => {
      const stepCard = el("div", "sb-flow-step-card");
      stepCard.setAttribute("data-id", n.id);
      stepCard.setAttribute("data-label", n.label);

      const header = el("div", "sb-flow-header");
      const badge = el("span", "sb-flow-badge", n.role || `第 ${i + 1} 步`);
      const title = el("strong", "sb-flow-title", n.label);
      header.append(badge, title);

      // 避免描述文字与标题机械重复
      let descText = n.desc || "";
      if (descText === n.label || descText.startsWith(n.label)) {
        descText = "遵照本步骤规范展开行动，在实际场景中识别心理阻碍并完成心智跃迁。";
      }

      const desc = el("p", "sb-flow-desc", descText);
      stepCard.append(header, desc);

      stepCard.onclick = () => {
        container.querySelectorAll(".sb-flow-step-card").forEach(el => el.classList.remove("is-selected"));
        stepCard.classList.add("is-selected");
        onSelect(n, "node");
      };

      container.appendChild(stepCard);

      if (i < nodes.length - 1) {
        const connector = el("button", "sb-flow-connector");
        connector.type = "button";
        connector.setAttribute("aria-label", "查看第 " + (i + 1) + " 步与第 " + (i + 2) + " 步的关系");
        connector.onclick = () => onSelect((view.edges || [])[i], "edge");
        connector.appendChild(el("span", "sb-flow-line"));
        container.appendChild(connector);
      }
    });

    wrap.appendChild(container);
  }

  /* ============================================================
     右侧详情抽屉 (Inspector Details Drawer · 适度丰富而干练)
     ============================================================ */


  /* ============================================================
     图解全书主渲染容器 (renderGraphExplore / renderVisualBook)
     ============================================================ */
  function renderGraphExplore(root, book, onOpenPoint, options = {}) {
    root.replaceChildren();

    const views = buildVisualBookViews(book);
    const hasSavedView = !!options.initialState?.activeViewId && views.some(v => v.id === options.initialState.activeViewId);
    let activeViewId = hasSavedView
      ? options.initialState.activeViewId
      : (views[0]?.id || "mindmap");
    let activeCi = Number.isInteger(options.initialState?.activeCi) ? options.initialState.activeCi : 0;
    let searchQuery = "";
    let chapterFilter = -1;
    let selectedEntity = hasSavedView ? (options.initialState?.selectedEntity || null) : null;
    let isInspectorCollapsed = !selectedEntity;

    function notifyStateChange() {
      if (options.onStateChange) {
        options.onStateChange({ activeViewId, activeCi, selectedEntity });
      }
    }

    // 顶层容器
    const container = el("section", "sb-explore");

    // 头部信息卡（明确图解全书定位，区别于本书概览与重点知识）
    const head = el("header", "sb-explore-head");
    const kicker = el("span", "sb-explore-kicker", "图解全书 · 思想结构与知识网络");
    const h2 = el("h2", null, book.title || "未命名书籍");
    const descP = el("p", "sb-explore-head-desc", "以多维交互画布呈现核心思想结构与内在联系。点击节点查看原著依据与深入解读。");
    head.append(kicker, h2, descP);

    // 导航标签栏
    const tabsBar = el("nav", "sb-explore-tabs");
    tabsBar.setAttribute("aria-label", "图解维度切换");

    // 工作区容器
    const workspace = el("div", "sb-explore-workspace");

    container.append(head, tabsBar, workspace);
    root.appendChild(container);

    // 鼠标在图解全书非画布区域（头部、标签栏、控制条、工具栏、边距）滚动时，确保能顺畅滚动外层正文页面
    container.addEventListener("wheel", (e) => {
      const target = e.target;
      if (!target) return;
      if (target.closest && (target.closest("svg.sb-mindmap-svg") || target.closest(".sb-radial-svg"))) return;
      const inspector = target.closest ? target.closest(".sb-explore-inspector") : null;
      if (inspector) {
        const canScrollUp = e.deltaY < 0 && inspector.scrollTop > 0;
        const canScrollDown = e.deltaY > 0 && (inspector.scrollTop + inspector.clientHeight < inspector.scrollHeight - 1);
        if (canScrollUp || canScrollDown) return;
      }
      const scrollParent = container.closest(".sb-book-main, .sb-content, [data-type='zhiku-view'] .view-content");
      if (scrollParent) {
        scrollParent.scrollTop += e.deltaY;
      }
    }, { passive: true });

    function updateInspectorCollapseUI(stageBody) {
      stageBody.classList.toggle("is-panel-collapsed", isInspectorCollapsed);
    }

    // 重新通过 AI 提炼导图
    async function triggerAiRegeneration() {
      if (!options.callAI || (options.aiReady && !options.aiReady())) {
        alert("请先在智库设置中配置或启用 AI 模型（支持 Ollama 本地模型或云端 API），即可一键重新提炼。");
        return;
      }

      const confirmed = typeof window.showRetroConfirm === "function"
        ? await window.showRetroConfirm({
            title: "重新提炼全书思维导图",
            badge: "AI 提炼",
            items: [
              `书籍：《${book.title}》`,
              "将根据真实章节结构与知识点重新生成三级思维导图",
              "提炼完成后将覆盖本地暂存的导图结构"
            ],
            question: "确定使用配置的 AI 模型重新提炼吗？",
            confirmText: "✦ 开始提炼",
            cancelText: "取消",
            danger: false
          })
        : window.confirm(
            `是否使用你配置的 AI 模型，根据《${book.title}》真实章节结构与知识点，重新提炼全书三级思维导图？\n\n提示：提炼完成后将覆盖本地暂存的导图结构。`
          );
      if (!confirmed) return;

      const noticeBar = el("div", "sb-at-notice-bar");
      noticeBar.append(
        el("span", "sb-at-notice-icon", "⏳"),
        el("span", "sb-at-notice-text", "正在调用模型提炼全书核心主旨与三级思想架构，请稍候…")
      );
      workspace.prepend(noticeBar);

      const chaptersSummary = (book.chapters || []).slice(0, 15).map((c, i) =>
        `第${i + 1}章《${c.t || ""}》：${c.summary || (c.pts?.[0]?.d || "")}`
      ).join("\n");

      const systemPrompt = `你是一位严谨的图书知识架构师。请根据用户提供的书籍章节概要，提炼出全书的【三级渐进思维导图】。
必须输出纯 JSON 格式，严禁出现任何包裹标记外文字。结构如下：
{
  "thesis": "全书一句话核心主旨（50字内）",
  "themes": [
    {
      "id": "t1",
      "label": "一级支柱主题名称（8字内）",
      "summary": "该主题核心内涵（40字内）",
      "arguments": [
        {
          "id": "a1",
          "label": "核心观点阐释（12字内）",
          "summary": "观点详细解释与逻辑推导（50字内）",
          "ci": 对应章节索引数字从0开始
        }
      ]
    }
  ]
}
要求：必须严格基于原著真实内容，提炼3-6个主要主题，严禁虚构书名或不存在的章节。`;

      try {
        const resp = await options.callAI(systemPrompt, `书名：《${book.title}》\n本书概览：${JSON.stringify(book.overview || {})}\n章节概要：\n${chaptersSummary}`, 1200);
        if (resp) {
          const cleaned = String(resp).trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
          const parsed = JSON.parse(cleaned);
          if (parsed && Array.isArray(parsed.themes) && parsed.themes.length) {
            const newTree = buildTreeFromCurated(book, parsed);
            saveMindMap(book, newTree);
            noticeBar.remove();
            renderMain();
            return;
          }
        }
      } catch (err) {
        console.error("AI regeneration failed:", err);
      }

      noticeBar.replaceChildren(
        el("span", "sb-at-notice-icon", "⚠️"),
        el("span", "sb-at-notice-text", "模型提炼未成功，已为你保留当前标准导图。可检查网络或 API 配置后重试。")
      );
      setTimeout(() => noticeBar.remove(), 4000);
    }

    // 渲染主流程
    function renderMain() {
      // 1. 刷新标签栏
      tabsBar.replaceChildren();
      views.forEach(v => {
        const tabBtn = el("button", "sb-explore-tab" + (v.id === activeViewId ? " on" : ""), v.label);
        tabBtn.type = "button";
        tabBtn.onclick = () => {
          activeViewId = v.id;
          selectedEntity = null;
          searchQuery = "";
          chapterFilter = -1;
          notifyStateChange();
          renderMain();
        };
        tabsBar.appendChild(tabBtn);
      });

      // 2. 找到当前活动视图
      const activeView = views.find(v => v.id === activeViewId) || views[0];

      // 3. 准备工作区
      workspace.replaceChildren();

      // 主体画布区 + 右侧详情抽屉
      const stageBody = el("div", "sb-explore-stage-body");
      const canvasWrap = el("div", "sb-explore-canvas-wrap");
      const inspector = el("aside", "sb-explore-inspector");

      canvasWrap.onclick = (e) => {
        const interactive = e.target.closest?.("[data-id], [data-ci], button, a, input, select, .sb-timeline-card-body, .sb-mm-node-g");
        if (!interactive) {
          onSelectEntity(null, null);
        }
      };

      stageBody.append(canvasWrap, inspector);
      workspace.appendChild(stageBody);
      updateInspectorCollapseUI(stageBody);

      // 渲染画布
      function renderCanvas() {
        canvasWrap.replaceChildren();

        const maxCi = 999;

        if (activeView.kind === "mindmap") {
          renderMindMapCanvas(
            canvasWrap,
            book,
            onSelectEntity,
            searchQuery,
            onOpenPoint,
            options.onOpenSource,
            options.callAI ? triggerAiRegeneration : null
          );
        } else if (activeView.kind === "characters" || activeView.kind === "tree") {
          renderTreeCanvas(canvasWrap, activeView, onSelectEntity, chapterFilter, maxCi);
        } else if (activeView.kind === "timeline") {
          renderTimelineCanvas(canvasWrap, activeView, onSelectEntity, chapterFilter, maxCi, options.onOpenSource, book);
        } else if (activeView.kind === "directed") {
          renderDirectedCanvas(canvasWrap, activeView, onSelectEntity, chapterFilter);
        } else if (activeView.kind === "flow") {
          renderFlowCanvas(canvasWrap, activeView, onSelectEntity);
        } else {
          renderNetworkCanvas(canvasWrap, activeView, onSelectEntity, chapterFilter);
        }

        applyFilterHighlights();
      }

      function onSelectEntity(entity, type) {
        selectedEntity = entity;
        inspector.replaceChildren();

        if (entity) {
          isInspectorCollapsed = false;
          updateInspectorCollapseUI(stageBody);
        } else {
          isInspectorCollapsed = true;
          updateInspectorCollapseUI(stageBody);
          stageBody.classList.remove("is-inspector-open");
          canvasWrap.querySelectorAll(".is-selected").forEach(n => n.classList.remove("is-selected"));
          canvasWrap.querySelectorAll(".is-connected").forEach(n => n.classList.remove("is-connected"));
          canvasWrap.querySelectorAll(".is-dimmed").forEach(n => n.classList.remove("is-dimmed"));
          return;
        }

        stageBody.classList.add("is-inspector-open");

        if (entity.id) {
          canvasWrap.querySelectorAll(".is-selected").forEach(n => n.classList.remove("is-selected"));
          canvasWrap.querySelectorAll(".is-connected").forEach(n => n.classList.remove("is-connected"));
          canvasWrap.querySelectorAll(".is-dimmed").forEach(n => n.classList.remove("is-dimmed"));

          const targetNode = canvasWrap.querySelector(`[data-id="${entity.id}"]`);
          if (targetNode) targetNode.classList.add("is-selected");

          const connectedIds = new Set();
          (activeView.edges || []).forEach(e => {
            if (e.from === entity.id) connectedIds.add(e.to);
            if (e.to === entity.id) connectedIds.add(e.from);
          });

          if (activeView.kind !== "flow" && activeView.kind !== "mindmap" && connectedIds.size > 0) {
            canvasWrap.querySelectorAll("[data-id]").forEach(nodeEl => {
              const nid = nodeEl.getAttribute("data-id");
              if (nid === entity.id) {
                nodeEl.classList.add("is-selected");
              } else if (connectedIds.has(nid)) {
                nodeEl.classList.add("is-connected");
              } else {
                nodeEl.classList.add("is-dimmed");
              }
            });
          }
        }

        renderEntityInspector(inspector, entity, type, book, onOpenPoint, options.onOpenSource, activeView, onSelectEntity);
      }

      function applyFilterHighlights() {
        if (!searchQuery) {
          canvasWrap.querySelectorAll(".is-filtered-out").forEach(n => n.classList.remove("is-filtered-out"));
          canvasWrap.querySelectorAll(".is-highlighted").forEach(n => n.classList.remove("is-highlighted"));
          return;
        }

        canvasWrap.querySelectorAll("[data-id], [data-label]").forEach(el => {
          const text = (el.getAttribute("data-label") || el.textContent || "").toLocaleLowerCase();
          if (text.includes(searchQuery)) {
            el.classList.add("is-highlighted");
            el.classList.remove("is-filtered-out");
          } else {
            el.classList.add("is-filtered-out");
            el.classList.remove("is-highlighted");
          }
        });
      }

      renderCanvas();
    }

    renderMain();
  }

  /* ============================================================
     右侧详情信息面板渲染 (Entity Inspector)
     支持 MindMap 节点、人物、事件、观点、证据与章节
     ============================================================ */
  function renderEntityInspector(aside, entity, type, book, onOpenPoint, onOpenSource, activeView, onSelectEntity) {
    const box = el("div", "sb-inspector-card");

    function makeHeader(kickerText) {
      const headRow = el("div", "sb-inspector-head-row");
      const kicker = el("span", "sb-inspector-kicker", kickerText);
      const closeBtn = el("button", "sb-inspector-close-btn", "✕");
      closeBtn.type = "button";
      closeBtn.title = "关闭详情";
      closeBtn.onclick = () => onSelectEntity(null, null);
      headRow.append(kicker, closeBtn);
      return headRow;
    }

    if (type === "mindmap") {
      const levelLabels = {
        core: "全书核心思想",
        theme: "核心思想支柱",
        argument: "重要观点与论证",
        evidence: "原著知识依据"
      };
      const kickerText = levelLabels[entity.role] || "思想导图节点";
      const title = el("h3", "sb-inspector-title", entity.label || "");
      const desc = el("p", "sb-inspector-desc", entity.summary || entity.thesis || "本书核心思想组成部分。");
      box.append(makeHeader(kickerText), title, desc);

      if (entity.connection) {
        const connBox = el("div", "sb-inspector-conn-box");
        connBox.append(
          el("span", "sb-inspector-card-kicker", "逻辑联系："),
          el("p", "sb-inspector-conn-text", entity.connection)
        );
        box.appendChild(connBox);
      }

      if (entity.quote) {
        const quoteBox = el("div", "sb-inspector-quote-box");
        quoteBox.append(
          el("span", "sb-inspector-card-kicker", "原著真实依据："),
          el("p", "sb-inspector-quote-text", `“${entity.quote}”`)
        );
        box.appendChild(quoteBox);
      }

      // 跳转按钮群
      const actionGroup = el("div", "sb-inspector-actions");

      if (Number.isInteger(entity.ci) && Number.isInteger(entity.pi)) {
        const pointBtn = el("button", "sb-explore-primary-btn", "在重点知识中查看");
        pointBtn.type = "button";
        pointBtn.onclick = () => onOpenPoint(entity.ci, entity.pi);
        actionGroup.appendChild(pointBtn);
      } else if (Number.isInteger(entity.ci)) {
        const pointBtn = el("button", "sb-explore-primary-btn", `学习第 ${entity.ci + 1} 章知识`);
        pointBtn.type = "button";
        pointBtn.onclick = () => onOpenPoint(entity.ci, 0);
        actionGroup.appendChild(pointBtn);
      }

      if (Number.isInteger(entity.ci) && onOpenSource) {
        const readBtn = el("button", "sb-explore-secondary-btn", `阅读原著对应章节`);
        readBtn.type = "button";
        readBtn.onclick = () => onOpenSource(entity.ci, entity.quote || "");
        actionGroup.appendChild(readBtn);
      }

      if (actionGroup.childElementCount) {
        box.appendChild(actionGroup);
      }

    } else if (type === "node") {
      const title = el("h3", "sb-inspector-title", entity.label || "");
      const desc = el("p", "sb-inspector-desc", entity.desc || entity.description || "本书数据中收录此实体。");
      box.append(makeHeader(entity.role || "实体"), title, desc);

      if (entity.quote) {
        const quoteBox = el("div", "sb-inspector-quote-box");
        quoteBox.append(
          el("span", "sb-inspector-card-kicker", "原著记述"),
          el("p", "sb-inspector-quote-text", entity.quote)
        );
        box.appendChild(quoteBox);
      }

      const relatedEdges = (activeView?.edges || []).filter(e => e.from === entity.id || e.to === entity.id);
      if (relatedEdges.length > 0) {
        const relGroup = el("div", "sb-inspector-rel-group");
        relGroup.appendChild(el("span", "sb-inspector-card-kicker", "关联实体："));
        const pillsWrap = el("div", "sb-inspector-pills");
        relatedEdges.forEach(e => {
          const isFrom = e.from === entity.id;
          const targetId = isFrom ? e.to : e.from;
          const targetNode = (activeView?.nodes || []).find(n => n.id === targetId);
          if (!targetNode) return;
          const pill = el("button", "sb-inspector-pill", `${targetNode.label} (${e.type || "关联"})`);
          pill.type = "button";
          pill.onclick = () => onSelectEntity(targetNode, "node");
          pillsWrap.appendChild(pill);
        });
        relGroup.appendChild(pillsWrap);
        box.appendChild(relGroup);
      }

      if (entity.ci != null) {
        const chName = book.chapters?.[entity.ci]?.t || `第 ${entity.ci + 1} 章`;
        const chMeta = el("button", "sb-inspector-source is-clickable");
        chMeta.type = "button";
        chMeta.append(el("span", null, `原著出处：${chName}`), el("span", "sb-source-action", "阅读原文"));
        chMeta.onclick = () => {
          if (onOpenSource) onOpenSource(entity.ci, entity.quote || "");
          else onOpenPoint(entity.ci, 0);
        };
        box.appendChild(chMeta);
      }

      if (Number.isInteger(entity.ci) && Number.isInteger(entity.pi)) {
        const learnBtn = el("button", "sb-explore-primary-btn", "进入重点知识学习");
        learnBtn.type = "button";
        learnBtn.onclick = () => onOpenPoint(entity.ci, entity.pi);
        box.appendChild(learnBtn);
      }

    } else if (type === "chapter") {
      const title = el("h3", "sb-inspector-title", entity.data?.t || "");
      const desc = el("p", "sb-inspector-desc", String(entity.data?.summary || `本章收录 ${(entity.data?.pts || []).length} 个核心知识要点。`).slice(0, 180));
      box.append(makeHeader(`第 ${entity.ci + 1} 章`), title, desc);

      if (entity.data?.pts?.length) {
        const ptList = el("div", "sb-inspector-sub-list");
        ptList.appendChild(el("span", "sb-inspector-card-kicker", "本章知识清单："));
        entity.data.pts.slice(0, 12).forEach((p, pi) => {
          const item = el("button", "sb-inspector-sub-item", p.k || `知识点 ${pi + 1}`);
          item.type = "button";
          item.onclick = () => onOpenPoint(entity.ci, pi);
          ptList.appendChild(item);
        });
        box.appendChild(ptList);
      }

      const actionGroup = el("div", "sb-inspector-actions");
      const readBtn = el("button", "sb-explore-primary-btn", "学习本章要点");
      readBtn.type = "button";
      readBtn.onclick = () => onOpenPoint(entity.ci, 0);
      actionGroup.appendChild(readBtn);
      box.appendChild(actionGroup);

    } else if (type === "edge") {
      const title = el("h3", "sb-inspector-title", `关系：${entity.type || "关联"}`);
      const desc = el("p", "sb-inspector-desc", entity.description || "本书数据中记录了这段关联。");
      box.append(makeHeader("关系关联脉络"), title, desc);
      if (hasVerifiedSource(entity.source, book)) {
        box.appendChild(el("p", "sb-inspector-quote-text", entity.source.quote));
        if (onOpenSource) {
          const sourceBtn = el("button", "sb-inspector-source is-clickable", "查看原著依据");
          sourceBtn.type = "button";
          sourceBtn.onclick = () => onOpenSource(entity.source.chapterIndex, entity.source.quote);
          box.appendChild(sourceBtn);
        }
      }
    }

    aside.appendChild(box);
  }

  // 保持向后兼容：导出 renderCognitiveMap, renderGraphExplore, renderVisualBook, buildVisualBookViews, buildGraphExploreViews
  function renderCognitiveMap(root, book, onOpenPoint, options) {
    renderGraphExplore(root, book, onOpenPoint, options);
  }

  const renderVisualBook = renderGraphExplore;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      renderCognitiveMap,
      renderGraphExplore,
      renderVisualBook,
      buildVisualBookViews,
      buildGraphExploreViews,
      getOrBuildMindMap,
      synthesizeMindMap
    };
  }
  if (typeof window !== "undefined") {
    window.SBRenderCognitiveMap = renderCognitiveMap;
    window.SBRenderGraphExplore = renderGraphExplore;
    window.SBRenderVisualBook = renderVisualBook;
    window.SBBuildGraphExploreViews = buildVisualBookViews;
    window.SBBuildVisualBookViews = buildVisualBookViews;
  }
})();
