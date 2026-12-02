# Laifappe 法语站（FR）与 EUR 多币种服务器部署操作指南

> 适用环境：生产服务器 `43.134.52.23` · 应用目录 `/srv/b2c` · 进程管理 PM2 (`b2c-store`) · 生产分支 `b2cOrB2b`
> 配套文档：[分批发布说明](./release.md) · [批次清单](./fr-release-batches.json) · [法语 PPE 术语表](./ppe-glossary-fr.json)

---

## 0. 本地收尾与代码合并（Windows PowerShell）

在本地仓库 `D:\project\b2c-store` 确认改动后，提交审查修复并合并到生产分支 `b2cOrB2b`：

```powershell
# 1. 查看本地待提交改动
git status --short

# 2. 提交审查修复（如已提交则跳过）
git add next.config.ts src/app/[locale]/layout.tsx src/app/sitemap.ts src/lib/catalog-locale.ts src/lib/catalog-locale.test.ts src/lib/i18n/french-authoring.test.ts src/lib/i18n/french-text.ts src/lib/published-fr-paths.ts docs/i18n/server-deployment-guide.md
git commit -m "fix(i18n): tighten French category visibility, translation checks and deployment guide"

# 3. 推送备份开发分支
git push -u origin feat/i18n-fr

# 4. 合并到生产分支并推送
git checkout b2cOrB2b
git merge --no-ff feat/i18n-fr -m "Merge feat/i18n-fr: French storefront and USD/EUR support"
git push origin b2cOrB2b
```

---

## 1. 登录服务器与部署前安全备份（必做）

本次上线包含 **2 个 Prisma 数据库迁移**（初始化 `currency_settings` 汇率配置 + 创建 12 张独立翻译表 + `orders`/`quotes` 新增语言/币种/汇率快照字段）。操作前务必先记录回滚点并备份数据库：

```bash
cd /srv/b2c

# 1. 确认服务器工作区干净，记下当前 commit（留作应急回滚点）
git status --short
git rev-parse --short HEAD

# 2. 备份 PostgreSQL 数据库
mkdir -p /srv/backups
set -a && source .env && set +a
pg_dump "$DATABASE_URL" --no-owner --no-acl -Fc -f "/srv/backups/b2c_pre_i18n_$(date +%Y%m%d_%H%M%S).dump"
ls -lh /srv/backups/
```

---

## 2. 核对服务器 `.env` 环境变量

执行 `nano /srv/b2c/.env` 检查以下配置：

1. **原有必选变量保持不变**：
   - `DATABASE_URL`
   - `NEXT_PUBLIC_SITE_URL="https://www.laifappe.com"`
   - `NEXT_PUBLIC_PROJECT_TYPE`
   - `NEXTAUTH_SECRET`、`NEXTAUTH_URL`
   - `OPENAI_API_ENDPOINT`、`OPENAI_API_KEY`
   - `EMBEDDING_API_KEY`、`EMBEDDING_BASE_URL`、`EMBEDDING_MODEL`
2. **新增可选变量（仅当使用命令行 `--publish` 发布法语翻译时必填；若全程在后台网页点“批量发布”可不配）**：
   ```env
   # 先执行 `openssl rand -hex 32` 生成 64 位随机密钥填入
   FR_REVALIDATION_SECRET="替换为生成的随机密钥"
   FR_REVALIDATION_URL="http://127.0.0.1:3000/api/i18n/revalidate"
   ```
3. **AI 模型变量（可选）**：
   - `AI_QUOTE_MODEL`、`FR_TRANSLATION_AI_MODEL` 未配置时默认均为 `gpt-6.2-sol`，如需指定其他网关模型可单独填写。

---

## 3. 拉取代码、安装依赖与执行数据库迁移

