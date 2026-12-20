# Study · 拾知 — 个人学习花园

> 把今天学会的，种成明天的底气。

Study 是一个**本地优先**的个人知识库与学习工作台。它把「学什么、怎么学、练得怎样、何时复习」放进同一个安静的空间：9 篇可精读的学习方法笔记、12 项可追踪的学习技能、专注计时、每日三件小事、间隔重复复习卡片，以及可导出的本地学习存档。

没有账号、没有后端、没有追踪；所有学习记录只保存在当前浏览器。

![Study 首页预览](docs/preview-home.png)

## 功能

| 模块 | 能做什么 |
| --- | --- |
| **今日 Today** | 根据日期与问候语变化的首页；一键开始 25/50 分钟专注、暂停与继续；每日三件小事；连续学习天数、本周专注分钟、已点亮技能、待复习卡片；可翻面的复习抽认卡 |
| **知识库 Notes** | 9 篇完整方法论文章，支持分类筛选、关键词搜索、已读标记、阅读进度条、目录高亮、上一篇/下一篇文章、关联技能直达；刷新后保留位置 |
| **学习地图 Map** | 输入 → 加工 → 巩固 → 输出 四阶段共 12 项技能；每项分「未点亮 / 生长中 / 已掌握」；点选后实时保存，并在花园地图上以连连看的方式呈现 |
| **复习室 Review** | 12 张由笔记提炼的问答卡；先想再看的翻面交互；四档诚实自评（忘记 / 有点难 / 记得 / 很轻松）；按熟练度动态计算下次复习日；今日待复习计数与完成记录 |
| **设置** | 浅色 / 深色主题、导出备份 JSON、导入恢复、恢复演示数据、清空全部学习记录、重置今日专注 |
| **阅读体验** | 米白纸张质感 + 深林绿；Fraunces / 思源宋体 / 思源黑体本地字体（随构建打包，不依赖 Google Fonts）；桌面侧边栏与移动端底部/顶栏适配；尊重 `prefers-reduced-motion` |

## 快速开始

环境：Node.js **22.12+**（推荐当前 LTS）与 npm。

```bash
npm install
npm run dev
```

打开 <http://127.0.0.1:4321/study/>。

```bash
npm run build     # 产物输出到 dist/
npm run preview   # 本地预览构建结果，默认 http://127.0.0.1:4321/study/
```

> 路由与静态资源都以 `/study/` 为 base（用于 `https://birdyprein.github.io/study/`）。如果部署到其他路径或独立域名，请同步修改 `astro.config.mjs` 中的 `base`。

## 数据与隐私

- 学习状态保存在浏览器 `localStorage` 的 `study:state:v1`，主题保存在 `study:theme`。
- 首次访问会装入一份演示进度（少量已点亮技能、已读文章与已有复习记录），方便直接看到界面效果；可在「设置 → 恢复初始状态」重置。
- 换浏览器、清站点数据或换设备不会自动同步；请用「设置 → 导出备份」保存 JSON，必要时再导入恢复。
- 项目没有服务端、没有第三方统计脚本，也不会上传任何本地学习记录。

## 自定义

| 想修改的内容 | 位置 |
| --- | --- |
| 文章、分类、关联技能 | `src/data/notes.ts` |
| 复习卡片与答案 | `src/data/cards.ts` |
| 四个学习阶段、技能、连边、资源提示 | `src/data/skills.ts` |
| 页面结构与各页交互 | `src/pages/`、`src/scripts/` |
| 配色、字体、圆角、间距与深浅主题 | `src/styles/global.css`、`src/styles/pages.css` |
| 统计、间隔重复算法、本地存档 | `src/lib/storage.ts` |
| 站点地址与 base | `astro.config.mjs` |

## 目录

```text
.
├─ public/
│  └─ favicon.svg
├─ src/
│  ├─ components/Icon.astro
│  ├─ data/              # 笔记、卡片、学习地图技能（TS 数据）
│  ├─ layouts/BaseLayout.astro
│  ├─ lib/
│  │  ├─ storage.ts      # localStorage 模型、种子数据、复习调度、统计
│  │  ├─ ui.ts           # toast、日期与动效辅助
│  │  └─ url.ts          # base 感知的链接生成
│  ├─ pages/
│  │  ├─ index.astro     # 今日
│  │  ├─ notes/index.astro
│  │  ├─ notes/[slug].astro
│  │  ├─ map.astro
│  │  └─ review.astro
│  ├─ scripts/           # 每页的客户端交互
│  └─ styles/            # 设计变量、全局样式、页面样式
├─ astro.config.mjs
├─ package.json
└─ package-lock.json
```

## 部署到 GitHub Pages

源码位于 `main` 分支，构建产物发布在独立的 `gh-pages` 分支根目录，Pages 直接托管该分支：

1. GitHub 仓库 **Settings → Pages → Build and deployment** 的 Source 选择 **Deploy from a branch**。
2. 分支选择 `gh-pages`，目录选择 `/ (root)`，保存。
3. 站点地址为 `https://birdyprein.github.io/study/`。如果修改了仓库名或用户名，请同步更新 `astro.config.mjs` 的 `site` 与 `base`。

更新站点时，重新运行 `npm run build`，再把 `dist/` 的内容更新到 `gh-pages` 分支即可。如果希望改用 GitHub Actions 自动构建，需要给发布凭证额外授予 `workflow` 权限后自行添加 workflow 文件。

## 内容与设计说明

- 站内文章是对常见学习策略的整理与改写（如费曼技巧、卡片盒笔记、间隔重复、主动回忆、交错练习、深度工作等），用于个人学习参考，不是医疗或心理建议。
- 视觉以「一本会生长的纸页花园」为意象：深林绿侧栏、米白纸张底、陶土色点缀、小型大写英文标签、管线式时间轴与节点地图。
- 全部图标为内联 SVG，未引入 UI 框架或运行时依赖；除 Astro 与本地字体外无额外包。

## 路线图

- [ ] 支持 Markdown / MDX 内容文件与自动生成文章目录
- [ ] 更多卡片模板（完形填空、选择、图片遮挡）
- [ ] 学习统计的周/月视图与热力图
- [ ] PWA 离线安装与跨设备同步（需用户自带同步后端）
