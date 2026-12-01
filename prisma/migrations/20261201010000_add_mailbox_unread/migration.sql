-- Rows already in the mailbox start read. Only newly imported inbound mail
-- explicitly opts in to unread, independently of the provider's Seen flags.
ALTER TABLE "admin_mailbox_messages"
  ADD COLUMN "unread" BOOLEAN NOT NULL DEFAULT false,
  ADD CONSTRAINT "admin_mailbox_messages_unread_inbound"
    CHECK (NOT "unread" OR "direction" = 'INBOUND');

CREATE INDEX "admin_mailbox_messages_account_unread_threadKey_idx"
  ON "admin_mailbox_messages" ("account", "unread", "threadKey");
