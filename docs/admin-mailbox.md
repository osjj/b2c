# Admin mailbox: QQ history and threaded replies

Incoming mail continues to follow the existing Cloudflare forwarding rule to QQ. Administrators synchronize business correspondence over TLS IMAP and reply through the existing SMTP2GO account at `/admin/email`. This feature does not change DNS or Cloudflare routing.

## 后台使用

1. 打开后台 **Email → 邮件会话**，点击「同步邮件」。历史较多时点「继续同步下一批」，也可通过下面的命令连续处理。
2. 搜索主题或联系人，打开已有会话，点击对应邮件的「回复此邮件」或「回复全部」。核对收件人和抄送，输入本次回复；可以勾选引用原文并添加新附件。
3. 发件地址使用 `sales@laifappe.com`，回复会携带原邮件的会话标识。发送结果不明确时，先点「查询发送状态」并核对 SMTP2GO 记录；界面会阻止直接重复发送。
4. 点击「写邮件」可主动联系客户。「发送记录」按发件时间从新到旧汇总主动发信、会话回复和同步发件。搜索框支持输入完整客户邮箱或其中一部分，也可匹配抄送地址。点击主动发信可查看详情并用作模板，点击另外两类记录可在原会话中查看对应邮件。
5. 侧栏的 **Quote Emails** 继续单独展示网站询价。后台回复保存到原会话，新来信和 QQ 中的发件在同步后可见。

首次默认同步最近 90 天；选择更早日期可以补充更早历史。源码和本机环境配置完成后，还需把相同版本、迁移及受保护的环境配置部署到实际运行后台的服务器，线上页面才会出现此功能。

## Protected server configuration

Set these values in the actual application's protected environment (`.env.local` takes precedence over `.env`). Never commit an authorization code or paste it into a customer message.

```dotenv
MAILBOX_IMAP_HOST="imap.qq.com"
MAILBOX_IMAP_PORT="993"
MAILBOX_IMAP_USER="your-account@qq.com"
MAILBOX_IMAP_PASSWORD="your-QQ-authorization-code"
MAILBOX_ALIASES="sales@laifappe.com"
SMTP2GO_API_KEY="existing-SMTP2GO-key"
SMTP2GO_DEFAULT_SENDER="sales@laifappe.com"
# Optional fixed historical boundary; otherwise initially 90 days, then persisted.
# MAILBOX_SYNC_SINCE="2026-07-16"
# Usually auto-detected: INBOX and the special-use Sent folder.
# MAILBOX_IMAP_FOLDERS="INBOX,Sent Messages"
```

QQ: account and security → security settings → IMAP/SMTP service → generate authorization code. Complete QQ's own identity verification. The login uses the authorization code, not the QQ sign-in password. Restart the application after updating its environment.

## Database and verification

1. Install dependencies with `npm ci` and regenerate Prisma with `npm run sync`.
2. Review `prisma migrate status`. The additive migration `20261014010000_add_admin_mailbox` creates four private tables and one direction enum; `20261014020000_mailbox_history_reconciliation` adds four progress fields to those new tables. Neither rewrites legacy send history. Apply with `npm run db:deploy` only after checking other pending migrations.
3. Run `npm run mailbox:verify`. It connects to QQ, lists folder metadata and opens INBOX read-only. It never sends, marks read, moves or deletes a message. Output excludes credentials and message contents.
4. Run `npm run mailbox:sync` for a bounded initial import. Repeat while `hasMore` is true. Alternatively use the date field and sync button in `/admin/email`. Each run saves progress; an earlier date expands the backfill. `npm run mailbox:sync -- --since=YYYY-MM-DD` selects an explicit boundary.
5. Run `npm run test:mailbox`. All sending tests use fake providers and fixture mail.

For several sequential batches, use `npm run mailbox:sync -- --batches=20`. The accepted range is 1–100 and the default is one batch. The command stops early when `hasMore` becomes false; each batch retains the same limits and persisted history boundary. Add `--diagnostics` for a fixed operation stage and safe error code, without message contents or credentials.

