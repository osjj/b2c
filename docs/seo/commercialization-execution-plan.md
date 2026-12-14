# Laifappe 老站商业化补短板执行任务文档（P0 → P3）

> **目标**：在不伤害现有知识/方案流量底座的前提下，补齐老站（`laifappe.com`）在 **B2B 商业搜索关键词（`wholesale / bulk / supplier / manufacturer / OEM / custom logo`）** 与 **询盘转化闭环** 上的短板，推动 `/categories/*`、`/products/*` 和新建 BOFU 商业页进入 GSC 流量核心，直接提升高质量询盘量。

---

## 一、总进度与发布时间轴（什么时候适合发什么）

| 发布波次 | 包含阶段 | 当前代码状态 | 最佳发布时机 | 核心目标 |
| :--- | :--- | :--- | :--- | :--- |
| **Wave 1** | **P0 + P1 合并发布** | **本轮改动待本地验收** | **验收后安排** | 17 个一、二级商业分类页，37 篇博客的英法推荐配置，工具结果预填询价单。发布与效果另行核验。 |
| **观察窗口** | Wave 1 线上校验 | 待部署后执行 | **上线后第 1–2 周** | 确认新 Title 被收录、数据库旧字段未覆盖、分类页开始出商业词展示、询盘归因正常 |
| **Wave 2** | **阶段 P2** | 待开发 | **第 3–4 周（Wave 1 稳定后）** | 上线 3 个全新 BOFU 商业服务页（OEM / 批发拼柜 / 质量认证）+ 产品页 B2B SEO 与通用采购摘要升级 |
| **Wave 3** | **阶段 P3** | 持续滚动 | **第 5–8 周起（双周迭代）** | 油气、电力、化工、制造业按“方案 + 商业分类强化 + 采购决策文”双轮模板扩量 + 双周 GSC 复盘 |
| **Wave 4（可选）** | **第二独立 PPE 站** | 规划期 | **老站 P0–P2 跑顺后，或有独立人力时启动** | 用新域名/新服务器切入与老站错位的纯商业/细分行业/非美标准市场，实现双站占坑 |

> **为什么 P0 和 P1 必须合并发布，而 P2 放到第 3–4 周？**
> - **P0 + P1 合并发**：P0 是“装修商业分类页”，P1 是“让 Google 抓得最勤的高展示博客把权重和访客导给分类页”。一起发只需部署 1 次，且爬虫下次抓高活跃博客时会立刻顺着内链重抓你的商业分类页，起效最快。
> - **P2 错后 2–3 周发**：P2 会引入 3 个全新 URL 并改动大量商品 Meta，等 Wave 1 收录稳定、无异常波动后再推，便于在 GSC 清晰定位新页面收录和排名变化。

---

## 二、Wave 1（P0 + P1）：已完成的任务与上线操作清单

### 2.1 本地实现与验收范围

- [x] **P0-1 分类页组件升级**
  - `src/app/[locale]/(store)/categories/[slug]/[child]/page.tsx`：二级分类页正式支持 `headingTitle`（商业 H1）与顶部 `topSummary`（B2B 摘要、认证/MOQ 徽章、询盘按钮）。
  - `src/app/[locale]/(store)/categories/[slug]/page.tsx`：移除 `foot-protection` 描述硬编码覆盖，优先展示商业 `heroDescription`。
- [x] **P0-2 6 大核心一级分类商业化（EN & FR 同步）**
  - 已升级 `respiratory-protection`、`hand-protection`、`foot-protection`、`body-protection`、`fall-protection`、`eye-protection`（含商业 Title/Description、H1、`topSummary`、采购对比表 `comparisonTable`、B2B FAQ）。
