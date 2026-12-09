# 提交检查清单（2026-11-18）

> 功能冻结：2026-11-14。**在 11/14 冻结之前不要创建 `submission-2026-11-18` 标签**，
> 也不要为了打标签提前冻结功能；标签应在冻结后、提交前由负责人统一创建。

## 当前状态（2026-12-04）

- [GitHub 公开仓库](https://github.com/2953208955-del/qingchuan-project) 的默认分支为 `main`。本地 `master` 跟踪 `origin/main`。
- [完整版公网入口](https://47.250.233.111/)和[备用交互演示](https://qingchuan-river-review.aquaticode19.chatgpt.site/)均可免登录访问。
- 质量门：`npm run lint` 0 error（1 个 `<img>` warning）、`typecheck`、`build` 通过；
  `npm test` **409 tests / 56 files** 全绿；Playwright E2E **9/9**。
- 真实评测（`data/eval/results.json`，2026-10-26）：
  - RAG 校准集 60 题：Recall@5 1.00、Recall@3 1.00、MRR 0.94、无答案 1.00
  - RAG held-out（修复前）32 题：Recall@5 1.00、Recall@3 1.00、MRR 0.977、**无答案 0.30**
  - RAG source-scoped held-out（新题）30 题：Recall@5 0.95、Recall@3 0.95、MRR 0.925、**无答案 1.00**
  - Agent 4/4（单次运行，2026-10-24）
  - 检测 P 0.78 / R 0.50 / F1 0.61（10 张 NOAA 单目标裁片、人工 GT、IoU ≥ 0.5）
- 已实现并实测：确定性编排、VLM/检索/报告/Verifier、Planner Function Calling 检索、
  in-memory MCP 客户端调用 `search_standards`、source-scoped retrieval、
  可选工具执行与审计、低置信复核 → 重新生成 → 导出闭环、三向证据联动、
  日预算/限流/图片上限、原子 claim、注入防御、上传隐私同意与 EXIF/GPS 剥离。
- 已知局限（必须在视频/PDF 中如实说明）：
  - 旧 held-out 近义拒答 0.30 是修复前基线；source-scoped 新 held-out 已到无答案 1.00，
    但可答 Recall@5 0.95，仍有 1 题 miss；不要回头调这批新 held-out，后续修复另建新集。
  - 检测评测是小样本自查（10 张单目标裁片、人工粗框），不是大规模基准；
  - Agent 评测是单次运行，模型输出有随机性；工具仍是 mock；
  - `sample-3.jpg` 目前是 NOAA 图库的 220×220 缩略图；
  - 完整版已部署于阿里云吉隆坡，当前实例购买期至 2027-01-04。后续访问期限取决于实例续费。

## 主叙事：前端 + AI 交互（视频/PDF 统一口径）

- 先讲**前端如何承载 AI 工作流**：一句话指令 → 计划确认 → 步骤级 SSE → 证据画布 ↔ 结论 ↔ 条款三向联动 → 低置信复核 → 导出闸门。
- 再讲 AI 集成：Planner Function Calling 检索、VLM 识别、RAG 溯源、Verifier、可选工具与审计。
- 后端只作为 Next.js Route Handlers 的 AI/数据接入层，不占主叙事；不要用架构图把评委带进“后端系统”叙事。
- 演示路径建议固定为：上传 → 隐私确认 → 生成计划（展示规划期检索 trace）→ 确认 → 看时间线/证据联动 → 复核 → 导出。
- 必须主动说明 held-out 0.30 的负向结论，避免把校准集 1.00 讲成“RAG 全面解决”。

## 仓库与文档

- [x] GitHub 仓库公开，README 完整（介绍、架构、运行、命令、部署、评测、隐私、团队、License）
- [x] `LICENSE`（MIT）存在，README 的 License 段指向该文件
- [x] `.env.example` 已跟踪，密钥项留空，其他字段使用默认示例值
- [x] `.env.local` 未进入 Git；`git grep -nE "sk-[A-Za-z0-9]{16,}"` 在跟踪代码中无命中
- [x] Git 历史为逐功能/逐修复提交，提交信息可读
- [x] 5–8 分钟 1080p 视频（普通话），覆盖问题、架构、实机演示、指标与社会价值
- [x] ≤30 页 PDF 技术文档（`docs/清川河湖垃圾巡检技术文档.pdf`，共30页，含新增第9章）
- [x] README 团队信息与功能截图已补齐
- [x] 提交包、README 与公网网址 TXT 已记录完整版 HTTPS 地址

## 功能与质量

- [x] `npm run lint`、`npm run typecheck`、`npm test`、`npm run build` 全部通过
- [x] E2E：`npm run test:e2e` 9/9 通过，包含两个独立浏览器会话的样例复核及大屏布局检查
- [x] 生产环境已在无登录浏览器验证样例原图证据及待复核门槛，并使用 NOAA 样例图走通上传、真实分析、报告和 PDF 导出
- [ ] Lighthouse（桌面 + 移动）在最终构建上重跑并记录（历史结果 0.97 / 1.00，需复测）
- [x] 限流、预算上限、提示注入防御、文件类型/大小校验有单测/实测覆盖
- [x] 错误路径有中文提示；失败/重试不重复计费有回归测试

## 部署与运维

- [x] 完整版公网 HTTPS 可用，免登录验收通过；证书自动续期模拟通过
- [x] systemd 单实例运行并开机自启，`NODE_ENV=production`，持久化目录为 `/var/lib/qingchuan`
- [x] Nginx 配置包含 20m 请求体、SSE 关闭缓冲、`proxy_read_timeout 310s`，转发客户端地址
- [x] 已确认本次评审在 2027-01-04 前，服务器当前购买期覆盖本次评审
- [ ] 每日 SQLite + 上传目录备份已生效，并做过一次恢复演练
- [ ] MCP stdio 命令可用：`npx tsx scripts/run-mcp.ts`（或 `npm run mcp`）

## 数据与合规

- [x] 样例图片许可证与来源已记录在 `public/samples/README.md`（三张均为 NOAA 公有领域）
- [x] 样例图无清晰人脸/车牌；EXIF/GPS 已剥离
- [x] 上传页有隐私同意；`/privacy` 页面说明数据流向、第三方、保留与删除
- [x] 服务端上传用 sharp 重编码，自动剥离 EXIF/GPS/XMP，最长边 2000px（单测覆盖）
- [x] 演示数据由 `npm run seed` 生成；报告标注 `source: manual`，不是实时 AI 输出
- [x] 隐私说明与实际数据流一致（图片仅在分析时发送到云端 API；文本/检索发送到 DashScope/DeepSeek）

## 评测

- [x] 检测评测使用真实人工 GT，按 IoU ≥ 0.5 匹配后报告 P/R/F1
- [x] 未把 dry-run 结果或原始检出数当作效果证据
- [x] `data/eval/results.json` 由真实评测脚本生成，并写入 README 与 `/eval` 页面
- [x] 评测日期、模型名、Prompt 版本已在 README/results 中记录
- [x] 已记录三张 FloatWaste 原图的真实巡检预跑，以及两项待复核导致的导出拦截。详见[工作量对照](review-workload.md)。
- [ ] 同一交付标准下的人工作业与清川全流程配对试用待完成。

- [ ] 视频/PDF 中的评测表述与 README 一致，并明确“小样本/单次运行”局限

## 发布

- [ ] 功能冻结（11/14）后再创建 `submission-2026-11-18` 标签
- [ ] 打标签前从干净工作区重新执行完整验证（lint/typecheck/test/build/E2E + 一次真实冒烟）
- [x] 完整作品包已上传网盘并生成分享链接（提取码 intx）
- [ ] 提交视频、PDF、演示地址与仓库链接
- [ ] 将演示视频发布到 B 站、抖音等可直接在线播放的平台，并填写公开视频播放页链接（不能填网盘链接）
- [ ] 赛后在控制台轮换 DeepSeek / DashScope API key

## 常用命令

```bash
cd C:\Users\29532\Desktop\qingchuan
npm run lint && npm run typecheck && npm test && npm run build
npm run test:e2e
npm run db:push && npm run ingest && npm run seed
npm run eval:rag && npm run eval:agent && npm run eval:detection
```
