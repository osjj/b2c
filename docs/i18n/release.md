# 法语目录分批发布

商品、方案、案例和文章的 URL 保留英文 slug。英语使用无前缀路径，法语使用 `/fr`。译文在后台保存为草稿后可由编辑审核并发布。法语分类还须有至少一件可见商品。首批候选清单在 [fr-release-batches.json](./fr-release-batches.json)，术语在 [ppe-glossary-fr.json](./ppe-glossary-fr.json)。

## 环境和迁移

沿用项目的 PostgreSQL、pgvector、NextAuth 和 AI 检索配置。部署使用项目匹配版本的 Node/npm，在目标环境设置 `DATABASE_URL`、规范站点地址 `NEXT_PUBLIC_SITE_URL`、业务模式 `NEXT_PUBLIC_PROJECT_TYPE` 及原有认证配置。按顺序运行：

```sh
npm ci
npx prisma generate
npx prisma migrate deploy
npm run build
```

两项迁移依次填充 `currency_settings` 默认值、创建独立翻译表并补齐订单和询盘的快照字段。旧记录使用 en/USD，历史汇率为空。部署前核对目标库及备份，生产邮件、支付、统计按原配置运行。

## 草稿、审核和发布

动态翻译服务读取原有 `OPENAI_API_ENDPOINT`、`OPENAI_API_KEY`。可用 `FR_TRANSLATION_AI_MODEL` 指定网关支持的文本模型。AI 配单使用 `AI_QUOTE_MODEL`，向量检索沿用 `EMBEDDING_API_KEY`、`EMBEDDING_BASE_URL` 和 `EMBEDDING_MODEL`（与已建立的 1024 维商品向量一致）。后台菜单维持原语言。打开内容编辑器的 FR 标签可查看英文原文，修改译文、保存草稿或发布；英文新记录保存后才有可关联的翻译。管理员在“币种与汇率设置”中录入 1 USD 对应的 EUR 金额。

```sh
npx tsx scripts/translate-content-to-fr.ts --batch=1 --dry-run
npx tsx scripts/translate-content-to-fr.ts --batch=1
npx tsx scripts/translate-content-to-fr.ts --entity=product --slug=example-slug --publish
```

`--entity` 可取 `product`、`category`、`collection`、`solution`、`blog`、`case`。可用 `--batch=2` 和 `--batch=3` 选择后续批次。`--dry-run` 只列候选。`--publish` 会补齐缺失译文并发布选中记录及其子内容。人工审核后可在后台发布。重复生成保留已有草稿和已发布文案。永久跳过清单同时适用于 CLI 与后台。

CLI 发布时在运行 CLI 的环境设置 `FR_REVALIDATION_URL` 为目标 Next 应用的完整 `/api/i18n/revalidate` 地址。CLI 和 Next 服务使用同一私密 `FR_REVALIDATION_SECRET`。远程地址使用 HTTPS，本地回环测试可用 HTTP。若数据库提交后刷新请求失败，按 CLI 输出的 payload 向同一受保护端点重发 POST。生产站启用原有 IndexNow 配置时，服务会提交受影响的法语网址。

## 本地回归

使用独立、已迁移的 PostgreSQL 测试库构建并启动 Next。设置 `MAILBOX_TEST_DATABASE_URL` 和 `COMMERCE_TEST_DATABASE_URL` 指向该回环库，运行 `npm test`。浏览器和抓取回归需要至少一个含阶梯价的已发布法语 B2B 商品及一个只有英文公开版本的商品。增加未翻译、草稿、法语空分类和已发布的每种内容，用于拓展覆盖范围。

```sh
python scripts/test-i18n-storefront.py http://localhost:3000 --published /products/published-product-slug --withheld /products/english-only-product-slug
node scripts/test-i18n-browser.mjs http://localhost:3000 published-product-slug english-only-product-slug output/verification/i18n-fr/screens
```

HTTP 回归从 Sitemap 读取当前目录，检查页面、canonical、语言与前台链接。浏览器回归检查桌面与手机菜单、阶梯价、货币持久化和切换语言的栏目回退。使用稀疏目录或其他非生产环境时设置 `VERCEL_ENV=preview`，避免向 IndexNow 提交测试网址。