For read-only progress checks, run `npx tsx scripts/inspect-admin-mailbox-state.ts`. It reports message counts and cursor/generation metadata. `--remote-counts` also counts the selected QQ folders' date-window messages and direct alias matches without downloading bodies. `--search=YOUR_SUBJECT_FRAGMENT` inspects matching stored message IDs as presence flags, Cc/attachment counts and MIME attachment kinds; it does not print addresses or bodies. `npm run mailbox:verify` remains the connection-only check.

To keep new mail up to date, configure your deployment host's scheduler to run `npm run mailbox:sync` from the application directory every few minutes. Overlapping invocations are rejected by a database lease. The application includes the command but does not install or alter an operating-system scheduler automatically. The manual sync button works without a scheduler.

### Manual sync and recovery

One click checks up to three confirmed batches using the same start date. The page refreshes after each confirmed batch. If work remains, use 「继续同步」. A disconnected request may already have saved some messages, so the notice counts only confirmed responses. A subsequent request resumes from the saved checkpoints and checks for duplicates. Leaving the page stops further browser requests. A batch already running on the server can still finish.

The page retries temporary network, gateway, IMAP and storage failures at most twice per click, after 2 and 6 seconds. An active sync lease uses longer waits of 15 and 30 seconds. These waits share the same two retries. Invalid credentials, configuration or message errors stop immediately. Check the specific notice before retrying. This automatic recovery applies only to mailbox synchronization. Sending and replying keep their separate delivery checks.

Deploy the updated server and admin UI together. No database migration, new environment setting or reset of the saved synchronization date is required for this change.

## Scope and storage

- Import only configured enterprise aliases in From, To, Cc or delivery headers, or protocol-linked messages belonging to existing business conversations. Personal QQ correspondence with no business association is not imported. QQ-sent replies from the personal QQ address require a protocol link to imported business mail; matching subjects alone are not sufficient.
- Default folders are INBOX plus detected Sent; other folders, junk and deleted mail are not scanned unless explicitly configured. Fetches use read-only IMAP and never alter QQ flags.
- Each import pass inspects at most 100 headers in groups of ten. Each batch processes at most 50 relevant messages per folder, in UID order. A missing or split header gets a separate lookup. Web batches stop starting work after 20 seconds and close IMAP at 45 seconds. Scheduled batches retain the 45 and 75 second limits. The 120-second route budget leaves time for database transactions to finish. Inbox history is established before importing related QQ Sent history. Interrupted runs retain checkpoints and replay is deduplicated. Oversized or malformed relevant messages stop the scan with an explicit error.
- A scope hash tracks approved aliases and folders. Changing them restarts bounded backfill within the saved date window. Reference discovery can recover a direct-to-QQ reply whose parent is found later in Sent, or a sent root referenced by an incoming business message. After imports, the server checks new IDs and missing ancestors against the Message-ID, References and In-Reply-To fields within each folder's saved date and UID bounds. For up to 1,000 messages it compares those fields locally without downloading bodies. Larger windows use targeted IMAP searches with a 10-second limit per query. A rejected or stalled targeted search falls back to resumable history scanning. An idle sync with no pending checks skips discovery.
- A durable import counter survives partial batches. New message storage and this counter commit together; backend reply records are excluded from the discovery set. If a batch has too little time left for discovery, a later batch resumes the decision. A probe that cannot finish within a fresh batch falls back to resumable history scanning.
- Original MIME (maximum 25 MiB per message), attachment bytes and headers are stored in PostgreSQL private mailbox tables. No received attachments go to public R2. Include these tables in normal database backups and capacity planning. Lists fetch only metadata; attachments require ADMIN authorization and download with `nosniff`.
- Stored attachment metadata includes inline MIME parts, such as signature images, as well as ordinary files. QQ may display only the ordinary files in its attachment count.
- Conversations use Message-ID, In-Reply-To and References. The sent history also displays standalone admin messages without RFC IDs and preserves their individual details.
- The Unread view counts conversations with at least one unread incoming message. The count covers the whole mailbox. All administrators share this state. Opening a conversation marks its loaded snapshot read. The reader also lets administrators mark it unread again. These actions affect only the admin mailbox.
- Apply the `20261201010000_add_mailbox_unread` migration before deploying the updated mailbox code. Messages already stored at migration time start read. Incoming messages imported afterwards start unread, including historical backfill.
- Expanding a message loads its original presentation from the stored MIME, including supported HTML styles and embedded images. Messages without HTML display their available body directly. If the presentation fails to load, the reader offers a retry and shows any stored body text. External images require approval for the current preview. Very long threads report truncation.

