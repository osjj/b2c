# 后台证书管理

在后台 **Certificates**（位于 Products 下方）新建证书，上传原件后按适用型号选择商城商品和报价工作台的常用产品。两种产品分别关联，即使常用产品导入自商城，也不会自动沿用证书。一个证书最多关联 200 件产品。

- 已保存的产品可在编辑页「认证证书（仅内部）」直接上传、关联已有证书或解除关联。这些操作立即生效，与保存产品表单独立。
- 在报价明细选用常用产品后，点「查看详情」即可预览或下载。查看不保存报价。产品图、画册认证徽章和对客报价资料仍使用原有数据。
- 证书到期日当天仍有效。后台按 UTC 日期标记未来 30 天内到期和已过期的证书，不发送到期邮件。没有到期日时显示「未填有效期」。
- 每份证书保留 1 至 10 份 PDF、JPEG、PNG 或 WebP 原件。每份文件最多 12 MiB，单次新增合计最多 24 MiB。文件检查不包含真伪核验或病毒扫描。
- 支持无需输入密码即可打开的 PDF，包括带数字签名、电子签章或限制复制和编辑的文件。预览和下载均使用上传的原件，保留原有签名、印章和权限。系统不验证签名的真实性或有效性。
- PDF 需要输入打开密码、无法解析或含有脚本、内嵌附件等内容时，整批新增附件均不保存。带签名或印章的文件也要通过这些检查。
- 归档可恢复，保留关联和原件。解除关联不删除文件。编辑时移除的附件会停止提供预览和下载，原件保留在私有存储中。删除商品只移除该商品的关联。
- 新库不迁移或撤回先前通过商城、画册、公开存储等方式发布的资料。

## 部署

PDF 校验固定使用 `unpdf@1.7.0` 提供的 PDF.js，已在 Node.js 20.19.6 和 22.22.2 下验证。按锁文件安装依赖、重新构建并重启应用。已部署证书库的环境仅更新此校验时无需新增数据库迁移。

1. 在目标环境确认私有存储。沿用 `QUOTATION_PRIVATE_STORAGE_PROVIDER=r2-private` 及 `QUOTATION_PRIVATE_R2_ENDPOINT`、`QUOTATION_PRIVATE_R2_BUCKET`、`QUOTATION_PRIVATE_R2_ACCESS_KEY_ID`、`QUOTATION_PRIVATE_R2_SECRET_ACCESS_KEY`。存储桶必须关闭公开访问，与公开商品图的桶分离。请勿把文件复制到公开目录。开发和测试可使用位于公开目录之外的 `local` 存储。
2. 按项目流程生成 Prisma 客户端，在切换应用版本前应用 `20261218010000_admin_product_certificates` 增量迁移。该迁移只创建四张表及相应索引和外键。使用常用产品时需启用现有 `QUOTATION_WORKBENCH_ENABLED=true`。
3. 如有反向代理，证书接口的请求体上限应允许 24 MiB 加上表单开销，建议至少 25 MiB。禁用对 `/api/admin/certificates` 及子路径的共享缓存。证书附件使用私有对象键 `quotation/certificates/<uuid>`。
4. 验收时用无敏感信息的样本验证管理员预览、下载、两类关联，以及匿名和客户请求均被拒绝。

## 本地回归检查

```sh
node scripts/test-admin-certificates.mjs
npx tsx --test src/lib/certificates/storage.test.ts src/lib/quotation/visibility.test.ts
```