- [x] **P0-3 11 个高价值二级分类商业化（EN & FR 同步）**
  - 已升级 `welding-gloves`、`cut-resistant-gloves`、`nitrile-coated-gloves`、`safety-shoes`、`safety-boots`、`flame-resistant-coveralls`、`disposable-coveralls`、`safety-harness`、`safety-vests`、`hi-vis-workwear`、`half-face-respirators`。
  - 11 个二级分类均有英法采购对比表，表格询价使用 `category-{slug}-comparison`。法文旧版默认标题和描述按字段精确匹配后回退至新文案，保留后台其他编辑。
- [x] **P1-1 英法各 37 条博客推荐配置**
  - 补齐反光雨衣采购指南及大货收货验收清单。核对时已发布英文 37 篇、法文 7 篇。推荐配置不会发布文章或翻译。
  - 11 个重点二级分类均有站内入口。一次性防护服在收货清单中关联包装核对，避免把目录中的食品加工款推荐给拆除作业买家。
- [x] **P1-2 博客商业锚文本升级 & 补齐 6 篇空产品位**
  - 将泛化锚文本（如 `Hand protection options`、`Foot protection options`）升级为商业锚文本（如 `Wholesale industrial work gloves`、`Wholesale safety shoes & work boots`）。
  - 为原先 `products: []` 为空的 6 篇文章补齐了真实在售 SKU 链接。
  - 面屏与白色 FRP 安全帽使用规范路径。正文按文章位置展示最多 2 张在售商品卡，选项未确定的商品先查看详情，避免默认选款。商品下载资料仅列公开规格。
- [x] **P1-3 博客正文约 40% 位置植入中段商业导流卡**
  - `src/components/store/blog/blog-commercial-links-section.tsx` 与 `src/app/[locale]/(store)/blog/[slug]/page.tsx`：新增 `BlogInlineCategoryCallout`，在文章中段自动展示对应批发分类入口与快速询盘链接（自动避让已有内嵌商品卡的段落）。
- [x] **P1-4 工具页直连商业分类页并预填询价**
  - PPE 计算器带入人数、班次、周期、采购清单、整包数量和估算预算。合规查询带入原始标记、解释、冲突与未识别项。
  - 两个工具在同一标签页内保存两小时的草稿，地址仅携带来源、工具名和草稿编号。用户可在询价页编辑，草稿失效时提示重新生成或手动填写。
  - `src/app/[locale]/(store)/tools/compliance-checker/page.tsx`：`Browse Safety Footwear` 由 `/products` 改为直连 `/categories/foot-protection`。
  - `src/app/[locale]/(store)/tools/hard-hat-class-decoder/page.tsx`：底部转化区新增直连 `/categories/head-protection` 的商业分类入口。

### 2.2 Wave 1 上线前必查（部署前花 10 分钟核对）

- [ ] **复核英法页面元数据**。确认 HTML、Open Graph 和分享卡片使用预期文案，保留有效的后台手动设置。无需批量清空旧字段。
- [ ] **英法交互验收**。在 `/tools/ppe-calculator` 切换月度和年度，在 `/tools/compliance-checker` 输入带未知标记的示例，检查询价页来源和可编辑正文。检查法文 `/fr/blog/bulk-ppe-receiving-inspection-checklist` 的窄屏卡片与询价清单。
- [ ] **本地/预发目视验收 4 个代表页面**：
  - [ ] `/categories/hand-protection`（检查顶部商业摘要卡 + 采购对比表 + 询盘按钮）
  - [ ] `/categories/foot-protection/safety-boots`（检查二级分类顶部商业摘要卡与商业 H1）
  - [ ] `/blog/high-visibility-clothing-construction`（检查正文约 40% 处的中段商业导流卡 + 文末推荐卡）
  - [ ] `/tools/compliance-checker`（检查底部 `Browse Safety Footwear` 指向 `/categories/foot-protection`）
- [ ] **执行提交与服务器部署**（按你现有流程构建重启；注意若构建服务器数据库最大连接数偏紧，建议通过连接池或限制构建并发连接）。

### 2.3 Wave 1 上线后 48 小时 GSC 提交清单（按优先级分 2 天提交）