## Reply behavior

- Reply uses the original Reply-To, otherwise From. Reply-all also includes external To/Cc and removes own aliases, QQ login, duplicates and SRS forwarding identities. Review the editable recipients before sending.
- The server chooses the approved enterprise sender, loads the original parent and uses SMTP2GO's standard `/email/send` endpoint with the original subject chain and custom `Message-ID`, `In-Reply-To`, and `References` headers. A missing original Message-ID cannot be fabricated. The private local MIME archive preserves reply text and attachments; it is not a byte-for-byte copy of the provider's transport MIME.
- Reply and Reply All open the rich-text editor in a dialog. Closing the dialog retains the draft. Formatting includes emphasis, lists, links and quotations. The outgoing HTML and the private MIME archive use the same server-cleaned rich body. Text-only drafts continue to use escaped text. The optional original quote preserves supported styles and embedded images. Both alternatives retain the original attribution with an explicit UTC+08:00 offset.
- Referenced embedded PNG/JPEG/GIF/WebP images are copied from the original private MIME into the reply as inline images. Original ordinary attachments are not automatically forwarded. External image URLs remain in the outbound HTML; the server never downloads them, and the recipient's email client controls whether they appear. Preview images use the same embedded bytes, while external images require 「显示外部图片」.
- Before sending, expand 「预览发送后的邮件排版」 to inspect the generated HTML. The sandbox preview cannot run scripts, submit forms or follow links. Unsupported active elements, SVG, external stylesheets, CSS background-image URLs and client-specific VML are removed; email clients can still render fonts/spacing differently. This is supported original styling, not a guarantee of identical pixels in every client. Already delivered mail is unchanged.
- New attachments are private and limited to five files, 25 MiB combined before encoding and 25 MiB for the complete encoded MIME including body versions and quoted images; approximately 18 MiB of files is a practical ceiling. Original HTML is limited to 1 MiB before/after style expansion; quoted images to 100 unique images/18 MiB, and expanded preview to 32 MiB. Oversized content returns a clear error; cancel quotation to send only the new reply. Missing or unsupported inline images are reported in the rich preview.
- Every send has a persisted request key. Double clicks and retries cannot send the same attempt again. SMTP2GO acceptance is not a claim of final delivery. Ambiguous/partial responses and all HTTP 5xx responses lock the attempt for status checking and provider reconciliation. The local MIME archive remains available for attachment recovery; do not resend blindly.
- Backend replies appear in the backend conversation. They are **not appended to QQ's Sent folder** in this version. Customer replies still reach QQ through Cloudflare and appear after the next sync.
- No AI-generated drafting or automatic customer replies are enabled.

## Local UI verification

`node scripts/preview-admin-mailbox.mjs` starts an isolated fixture UI at `http://127.0.0.1:3127`. All mail responses are local fixtures; it does not load credentials, connect to the database or send mail. Include `[unknown]` in a fixture reply to exercise delivery-unknown locking, `[invalid-parameters]` for parameter paths and safe explanations, `[denied]` for a legacy failure without parameter details, or `[delay]` to test switching conversations while a reply is pending. Stop this server after checking the interface.

### Parameter diagnostics release (2026-10-23)

Deploy the updated application, build and restart using the existing release process. No new environment variables or database migration are required. On a new, confirmed provider rejection, the reply form shows the provider HTTP status, recognized parameter paths (for example `attachments[0].fileblob`), fixed safe explanations and the provider request identifier. Status checks and restored session drafts retain these details. Provider messages and actual rejected values are never copied into diagnostics.