```bash
set -e
cd /srv/b2c

# 1. 拉取最新生产分支代码
git pull --ff-only origin b2cOrB2b

# 2. 安装依赖（新增 next-intl 等）
npm ci

# 3. 生成 Prisma Client
npx prisma generate

# 4. 确认待执行的 2 个迁移
#    - 20261201020000_seed_currency_settings
#    - 20261202010000_storefront_translations
npx prisma migrate status

# 5. 执行生产数据库迁移（纯增量，不删不改任何现有英文数据）
npx prisma migrate deploy
```

---

## 4. 构建 Next.js 并重启 PM2 服务

为避免构建阶段多 worker 占满 PostgreSQL 连接数，沿用临时 `connection_limit=1` 的构建方式（不会改动 `.env` 或运行态连接池）：

```bash
set -e
cd /srv/b2c

node -r dotenv/config <<'NODE'
const { spawnSync } = require('node:child_process')
const environment = { ...process.env }
if (environment.DATABASE_URL) {
  const url = new URL(environment.DATABASE_URL)
  url.searchParams.set('connection_limit', '1')
  environment.DATABASE_URL = url.href
}
const result = spawnSync(
  process.execPath,
  ['node_modules/next/dist/bin/next', 'build'],
  { stdio: 'inherit', env: environment }
)
process.exit(result.status ?? 1)
NODE

# 重启 PM2（加 --update-env 使新环境变量生效）
pm2 restart b2c-store --update-env
pm2 status b2c-store
pm2 logs b2c-store --lines 40 --nostream
```

> 提示：若服务器内存偏紧导致 Turbopack 构建报错，可将上面命令中的 `['node_modules/next/dist/bin/next', 'build']` 替换为 `['node_modules/next/dist/bin/next', 'build', '--webpack']`。

---

## 5. 上线后基础巡检（验证英文零回归 + 法语壳生效）

在服务器终端依次执行以下检查：

```bash
# 1. 英文站零回归（期望：HTTP 200，lang="en"，data-page-currency="USD"）
curl -sI https://www.laifappe.com/ | head -n 5
curl -s https://www.laifappe.com/ | grep -o '<html[^>]*>'

# 2. /en 前缀应 301 重定向回无前缀路径
curl -sI https://www.laifappe.com/en/products | grep -iE 'HTTP/|location:'

# 3. 法语站静态页与工具页正常（期望：HTTP 200，lang="fr"，data-page-currency="EUR"）
curl -sI https://www.laifappe.com/fr | head -n 5
curl -s https://www.laifappe.com/fr | grep -o '<html[^>]*>'
curl -sI https://www.laifappe.com/fr/tools/glove-marking-decoder | head -n 5

# 4. 尚未翻译的商品在 /fr 下应严格返回 404（Fail-Closed）
curl -sI https://www.laifappe.com/fr/products/blue-nitrile-coated-safety-work-gloves-n518 | head -n 3

# 5. robots.txt 与 sitemap.xml 正常返回 200
curl -s https://www.laifappe.com/robots.txt
curl -sI https://www.laifappe.com/sitemap.xml | head -n 5
```

随后登录后台 `https://www.laifappe.com/admin/settings`：
- 找到 **「币种与汇率设置」** 卡片，按当前实时汇率核对或调整 `USD → EUR` 汇率（默认 `0.92`）并保存。

---

## 6. 分批翻译与发布法语内容（Batch 1 → Batch 3）

### 6.1 批次规划总览

| 批次 | 内容范围（定义于 `docs/i18n/fr-release-batches.json`） | 建议时机 |
| :--- | :--- | :--- |
| **Batch 1** | 活跃一级分类 + 27 个主力热销商品 + `best-sellers` 合集 + 4 个核心建筑/矿业方案 + 7 篇高价值指南博客 | 上线即发（含静态页与 7 个工具，首批约 50–60 个可收录页） |
| **Batch 2** | 剩余在售商品、二级分类、其余合集、其余方案、全部采购案例 | 观察 GSC **2–6 周**，确认 Batch 1 收录健康后发布 |
| **Batch 3** | 剩余通用博客文章 | Batch 2 稳定后按搜索反馈放量 |
| **永久跳过 (`skipFr`)** | `osha-ppe-requirements-construction` 及所有 `osha-` 开头纯美国法规文章 | 永不翻译 |

