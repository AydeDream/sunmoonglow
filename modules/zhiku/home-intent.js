/* 首页提问分流，网页端与插件端共用。只识别明确表达的意图，其他问题仍交给藏书检索。 */
(function () {
  function classifyHomeIntent(question) {
    const q = String(question || "").trim().replace(/\s+/g, "");
    const product = /智库|这个应用|这个插件|技能库|能力训练|智囊团|书架|知识图谱|思想会客厅|复习/;
    const usage = /是什么|是干什么|干什么用|怎么用|如何用|怎样用|怎么使用|如何使用|怎样使用|使用什么|用什么|有什么用|能做什么|可以做什么|能解决|可以帮|能帮|如何开始|从哪开始|怎么操作|使用方法|使用教程|使用说明|功能是什么|举个例子|举例|实例/;
    if (product.test(q) && (usage.test(q) || q.includes("追问："))) return "usage";
    if (/问问智囊团|请(智囊|几位|不同的人)|听听.*(看法|意见|观点)|让.*智囊.*(分析|讨论)|(?:想听|想看|看看|希望|需要|从|请).{0,8}(?:不同|多个|多种|几种)(?:的)?(?:角度|观点|看法|视角)/.test(q)) return "perspectives";
    if (/(我|我的|自己|孩子|伴侣|同事|团队|客户|项目|最近|现在|正在|遇到|纠结|犹豫|不知道|卡住|怎么办|怎么处理|怎么解决|如何应对)/.test(q)) return "problem";
    return "knowledge";
  }
  function contextualHomeQuestion(question, previous) {
    const q = String(question || "").trim();
    const last = (previous || []).slice(-1)[0];
    if (!last || q.length > 36 || !/^(那|它|这个|这些|刚才|你说的|具体|比如|举个例子|举例|为什么|怎么|如何|还有|如果)/.test(q)) return q;
    const topic = String(last.context || last.question || "").match(/能力训练|技能库|智囊团|知识图谱|思想会客厅|书架|复习/);
    return (topic ? topic[0] : String(last.question || "")) + "；追问：" + q;
  }
  function homeProductAnswer(question) {
    const q = String(question || "");
    const skills = q.includes("技能库") || q.includes("能力训练");
    const advisors = q.includes("智囊团");
    const example = /例子|举例|实例|比如|工作|场景/.test(q);
    const pages = [
      ["书架", "书架是做什么的", "书架集中放你导入的书。打开一本书，可以查看总览、章节知识和方法；想继续读原文，也从这本书进入。", "shelf"],
      ["知识图谱", "知识图谱是做什么的", "知识图谱把当前藏书中的知识点放在同一张图上，适合从一个概念出发，查看它与其他内容的联系。", "graph"],
      ["思想会客厅", "思想会客厅是做什么的", "思想会客厅让不同书籍的观点围绕同一个问题相遇。写下想讨论的话题，再查看各本书带来的视角。", "salon"],
      ["复习", "复习页是做什么的", "复习页帮你回看已经学过的知识点。打开后按当天的提示复习，记录自己记住了多少。", "review"]
    ];
    const page = pages.find(([name]) => q.includes(name) && !skills && !advisors);
    if (page) return { title: page[1], body: page[2], target: page[3], targetLabel: "打开" + page[0], showSkills: false, showAdvisors: false };
    if (skills && !advisors) return {
      title: example ? "拿工作问题举例" : "能力训练是什么",
      body: example
        ? "能力训练可以让你练习真实工作处境。比如主管临时加派任务，你可以先尝试回应，听对方怎么接，再调整说法；练完会看到不同做法的效果与局限。"
        : "能力训练让你选一个想提升的方向，在具体情境中练习回应，经过两轮互动再看反馈。原有的书中方法保存在页面下方的「方法资源」里。",
      showSkills: true, showAdvisors: false
    };
    if (advisors && !skills) return {
      title: "智囊团是什么",
      body: "智囊团让你带着同一个问题，听一位顾问深入分析，或请至少两位顾问从不同角度讨论。进入后先选人、核对问题，再发起对谈。",
      showSkills: false, showAdvisors: true
    };
    return {
      title: "这样使用智库",
      body: "把眼前的具体问题写在这里，智库会先找相关的书中线索和方法。想练习实际回应，就去能力训练；想听几种不同看法，就带着问题进入智囊团。",
      showSkills: true, showAdvisors: true
    };
  }
  if (typeof module !== "undefined" && module.exports) module.exports = { classifyHomeIntent, contextualHomeQuestion, homeProductAnswer };
  if (typeof window !== "undefined") {
    window.SBClassifyHomeIntent = classifyHomeIntent;
    window.SBContextualHomeQuestion = contextualHomeQuestion;
    window.SBHomeProductAnswer = homeProductAnswer;
  }
})();
