export type SkillTone = 'sage' | 'clay' | 'gold' | 'moss';

export type Skill = {
  id: string;
  title: string;
  en: string;
  subtitle: string;
  description: string;
  practice: string;
  noteSlug?: string;
  noteLabel?: string;
};

export type SkillStage = {
  id: string;
  index: string;
  title: string;
  en: string;
  tone: SkillTone;
  motto: string;
  skills: Skill[];
};

export const skillStages: SkillStage[] = [
  {
    id: 'input',
    index: '01',
    title: '输入',
    en: 'INPUT',
    tone: 'sage',
    motto: '带着问题和节律，把信息请进来',
    skills: [
      {
        id: 'metacognition',
        title: '元认知',
        en: 'Metacognition',
        subtitle: '先看见自己怎么学',
        description:
          '学习前问目标，学习中察状态，学习后做复盘。元认知不会替你解题，却是整套学习系统的总开关：它让你知道此刻用的方法到底有没有用。',
        practice: '开始前写下一句话：这次要解决什么？结束后再写：哪里懂了、哪里还卡、下次换什么。',
        noteSlug: 'metacognition',
        noteLabel: '元认知：学会“看见自己怎么学”',
      },
      {
        id: 'deep-work',
        title: '深度工作',
        en: 'Deep Work',
        subtitle: '给注意力留块安静的地方',
        description:
          '在无干扰的状态下做高认知负荷的事。一个小时真正不被打断的思考，常常抵得上一上午心不在焉的忙碌。',
        practice: '把手机放到够不着的地方，定一个 50 分钟的时间块，桌上只留当前任务需要的东西。',
        noteSlug: 'deep-work',
        noteLabel: '深度工作：给注意力留一块安静的地方',
      },
      {
        id: 'pomodoro',
        title: '番茄节奏',
        en: 'Pomodoro',
        subtitle: '25 分钟不是魔法，是边界',
        description:
          '用一个明确的小时间盒启动学习，再用真正的休息保护下一轮专注。它的价值不在数字，而在“有边界的专注 + 有质量的休息”。',
        practice: '选一件具体小事，开一个 25 分钟计时；期间冒出的杂念先写到纸上，铃响再处理。',
        noteSlug: 'pomodoro',
        noteLabel: '番茄工作法：25 分钟不是魔法，是边界',
      },
    ],
  },
  {
    id: 'process',
    index: '02',
    title: '加工',
    en: 'PROCESS',
    tone: 'clay',
    motto: '用自己的话，把信息变成理解',
    skills: [
      {
        id: 'feynman',
        title: '费曼技巧',
        en: 'Feynman Technique',
        subtitle: '讲给外行听',
        description:
          '假装给一个完全不懂的人讲解，用简单的词和例子说出因果。卡壳的地方会暴露真正的知识缺口，逼你回去只补那一块。',
        practice: '选今天学过的一个概念，合上书讲十二分钟，圈出说不清的地方，回查后再讲一遍。',
        noteSlug: 'feynman-technique',
        noteLabel: '费曼技巧：讲不明白，就是还没学会',
      },
      {
        id: 'zettelkasten',
        title: '卡片盒笔记',
        en: 'Zettelkasten',
        subtitle: '让笔记彼此说话',
        description:
          '一张卡片只写一个念头，用自己的话写，然后链接到已有的卡片。知识不是收进文件夹，而是在连接中慢慢长成可以写作的网络。',
        practice: '把最近读到的一个观点写成一张卡，再给它找至少一张已有卡片作为邻居，说清两者关系。',
        noteSlug: 'zettelkasten',
        noteLabel: '卡片盒笔记法：让笔记彼此说话',
      },
      {
        id: 'cornell',
        title: '康奈尔笔记',
        en: 'Cornell Notes',
        subtitle: '一张纸装下输入与反思',
        description:
          '把页面分为笔记、线索与总结三块：记录时留住信息，之后用线索栏自测，用总结栏压成自己的理解。',
        practice: '下次上课或阅读时，先画三栏；结束后遮住笔记栏，只看线索栏的问题复述一遍。',
        noteSlug: 'cornell-notes',
        noteLabel: '康奈尔笔记法：一张纸装下输入与反思',
      },
    ],
  },
  {
    id: 'consolidate',
    index: '03',
    title: '巩固',
    en: 'CONSOLIDATE',
    tone: 'gold',
    motto: '稍微费力一点，记忆才肯留下',
    skills: [
      {
        id: 'active-recall',
        title: '主动回忆',
        en: 'Active Recall',
        subtitle: '合上书，才是开始',
        description:
          '不是再读一遍，而是在没有答案时自己把知识从记忆里拉出来。每次成功的提取，都会让下一次更容易找到它。',
        practice: '读完一小节后合上书，用空白纸默写要点，再打开书用另一种颜色补漏。',
        noteSlug: 'active-recall',
        noteLabel: '主动回忆：合上书，才是学习的开始',
      },
      {
        id: 'spaced-repetition',
        title: '间隔重复',
        en: 'Spaced Repetition',
        subtitle: '在快忘记时再记一次',
        description:
          '把复习分散到逐渐拉长的时间间隔里，在记忆还够得着但已经有点吃力的时候再次提取。间隔不是拖延，是让复习发生在甜点区。',
        practice: '把一张卡排到第 1、3、7 天复习；能轻松答对就拉长间隔，答错就缩短并回去重学。',
        noteSlug: 'spaced-repetition',
        noteLabel: '间隔重复：在快忘记时，再记一次',
      },
      {
        id: 'interleaving',
        title: '交错练习',
        en: 'Interleaving',
        subtitle: '别让同一道题惯坏你',
        description:
          '把相关但不同的题型或概念混着练，让大脑每次都先判断“这是什么问题、该用什么方法”。当下更吃力，却更接近真实运用。',
        practice: '练熟基本规则后，把两类易混题各取一半打乱顺序做，每题先写下“为什么选这个方法”。',
        noteSlug: 'interleaving',
        noteLabel: '交错练习：别让同一道题把你惯坏',
      },
    ],
  },
  {
    id: 'output',
    index: '04',
    title: '输出',
    en: 'OUTPUT',
    tone: 'moss',
    motto: '让学过的东西，在真实世界留下回声',
    skills: [
      {
        id: 'teach',
        title: '教会别人',
        en: 'Teach it',
        subtitle: '讲不清，就是还没懂',
        description:
          '把知识讲到另一个人真的能听懂，需要你重新组织、举例、预判困惑。它是对理解最诚实的验收，也常常带来新的问题。',
        practice: '找一个完全不懂的朋友，用五分钟讲清一个概念；记录对方追问最多的地方，那里值得再学。',
        noteSlug: 'feynman-technique',
        noteLabel: '关联阅读：费曼技巧：讲不明白，就是还没学会',
      },
      {
        id: 'create',
        title: '做成作品',
        en: 'Make something',
        subtitle: '把知识变成可交付的东西',
        description:
          '一段文字、一张图、一个小工具、一次分享，都是知识的出口。作品让零散的理解被迫排成一个有机整体，也让反馈有了落点。',
        practice: '从知识库里挑三张相关的卡片，把它们连成一篇 300 字的小短文，发给一个真实读者。',
        noteSlug: 'zettelkasten',
        noteLabel: '关联阅读：卡片盒笔记法：让笔记彼此说话',
      },
      {
        id: 'reflect',
        title: '复盘迭代',
        en: 'Reflect & Iterate',
        subtitle: '让经验变成方法',
        description:
          '定期回看：什么有效，什么只是显得努力，下一次改哪一步。复盘不是责备过去，而是给下一轮学习提供更好的起点。',
        practice: '周末花十五分钟回看一周的专注与笔记，只挑一个可以改变的小地方带到下周。',
        noteSlug: 'metacognition',
        noteLabel: '关联阅读：元认知：学会“看见自己怎么学”',
      },
    ],
  },
];

export const allSkills: Skill[] = skillStages.flatMap((stage) => stage.skills);

export const SKILL_TOTAL = allSkills.length;

/** Visual connections between neighbouring stages on the learning map. */
export const skillEdges: [string, string][] = [
  ['metacognition', 'feynman'],
  ['deep-work', 'feynman'],
  ['deep-work', 'zettelkasten'],
  ['pomodoro', 'cornell'],
  ['feynman', 'active-recall'],
  ['zettelkasten', 'interleaving'],
  ['cornell', 'active-recall'],
  ['active-recall', 'spaced-repetition'],
  ['spaced-repetition', 'interleaving'],
  ['active-recall', 'teach'],
  ['spaced-repetition', 'create'],
  ['interleaving', 'reflect'],
];