### 6.2 执行 Batch 1 翻译与发布

```bash
cd /srv/b2c

# 1. 预览 Batch 1 清单（不调 AI、不写库）
npx tsx scripts/translate-content-to-fr.ts --batch=1 --dry-run

# 2. 批量生成法语草稿（默认保存为 DRAFT，前台暂不显示，幂等可断点重跑）
npx tsx scripts/translate-content-to-fr.ts --batch=1
```

**审核并发布（推荐在后台操作）**：
1. 打开 `https://www.laifappe.com/admin`：
   - **先发布分类**：进入分类管理 → 筛选「法语状态：草稿」→ 抽查确认无误 → 勾选**批量发布**；
   - **再发布商品 / 解决方案 / 博客**：分别筛选「法语状态：草稿」→ 抽查专业术语与规格展示 → 勾选**批量发布**。
2. *(备选：若已配置好 `FR_REVALIDATION_*` 且确认草稿无误，也可直接命令行发布：`npx tsx scripts/translate-content-to-fr.ts --batch=1 --publish`)*
3. **发布后复检**：
   - 在浏览器访问 `https://www.laifappe.com/fr`、`https://www.laifappe.com/fr/products`，验证顶栏 `EUR ↔ USD` 切换、语言切换器与询盘提交；
   - 检查 `https://www.laifappe.com/sitemap.xml` 已包含 Batch 1 的 `/fr/...` 页面及 `xhtml:link` 多语言互指。

> 后续发布第 2、3 批时，只需将命令中的 `--batch=1` 替换为 `--batch=2` 或 `--batch=3` 即可。

---

## 7. Google Search Console 提交收录与监控

1. **重新提交 Sitemap**：登录 GSC `sc-domain:laifappe.com` → **站点地图** → 重新提交 `https://www.laifappe.com/sitemap.xml`（无需单独建法语 Sitemap）。
2. **手动请求编入索引（8–10 个核心枢纽页，勿全站狂点）**：
   - `https://www.laifappe.com/fr`
   - `https://www.laifappe.com/fr/products`、`https://www.laifappe.com/fr/categories`
   - `https://www.laifappe.com/fr/solutions/construction-site-ppe-solution`
   - `https://www.laifappe.com/fr/solutions/ppe-safety-equipment-for-mining-quarrying`
   - 2–3 个工具页：`/fr/tools/glove-marking-decoder`、`/fr/tools/compliance-checker`、`/fr/tools/ppe-calculator`
   - 同步点一次英文首页 `https://www.laifappe.com/`（加速 Google 发现英文页新增的 `hreflang="fr"`）。
3. **添加 `/fr/` 子目录监控资源**：在 GSC 左上角「添加资源」→ 选择 **网址前缀** → 填入 `https://www.laifappe.com/fr/`，便于独立跟踪法语站收录数与法语区国家（法国、加拿大、比利时、瑞士、摩洛哥、塞内加尔、科特迪瓦、喀麦隆等）曝光。
4. **关于 Bing / Yandex**：Google 不支持 IndexNow，但后台发布法语翻译时系统会自动通过 IndexNow 将 `/fr/...` 推送给 Bing / Yandex。

---

## 8. 应急回滚预案（1 分钟恢复）

本次数据库迁移均为**纯增量变更**（旧版代码完全兼容新增表及带默认值的列），如上线后遇到严重异常，无需回滚数据库，直接回退代码即可：

```bash
set -e
cd /srv/b2c
git checkout <第1步记录的旧commit>
npm ci
npx prisma generate
npm run build
pm2 restart b2c-store --update-env
pm2 status b2c-store
```