**第 1 天提交（6 个一级商业分类 + 4 个核心二级分类）：**
- [ ] `https://www.laifappe.com/categories/hand-protection`
- [ ] `https://www.laifappe.com/categories/foot-protection`
- [ ] `https://www.laifappe.com/categories/body-protection`
- [ ] `https://www.laifappe.com/categories/respiratory-protection`
- [ ] `https://www.laifappe.com/categories/eye-protection`
- [ ] `https://www.laifappe.com/categories/fall-protection`
- [ ] `https://www.laifappe.com/categories/hand-protection/cut-resistant-gloves`
- [ ] `https://www.laifappe.com/categories/foot-protection/safety-boots`
- [ ] `https://www.laifappe.com/categories/body-protection/hi-vis-workwear`
- [ ] `https://www.laifappe.com/categories/body-protection/safety-vests`

**第 2 天提交（高展示博客，触发爬虫顺内链重抓商业分类）：**
- [ ] `https://www.laifappe.com/blog/high-visibility-clothing-construction`
- [ ] `https://www.laifappe.com/blog/construction-respiratory-protection`
- [ ] `https://www.laifappe.com/blog/construction-safety-footwear-guide`
- [ ] `https://www.laifappe.com/blog/construction-gloves-selection-guide`
- [ ] `https://www.laifappe.com/blog/bulk-construction-ppe-procurement`
- [ ] 运行一次 `npm run indexnow:submit` 通知 Bing / Yandex 快速重抓。

---

## 三、观察窗口任务（上线后第 1–2 周）

- [ ] **第 7 天检查**：用 `site:laifappe.com/categories/` 在 Google 抽查商业分类页的新 Title 是否已更新。
- [ ] **第 14 天导出 GSC 对比**：导出 `Queries.csv` 与 `Pages.csv`，重点检查：
  - `/categories/*` 是否开始进入有展示的页面列表；
  - `wholesale / bulk / supplier / custom logo` 相关词是否出现新增展示；
  - 后台询盘记录中 `category-*`、`blog-*`、`tool-*` 来源的真实线索数量。
- [ ] **确认满足 P2 发布条件**：线上无 404/500、核心分类页新 Title 已陆续更新、无非预期流量下跌 → 启动 Wave 2（P2）。

---

## 四、Wave 2：阶段 P2 详细任务清单（建议第 3–4 周执行并发布）

> **本阶段目标**：补齐承接海外进口商/分销商/品牌方大词的 **3 个独立 BOFU 商业落地页**，并把 **产品详情页（PDP）** 全面 B2B 商业化。

### 4.1 新建 3 个高转化 B2B 商业落地页（EN & FR + 加入导航/Footer + Sitemap）

- [ ] **页面 1：`/oem-custom-ppe`（OEM / Private Label / Custom Logo 定制页）**
  - **目标商业词**：`OEM PPE manufacturer`、`custom logo PPE supplier`、`private label safety equipment China`
  - **必备模块**：
    1. 支持定制的 4 种工艺对照表（丝印 / 热转印 / 移印 / 刺绣及 FR 兼容工艺）
    2. 分品类定制 MOQ 与打样周期表（安全帽 / 反光衣 / 手套 / 安全鞋 / 包装彩盒）
    3. 4 步定制流程（发图稿 → 确认位置与配色 → 物理打样验收 → 大货质检出货）
    4. 直连站内工具 `/tools/ppe-logo-preview` + 专属询盘表单（带 `source: page-oem-custom-ppe`）
- [ ] **页面 2：`/wholesale-ppe`（一站式批发、拼柜与经销商供应页）**
  - **目标商业词**：`wholesale PPE supplier China`、`bulk PPE distributor`、`one-stop PPE sourcing`
  - **必备模块**：
    1. 一站式拼柜优势（多品类合并验货与装柜、降低单次海运成本）
    2. 20GP / 40HQ 常见 PPE 装柜量参考表（安全鞋 / 安全帽 / 手套 / 防护服）
    3. 阶梯报价机制、贸易条款（EXW / FOB / CIF / DDP）与交期说明
    4. 批量采购清单上传入口 + 快速 RFQ 表单
