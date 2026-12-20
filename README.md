# 个人主页（2026-12-19 打包）

和线上 artifact 当前版本一致，共 48 个文件，包含你自己在线上改过的 project.html、projects.js、cases.js、figures.js 和 images/。

## 怎么打开
直接双击 index.html 大部分能看；页面间转场和预加载需要走 http：
    python3 -m http.server 8000
然后打开 http://localhost:8000/

## 页面
- index.html      首页：顶部小游戏、关于、经历、技能、作品入口、终端
- portfolio.html  作品集：主线 → 方向 → 卡片 → 项目库
- project.html    案例页模板，按地址里的 #项目id 或 #项目id@方向 渲染

## components/
- core.js          舞台、12 套配色（刷新随机，跨页保持）
- scene-stars.js   星空背景
- hero-parts.js / sections.js / site.js / icons.js   首页各块、标题逐字、导航
- motion.js / fx.js / ux.js   进场动效、卡片倾斜、进度条、跳转菜单（Ctrl/⌘K）
- game.js          顶部小游戏：只用左右移动的无尽射击；穿过闸门选强化，16 种强化、8 组协同、4 种 BOSS
- askterm.js       可输入的终端
- projects.js / cases.js / figures.js   项目数据、案例正文、配图（内容在这里改）
- site.css / components.css   样式

## 还没收尾的临时文件
- skills-lab.js / skills-lab.css   技能区的几种展示（0 / A / B / D / E / F / G），带切换条
- zones-lab.js（样式在 site.css 的 zones 部分）   分区样式 0–10（0 = 无分区，9 = 色块+字符标题，10 = 仅浅色调；5 大字下另有 A/B/C 三个方案），带左下角切换条
选定以后可以把其余样式和两个切换条删掉。

## 注意
结构参考了 huxx.me，但代码和视觉都是自己写的；不要把他的站点截图或代码放上线。
