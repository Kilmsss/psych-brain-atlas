# 三维脑图谱 · NeuroAtlas

面向精神科解剖学习的离线三维人脑图谱。源码按 [MIT License](LICENSE) 发布；三维模型基于 SPL/NAC Brain Atlas，分发时须同时遵守 [NOTICE.md](NOTICE.md) 中的图谱许可。

在 Windows 上双击 **启动图谱.cmd**，或用新版 Edge / Chrome 打开 [dist/index.html](dist/index.html)。只需此 HTML 文件即可离线学习，复制到其他电脑时也只需复制它。需要浏览器支持 WebGL 2 和图形加速。正常查阅不依赖开发环境、网络或本地服务器。

克隆本仓库后可直接打开 `dist/index.html`。若要改界面或文案，再按下方步骤重建。

## 从壳核开始

1. 按 `/` 搜索「壳核」或 `Putamen`，选右侧壳核。可在知识卡中聚焦、单独显示或隐藏。
2. 在相关环路中选「习惯回路」。橙色高亮仅覆盖壳核的局部范围。切换左右标注侧可观察同源结构，中线结构不重复绘制。
3. 分别开关「高亮」「连接」「标签」。点击「壳核后外侧」查看定位方法和支持该脑区的研究；点击箭头查看投射方向的依据。若小结构重叠，也可从知识卡选节点或连接，再点「聚焦」。
4. 点「对照目标导向」，在相同视角下比较尾状核前部和内侧前额叶。`R` 返回全脑。

左键旋转、右键平移、滚轮缩放；触摸屏支持单指旋转和双指操作。点方位方块切换标准视角。图层旁的眼睛控制显隐，「剥离」让点击的结构依次消失，`Ctrl+Z` 撤销显隐。`Esc` 关闭当前工具或详情。

## 如何理解模型

- [SPL/NAC Brain Atlas，2017 年 1 月](https://www.openanatomy.org/atlas-pages/atlas-spl-nac-brain.html) 为单名成年志愿者的 MRI 分割，并非标准人群平均或个体功能图。原图谱含头颈组织，本版保留 236 个脑及邻近结构标签，左右分计。可查 [中英结构清单](assets/structures.csv) 和 [署名、修改说明与许可](assets/SPL-NAC-LICENSE.txt)。这是独立修改的教学版本。
- 在原分割中生成的 14 个局部范围是教学示意，不增加解剖标签计数。未独立分割的功能区用同一标本的地标近似，并在节点卡中说明。未将原论文坐标直接叠加到单例模型。
- 透视模式会淡化遮挡并将选中区域画在前面，结构本身不移动。看深浅关系时可旋转、隐藏单侧或比较不同视角。实线箭头表示投射方向，虚线表示功能联系、任务中的共同参与或文献模型，点线表示垂体门脉运输。弧线是示意而非真实纤维走行，不表示兴奋、抑制或异常程度。
- 8 个行为与临床主题、4 条多巴胺通路和 3 个功能网络均是代表性教学选例。37 篇文献的题录保存在本机，未附论文全文。只有主动打开外部文献或来源链接时需要联网。群体研究结论不能作为个体诊断、治疗或手术定位的依据。

## 开发与重建

预生成数据在 `assets/` 和 `src/data/`。仅修改界面或文案时，用 Node.js 24 执行 `npm ci`、`npm run build` 即可，无须重新下载图谱。`npm test` 检查网格、侧别、端点和引文，`npm run test:ui` 使用本机 Edge 离线打开最终文件并执行交互测试。`npm run preview` 仅供开发时在本机预览。

需要从头处理数据时，在项目根目录用 Python 3.11 建立虚拟环境，按顺序执行：

```powershell
uv venv --python 3.11 .venv
uv pip install -r scripts/requirements.txt
.\.venv\Scripts\python.exe scripts\build_atlas.py
.\.venv\Scripts\python.exe scripts\thumbnails.py
.\.venv\Scripts\python.exe scripts\credits.py
.\.venv\Scripts\python.exe scripts\references.py
npm ci
npm run build
```

首次重建需联网，使用 Windows 自带的 curl 获取官方 ZIP（约 198 MB），核对版本摘要后读取 `hncma-atlas.nrrd` 和配套标签表。保持原始空间，以右、上、后为坐标正向，毫米为单位。经等值面提取、简化、平滑及表面遮蔽烘焙后打包；运行时不读取原始 MRI。文献脚本按 PMID 从 NCBI 获取题录并检查题名。数据许可和前端依赖许可也嵌入最终 HTML，可从左下角的图谱来源查看。

仓库不包含原始 MRI 压缩包、Python 虚拟环境或 `node_modules`。重新处理图谱时，脚本会把官方 ZIP 下载到本地 `.cache/`。