The existing private attempt JSON archive keeps its prepared message and threading metadata; only a validated `providerDiagnostics` property is added on failure. Old failures cannot recover parameter details that were never saved. Unsupported provider explanation wording falls back to a generic explanation while retaining any recognized parameter path. Transport failures, partial acceptance and 5xx responses remain locked as UNKNOWN, and diagnosing an existing attempt never sends mail.

### Long-conversation References compatibility (2026-10-23)

SMTP2GO validates each custom header value against a 255-character cap. For long conversations, the application now compacts only the References value submitted to that endpoint. Complete IDs are retained in historical order: the direct parent is mandatory, the original root is preferred when it fits, followed by recent ancestors that fit. In-Reply-To remains the direct parent. The private archive MIME, database References array, quoted history, message bodies and attachments retain their full existing contents.

A single required Message-ID or In-Reply-To that exceeds the cap cannot be safely shortened; new attempts fail with an explicit 422 before reservation/provider submission. Existing durable attempts are resolved first, so old UNKNOWN results remain locked and cannot be turned into retryable input errors. Deploy/build/restart the application using the existing process; no migration or environment change is required. This does not automatically retry any failed or uncertain message.

The second fixture includes a styled HTML message with a colored table, a CID image and a blocked external image. Check 「原邮件样式」 and the reply preview to verify image/style preservation without contacting a real mailbox.

### 原邮件样式更新部署

本次富文本更新需要部署代码和依赖：先 `npm ci`，再按现有流程构建并重启应用；没有新增数据库迁移或环境变量。已保存原始 MIME 的历史邮件可直接使用，不需要为此重新同步。部署后查看「原邮件样式」，并展开回复排版预览；只有之后新发送的回复会采用更新后的排版。

The [SMTP2GO standard endpoint](https://developers.smtp2go.com/reference/send-standard-email) accepts custom headers and Base64 attachment bytes. This integration explicitly uses `fastaccept: false` and validates the response counters; HTTP 200 alone does not confirm acceptance. The same endpoint is used by the existing admin composer. Its permission and final recipient-side headers still require verification with an explicitly authorized real send.

## 发送失败排查与修复部署

2026-10-14 的排查发现：初版回复调用 `/email/mime`，当前本机配置的 SMTP2GO 密钥对该接口返回 `E_ApiResponseCodes.ENDPOINT_PERMISSION_DENIED`。数据库中三次失败仅保留了通用拒绝状态，不能从旧记录还原每次服务商原文。修复改用原有写信功能使用的 `/email/send`，并保留会话头和附件；无须为本次代码修复增加数据库迁移或 QQ 授权码配置。

1. 将修复代码部署到实际运行 `laifappe.com` 的应用，并按现有发布流程重新构建、重启。只修改本机文件不会更新线上后台。仍须确保服务器 SMTP2GO 密钥具有 `/email/send` 权限。
2. 新失败会显示固定、安全的原因，例如接口权限不足、认证失败或请求被拒绝。「查询失败原因」只读取已有尝试，诊断详情显示错误代码和服务商请求编号。旧版只保存通用错误的记录仍显示通用原因。
3. 原尝试为明确失败时，修复后点击「保留草稿，新建发送尝试」，重新核对收件人和附件后发送。若状态是待确认，不要新建尝试，应先查服务商记录以排除重复投递。
4. `npx tsx scripts/diagnose-mailbox-sending.ts` 只读最近十次尝试的状态和诊断编号，不输出正文或凭据。可选 `--probe-legacy-mime-permission` 向旧 MIME 接口提交不含邮件头、地址的诊断字符串，不能投递邮件；它只帮助确认旧接口的权限拒绝，不能证明标准接口已获授权或真实投递成功。

Local code, database migration, successful QQ login, imported history, production deployment and verified external delivery are separate states. Record each explicitly during rollout.
