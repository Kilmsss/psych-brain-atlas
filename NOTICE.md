# 许可与第三方材料

本仓库包含两类材料，许可并不相同。

## 本项目源码

`src/`、`scripts/`、`tests/`、构建脚本、启动入口和 README 等由本仓库作者编写的代码与文档，按 [MIT License](LICENSE) 发布。

## SPL/NAC Brain Atlas

三维模型来自 SPL/NAC Brain Atlas（2017 年 1 月）：

- 说明页：https://www.openanatomy.org/atlas-pages/atlas-spl-nac-brain.html
- 原始数据包：https://www.openanatomy.org/atlases/nac/brain-2017-01.zip

这些图谱数据按 3D Slicer License Part B 获得，完整条款、作者名单和修改说明见 [assets/SPL-NAC-LICENSE.txt](assets/SPL-NAC-LICENSE.txt)。分发修改后的网格、标签或离线网页时，必须保留该许可文本和署名，并标明修改。

All or portions of this licensed product (such portions are the "Software") have been obtained under license from The Brigham and Women's Hospital, Inc. and are subject to the following terms and conditions:

完整 Part B 条款见 `assets/SPL-NAC-LICENSE.txt`。原始作者、机构和资助者未对本项目作出背书。本教学版仅供学习，不用于诊断、治疗或手术定位。

## 运行时依赖

打包进 `dist/index.html` 的前端库包括 React、React DOM、scheduler、Three.js 和 lucide-react。它们各自的许可证文本已嵌入该 HTML，可在应用内「数据来源与许可」中查阅。

## 文献题录

文献库只保存题录字段（作者、题名、期刊、年份、PMID、DOI），不附论文全文。论文版权归原作者和出版方。