- [ ] **页面 3：`/quality-certifications`（质量控制、认证标准与验货页）**
  - **目标商业词**：`ANSI CE certified PPE supplier`、`PPE factory quality control`、`PPE test report verification`
  - **必备模块**：
    1. 覆盖标准矩阵（ANSI/ISEA、CE/EN ISO、NIOSH、CSA 等，按品类列出对应标准号）
    2. IQC / IPQC / OQC 出货前质检流程与实拍图
    3. 脱敏测试报告 / DoC 符合性声明 / 样品确认单样本说明
    4. 关联下载页 `/downloads/construction-ppe-rfq-template` 与询盘表单

### 4.2 产品详情页（PDP）商业 SEO 与采购模块升级

- [ ] **升级默认 Meta 兜底逻辑**（`src/lib/product-seo.ts`）
  - 将默认 `buildProductMetaDescription` 的 C 端文案（`Shop ... at Laifappe`）升级为 B2B 商业兜底模板（包含 `Wholesale`、核心参数、批量询盘与 OEM 提示）。
- [ ] **批量优化主力 SKU 的 `metaTitle` 与 `metaDescription`**
  - 使用现有脚本 `npm run db:gen:product-meta-titles` 盘点高优先级 SKU，优先清洗 **销量/利润最高的前 30 个主力产品**（格式：`[标准号/核心卖点] [产品名] Wholesale | Laifappe`）。
- [ ] **全站推广通用 B2B 采购摘要块**（`src/app/[locale]/(store)/products/[slug]/page.tsx`）
  - 将目前仅针对白玻纤安全帽（`WHITE_FRP_HELMET_SKU`）的采购规格摘要块通用化，自动展示每个商品的 **适用标准、MOQ、打样时间、包装箱规、OEM Logo 支持**。
- [ ] **补齐剩余 11 个二级分类的商业 SEO**
  - 按需将 `latex-coated-gloves`、`leather-work-gloves`、`knit-gloves`、`safety-helmets`、`bump-caps`、`face-shields`、`protective-hoods`、`safety-rain-boots`、`work-coveralls`、`rainwear`、`safety-goggles`、`safety-glasses` 补齐 `topSummary`（可与 P2 同步或分批上线）。

### 4.3 Wave 2 发布与验收动作

- [ ] 确认 3 个新页面已进入 `sitemap.xml` 且 `en` / `fr` `hreflang` 互通。
- [ ] 在顶部导航（或 Footer 商业服务栏）加入 `/oem-custom-ppe`、`/wholesale-ppe`、`/quality-certifications` 的全站入口。
- [ ] 部署后 24 小时内向 GSC 提交 3 个新页面 + 重点改写的 10 个核心产品页，并执行 `npm run indexnow:submit`。

---

## 五、Wave 3：阶段 P3 持续扩张任务（第 5–8 周起，油气/电力/化工/制造业）

> **铁律**：老站接下来扩展 **油气、电力、化工、制造业** 时，**严禁再发没有商业闭环的纯科普百科文**，每个行业必须按“3 件套”打包上线。

### 5.1 行业双轮发布模板（每 2 周打透 1 个行业）

