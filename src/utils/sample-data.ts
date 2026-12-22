function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function addDays(date: string, amount: number): string {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + amount);
  return formatDateKey(d);
}

function getWeekStart(date: string): string {
  const d = new Date(`${date}T12:00:00`);
  const mondayOffset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - mondayOffset);
  return formatDateKey(d);
}

export function getDefaultSampleData(todayStr: string, includeDemo = false) {
  // 零售版首次使用保持空白；只有显式执行“恢复出厂默认演示数据”才注入样例。
  if (!includeDemo) {
    return {
      projects: [],
      tasks: [],
      notes: [],
      monthPlans: [],
      weekPlans: [],
      trash: [],
      compassGoals: [],
      yearPlans: [],
    };
  }
  const curMonth = todayStr.slice(0, 7);
  const weekStart = getWeekStart(todayStr);
  const rawWeekEnd = addDays(weekStart, 6);
  const weekEnd = todayStr === rawWeekEnd ? addDays(todayStr, 6) : rawWeekEnd;
  // 本周：始终取明日，保证演示数据在任意一天（含周日）点击「本周」都有专属任务
  const thisWeekDue = addDays(todayStr, 1);
  // 本月：本周之后的有效日期；若月末不足则顺延到 weekEnd 后 3 天，保证「本月」始终有数据
  const daysInCurMonth = new Date(
    Number(curMonth.slice(0, 4)),
    Number(curMonth.slice(5, 7)),
    0
  ).getDate();
  const calMonthEnd = `${curMonth}-${String(daysInCurMonth).padStart(2, '0')}`;
  const thisMonthDue = weekEnd < calMonthEnd ? addDays(weekEnd, 1) : addDays(weekEnd, 3);
  // 非本月的其他：在本月样例后再顺延 30 天
  const otherMonthDue = addDays(thisMonthDue, 30);

  return {
    projects: [
      {
        id: 'p1',
        title: '💼 职场与日常工作',
        description: '本职工作事项推进、日常周报汇报与业务技能提升。',
      },
      {
        id: 'p2',
        title: '📚 学习与个人成长',
        description: '经典好书精读摘记、常用英语单词打卡与个人素养充实。',
      },
      {
        id: 'p3',
        title: '🏡 家庭与日常生活',
        description: '居室收纳整理、食材日用品采购备忘与温馨生活点滴。',
      },
      {
        id: 'p4',
        title: '🏃 健康与运动休闲',
        description: '早睡早起规律作息、晨间慢跑锻炼与周末身心放松。',
      },
    ],
    tasks: [
      { id: 't_today_1', title: '每天坚持背 30 个常用英语单词打卡', done: false, due: todayStr, projectId: 'p2' },
      { id: 't_today_2', title: '预约周末去社区口腔门诊洗牙检查', done: false, due: todayStr, projectId: 'p3' },
      { id: 't_week_1', title: '整理本周工作周报与下周待推进事项', done: false, due: thisWeekDue, projectId: 'p1' },
      { id: 't_month_1', title: '核对整理本月报销单据发票并提交系统', done: false, due: thisMonthDue, projectId: 'p1' },
      { id: 't_other_1', title: '精读完一本人文温情好书并写简短读书感悟', done: false, due: otherMonthDue, projectId: 'p2' },
      { id: 't_week_2', title: '周末深层清洁整理衣柜，换洗当季床单被罩', done: false, due: thisWeekDue, projectId: 'p3' },
      { id: 't_month_2', title: '晨间 30 分钟户外慢跑或快走体能打卡', done: false, due: thisMonthDue, projectId: 'p4' },
      { id: 't_other_2', title: '周末约好友一起去近郊公园野餐漫步', done: false, due: otherMonthDue, projectId: 'p4' },
      { id: 't_done_1', title: '去生鲜超市采购本周新鲜蔬菜、水果与牛奶', done: true, due: todayStr, projectId: 'p3' },
    ],
    notes: [
      {
        id: 'n_creation_1',
        title: '家庭拿手菜烹饪心得：慢炖牛肉的香气秘诀',
        tag: '创作',
        category: '创作',
        body: '慢炖牛肉想要软烂入味、汤汁醇厚不柴，关键在于选肉、去腥、炒糖色与火候四个环节。\n\n一、选材与预处理\n优先选带一点筋膜和薄油花的坑腩或牛肋条，顺纹切大块（炖煮后会缩水约三分之一）。冷水下锅，放几片生姜、两段大葱和一勺料酒，中火慢慢逼出血沫后捞出，用温水冲净表面浮沫，切忌用冷水激肉，否则肉纤维骤然收紧容易发柴。\n\n二、香料与增香秘诀\n热锅少油，下冰糖小火炒至琥珀色起细泡，倒入牛肉迅速翻炒裹上糖色；再下姜片、蒜瓣、八角一颗、香叶两片、一小段桂皮与少许干辣椒炒出香气。沿锅边淋一圈生抽与半勺老抽提色，随后倒入没过牛肉的热水。\n\n三、软烂关键与收汁\n加两片干山楂或半罐清爽型啤酒，能让牛筋更快软糯且多一层麦香。转最小火盖盖慢炖 90 分钟，最后 20 分钟放入胡萝卜与白萝卜块，出锅前调盐并开大火收浓汤汁。撒一把葱花，汤汁拌米饭堪称一绝。',
        updated: Date.now() - 1000 * 60 * 30,
      },
      {
        id: 'n_creation_2',
        title: '读书札记：那些让人心头一暖的生活好文字',
        tag: '创作',
        category: '创作',
        body: '最近重读了几本慢节奏的生活随笔，合上书时忽然觉得，真正能安抚人心的文字往往并不宏大，而是把寻常烟火写得有温度、有回响。\n\n一、把日子过成具体的细节\n“生活不在遥远的别处，就在每一个认真把饭做热、把地扫净、把觉睡足的平凡日子里。”以前总以为必须完成某件大事才算没虚度时光，后来才明白，清晨拉开窗帘那一刻的光线、傍晚楼下飘来的炒菜香、睡前翻完的十页书，本身就是生活最扎实的质地。\n\n二、允许自己慢半拍\n焦虑常常来自于总想在一天里解决未来一年的问题。其实许多困扰不需要立刻得出标准答案，先把眼前的这一步走稳，把今天能做好的两三件小事落地，心就会自然静下来。\n\n三、留白比填满更重要\n无论是日程表还是房间，都要留出一点不被占满的空隙。留白处不是浪费，而是灵感、休息与好心情得以落脚的地方。脚步从容一些，生活就会温柔地回应你。',
        updated: Date.now() - 1000 * 60 * 90,
      },
      {
        id: 'n_creation_3',
        title: '周末近郊自然徒步与轻露营装备备忘指南',
        tag: '创作',
        category: '创作',
        body: '周末不想跑太远，挑一条 6~10 公里的近郊山林步道，上午徒步吸氧、午后在树荫草坪轻露营歇脚，是性价比最高的充电方式。整理一份反复验证过的轻量化备忘清单：\n\n一、穿着与随身核心\n1. 防滑缓震徒步鞋 + 吸汗厚袜，避免新鞋磨脚；\n2. 速干内搭 + 轻薄防风外套，山间背阴处温差大，随时好穿脱；\n3. 20L 轻量双肩包、防晒帽、墨镜、驱蚊喷雾与两片创可贴。\n\n二、补给与轻露营小物\n1. 750ml 保温壶装热水，另备一瓶电解质水；\n2. 便携蛋卷桌或轻质折叠椅、防潮野餐垫，找一片平整树荫就能立刻舒展下来；\n3. 简餐带三明治、洗净的水果、坚果和一包挂耳咖啡，热腾腾冲一杯在山风里喝格外惬意。\n\n三、无痕山林小约定\n随身多带两个厚实垃圾袋，离开时把果皮纸屑全部带回城区分类投放。轻装简行，在山风与树影间重新找回呼吸的节奏。',
        updated: Date.now() - 1000 * 60 * 180,
      },
      {
        id: 'n_insp_1',
        title: '职场向上沟通与高效协作的 3 个实用技巧',
        tag: '灵感',
        category: '灵感',
        body: '复盘最近几个跨团队协作项目，发现同样一件事，沟通方式不同，推进效率能差出一倍。提炼出 3 条最值得长期复用的习惯：\n\n1. 结论先行，再补背景\n汇报或求助时，第一句话先说清“当前结果 / 核心诉求 / 需要对方拍板的选项”，再按需要补充原因和细节。避免铺垫五分钟才说到重点，对方听得累，自己也容易跑偏。\n\n2. 带着备选方案去提问题\n遇到卡点不要只抛一句“这里做不了怎么办”，而是尽量准备 A / B 两套备选思路，并写明各自的利弊和自己的倾向建议。把开放题变成选择题，协作阻力会小很多。\n\n3. 关键节点用文字留痕确认\n口头对齐完需求、排期或分工后，顺手在群里发一段三行以内的纪要：“本次确认：1）…… 2）…… 3）预计周四前交付”。既避免后续理解偏差，也能让所有人安心。',
        updated: Date.now() - 1000 * 60 * 360,
      },
      {
        id: 'n_insp_2',
        title: '打造朝气阳光阳台的绿植养护与选配清单',
        tag: '灵感',
        category: '灵感',
        body: '想把家里的小阳台打理成一推门就心情变好的绿意角落，选对皮实好养的品种比频繁折腾更重要。按光照和养护难度整理了一组新手友好搭配：\n\n1. 龟背竹（视觉主角 · 耐半阴）\n叶片舒展有呼吸感，放在散射光充足的角落就能长得很精神。见干见湿浇水，每周用湿布擦一次叶面灰尘，光泽感立刻出来。\n\n2. 白掌（自带浇水提醒 · 室内友好）\n非常省心，缺水时叶片会微微低垂“喊渴”，浇透水两小时后又挺拔如初，花期还会抽出素雅的白色佛焰苞。\n\n3. 薄荷与迷迭香（实用香草 · 喜阳光）\n摆在阳光最好的窗台边，通风良好、干透浇透就长得飞快。午后摘两片薄荷泡柠檬气泡水，或者煎牛排时剪一枝迷迭香，生活幸福感瞬间拉满。\n\n小贴士：花盆尽量统一成暖陶土或米白色系，整体视觉会清爽高级很多。',
        updated: Date.now() - 1000 * 60 * 500,
      },
      {
        id: 'n_insp_3',
        title: '坚持早睡早起两周后，身体状态的真实变化记录',
        tag: '灵感',
        category: '灵感',
        body: '以前总觉得晚上十一二点之后才属于自己，结果越熬越刷手机、第二天上午又昏沉低效。这两周试着把作息往回调了 1 小时（23:00 上床、07:00 起床），记录几个最直观的体感变化：\n\n1. 晨间多了 40 分钟完全属于自己的黄金时间\n不赶地铁、不刷消息，起床先喝一杯温开水，拉伸 5 分钟，再坐下来看几页书或写下今天最重要的三件待办。带着掌控感开启一天，整天的焦躁感都少了一大半。\n\n2. 下午不再靠浓咖啡硬撑\n以前下午两三点眼皮打架，现在睡够 7.5~8 小时后，午后小憩 15 分钟就能恢复清醒，注意力持续时间明显拉长。\n\n3. 帮自己顺利入睡的 3 个小开关\n22:30 把手机放到客厅充电、卧室只留一盏暖黄小夜灯、用 3 分钟把脑子里盘旋的琐事写进「随手记录」清空大脑——不靠意志力硬扛，反而更容易自然困意袭来。',
        updated: Date.now() - 1000 * 60 * 720,
      },
    ],
    monthPlans: [
      {
        id: 'mp_1',
        title: '完成本月业务述职梳理与重要项目复盘',
        month: curMonth,
        due: '本月中旬',
        progress: 70,
        status: '进行中',
        category: '工作',
        parentYearPlanId: 'yp_1',
      },
      {
        id: 'mp_2',
        title: '每天早起 20 分钟晨读，本月读完 1 本好书',
        month: curMonth,
        due: '本月下旬',
        progress: 60,
        status: '进行中',
        category: '学习',
        parentYearPlanId: 'yp_2',
      },
      {
        id: 'mp_3',
        title: '深度整理收纳一次家庭起居室与换季衣物',
        month: curMonth,
        due: '本月末',
        progress: 85,
        status: '进行中',
        category: '生活',
        parentYearPlanId: 'yp_3',
      },
      {
        id: 'mp_4',
        title: '每周二、四、六慢跑 3 公里并打卡记录',
        month: curMonth,
        due: todayStr,
        progress: 100,
        status: '已达成',
        category: '健康',
        parentYearPlanId: 'yp_4',
      },
    ],
    weekPlans: [
      {
        id: 'wp_sch_1',
        title: '晨跑 3 公里与体能核心拉伸放松',
        due: todayStr,
        parentMonthPlanId: 'mp_4',
        parentYearPlanId: 'yp_4',
        status: '已完成',
        done: true,
        category: '健康',
      },
      {
        id: 'wp_sch_2',
        title: '精读好书第 1~3 章并摘记生活金句',
        due: thisWeekDue,
        endDate: addDays(thisWeekDue, 3),
        duration: 5,
        parentMonthPlanId: 'mp_2',
        parentYearPlanId: 'yp_2',
        status: '进行中',
        done: false,
        category: '学习',
      },
      {
        id: 'wp_sch_3',
        title: '整理本周工作周报与下周待推进事项',
        due: thisWeekDue,
        parentMonthPlanId: 'mp_1',
        parentYearPlanId: 'yp_1',
        status: '进行中',
        done: false,
        category: '工作',
      },
      {
        id: 'wp_sch_4',
        title: '去生鲜超市采购新鲜食材，给阳台绿植浇水',
        due: thisWeekDue,
        parentMonthPlanId: 'mp_3',
        parentYearPlanId: 'yp_3',
        status: '进行中',
        done: false,
        category: '生活',
      },
      {
        id: 'wp_sch_5',
        title: '下班后和朋友约一场羽毛球运动',
        due: thisMonthDue,
        parentMonthPlanId: 'mp_4',
        parentYearPlanId: 'yp_4',
        status: '进行中',
        done: false,
        category: '健康',
      },
    ],
    trash: [
      {
        id: 'trash_demo_1',
        kind: 'task',
        collection: 'tasks',
        itemId: 't_trash_1',
        label: '待办',
        title: '取干洗店送洗的冬季外套',
        deletedAt: Date.now() - 3600000 * 5,
        record: {
          id: 't_trash_1',
          title: '取干洗店送洗的冬季外套',
          done: false,
          due: todayStr,
        },
      },
      {
        id: 'trash_demo_2',
        kind: 'note',
        collection: 'notes',
        itemId: 'n_trash_1',
        label: '灵感/创作',
        title: '朋友推荐的周末近郊农场露营地',
        deletedAt: Date.now() - 3600000 * 8,
        record: {
          id: 'n_trash_1',
          title: '朋友推荐的周末近郊农场露营地',
          tag: '灵感',
          category: '灵感',
          body: '朋友推荐的一处近郊草坪露营地，适合周末带家人去晒太阳散心。',
          updated: Date.now() - 3600000 * 20,
        },
      },
    ],
    compassGoals: [
      {
        id: 'cg_1',
        category: '职场与工作',
        title: '认真做好本职工作，稳步提升专业技能与收入',
        target: '按时交付工作事项，持续学习提升业务素养',
        progress: 85,
        weight: 25,
      },
      {
        id: 'cg_2',
        category: '学习与知见',
        title: '保持阅读与求知欲，每月精读一本温情人文字',
        target: '坚持每日晨读与知识摘抄，充实内心世界',
        progress: 70,
        weight: 20,
      },
      {
        id: 'cg_3',
        category: '健康与体魄',
        title: '规律作息早睡早起，坚持每周有氧运动与慢跑',
        target: '每周运动3次，夜间11点入眠，保持充沛体力',
        progress: 75,
        weight: 25,
      },
      {
        id: 'cg_4',
        category: '家庭与温情',
        title: '用心陪伴家人朋友，用心经营居室的整洁温馨',
        target: '常做可口饭菜，多关心家人，珍惜相聚时光',
        progress: 80,
        weight: 15,
      },
      {
        id: 'cg_5',
        category: '生活与从容',
        title: '周末走向大自然，用心感知四季与生活微小确幸',
        target: '定期去公园漫步徒步，享受平静放松的慢时光',
        progress: 65,
        weight: 15,
      },
    ],
    yearPlans: [
      {
        id: 'yp_1',
        year: new Date().getFullYear(),
        title: '顺利达成职场晋升，年终绩效考核拿到良好评级',
        category: '工作',
        target: '提升核心业务熟练度，做好日常项目交付与汇报',
        progress: 80,
        status: '进行中',
      },
      {
        id: 'yp_2',
        year: new Date().getFullYear(),
        title: '全年精读 12 本人文与成长好书，做好读书手账',
        category: '学习',
        target: '每月读完一本好书并整理精彩摘抄，充实自我认知',
        progress: 65,
        status: '进行中',
      },
      {
        id: 'yp_3',
        year: new Date().getFullYear(),
        title: '用心经营温馨家庭生活，学会 5 道拿手家常新菜',
        category: '生活',
        target: '定期居家收纳整理，周末为家人做一桌可口饭菜',
        progress: 60,
        status: '进行中',
      },
      {
        id: 'yp_4',
        year: new Date().getFullYear(),
        title: '保持规律作息早睡早起，坚持每周慢跑 3 次好体能',
        category: '健康',
        target: '每周运动 3 次，体检各项健康指标保持正常平稳',
        progress: 75,
        status: '进行中',
      },
    ],
  };
}