| 周期 | 目标行业 | 必须同步交付的 3 件套 |
| :--- | :--- | :--- |
| **第 5–6 周** | **油气石化（Oil & Gas）** | ① 强化 `/solutions/ppe-safety-equipment-for-oil-gas-petrochemical` 商业采购模块<br>② 在 `flame-resistant-coveralls`、`safety-boots`、`hand-protection` 补充油气防滑/阻燃/抗冲击卖点<br>③ 发布 3–4 篇采购决策文（如 FR 工装 EN ISO 11612 vs NFPA 2112 选型与成本对比、油田 TPR 防冲击手套采购指南、拉链/反光条耐用验货清单），全部强内链回对应商业分类 |
| **第 7–8 周** | **电力与能源（Electrical & Power）** | ① 强化 `/solutions/ppe-safety-equipment-for-electrical-utility-work` 与光伏/风电方案<br>② 强化 `head-protection`（Class E）、`foot-protection`（EH 绝缘靴）、`fall-protection`<br>③ 发布 3–4 篇决策文（如 10kV–18kV 绝缘鞋测试与采购验收、电力高空作业防坠落+头盔套装 RFQ 清单） |
| **第 9–10 周** | **化工与实验室（Chemical Processing）** | ① 强化 `/solutions/ppe-safety-equipment-for-chemical-processing`<br>② 强化 `respiratory-protection`、`disposable-coveralls`（Type 4B/5/6）、`eye-protection`（防化护目镜）<br>③ 发布 3–4 篇决策文（如微孔膜 vs SMS 防化服批量选型、半面罩滤毒盒配型与耗材补货规划） |
| **第 11–12 周** | **工业制造与焊接（Manufacturing & Welding）** | ① 强化 `/solutions/ppe-safety-equipment-for-factory-manufacturing` 与焊接方案<br>② 强化 `welding-gloves`、`cut-resistant-gloves`、`hearing-protection`<br>③ 发布 3–4 篇决策文（如冲压/钣金厂防割手套 A4 vs A5 成本测算、MIG/TIG 焊工手套批量采购验收标准） |

### 5.2 双周复盘 KPI（每两周固定记录进 `docs/seo/gsc-weekly-review-*.md`）

| 核心指标 | 现状基线（2026-06） | 第 4 周目标（Wave 1+2） | 第 12 周目标（Wave 3） |
| :--- | :--- | :--- | :--- |
| **商业页（`/categories/*` + `/products/*` + BOFU 页）获展占比** | `0%`（Top 22 全是博客/方案/工具） | `≥ 15%` | `≥ 35%` |
| **含商业词（`wholesale / bulk / supplier / manufacturer / OEM`）展示词数** | 仅 2–3 条 | `≥ 25 条` | `≥ 80 条` |
| **高展示商业页平均 CTR** | `0.23%`（全站均） | `≥ 0.8%` | `≥ 1.5%` |
| **带 `source` 归因的有效 B2B 询盘数** | 未全量打通 | 建立完整来源基线 | 按高转化品类定向加码内容与广告 |

---

## 六、附录：新域名/新服务器第二站启动决策备忘

当你完成老站 **Wave 1 + Wave 2**（或有独立运营/广告预算）准备建第二个 PPE 站时，按以下原则启动，确保拿到**纯增量询盘**而不内耗：

1. **启动最佳时机**：老站 Wave 1+2 已上线稳定，且你已通过老站 GSC 或小额 Google Ads 验证出 **转化最好、利润最高的 1–2 个王牌品类**。
2. **与老站的 4 大前期错位**：
   - **定位错位**：新站从第 1 天就做成**极简纯商业交易/OEM 批发站**（不铺泛科普百科）。
   - **行业错位**：避开老站重工（建筑/矿业/油气/电力/化工/制造），优先切 **冷链物流、港口海运、市政环卫/回收、食品加工/洁净室、汽修/EV 高压维保、农林业**。
   - **标准与市场错位**：老站偏北美 OSHA/ANSI，新站优先打 **欧标新标（`EN ISO 20345:2022`、`EN ISO 16321`）、澳新（AS/NZS）、加拿大（CSA）、中东（SASO）或小语种（西语/葡语/阿语）**。
   - **指纹彻底隔离**：独立域名（Whois 隐私）、独立服务器/IP、独立 Cloudflare 与 R2 图床、独立品牌名/Logo/邮箱/WhatsApp、全新前端视觉与 DOM 结构、重写图文、**两站严禁互链**。
