-- CreateTable
CREATE TABLE "internal_certificates" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "standard" TEXT NOT NULL DEFAULT '',
    "number" TEXT NOT NULL DEFAULT '',
    "model" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',
    "expires_at" DATE,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "internal_certificates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "internal_certificate_files" (
    "id" UUID NOT NULL,
    "certificate_id" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "content_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "storage_provider" TEXT NOT NULL,
    "uploaded_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "removed_at" TIMESTAMP(3),

    CONSTRAINT "internal_certificate_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "certificate_product_links" (
    "certificate_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,

    CONSTRAINT "certificate_product_links_pkey" PRIMARY KEY ("certificate_id","product_id")
);

-- CreateTable
CREATE TABLE "certificate_common_product_links" (
    "certificate_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,

    CONSTRAINT "certificate_common_product_links_pkey" PRIMARY KEY ("certificate_id","product_id")
);

-- CreateIndex
CREATE INDEX "internal_certificates_archived_updated_at_idx" ON "internal_certificates"("archived", "updated_at");

-- CreateIndex
CREATE INDEX "internal_certificates_archived_expires_at_idx" ON "internal_certificates"("archived", "expires_at");

-- CreateIndex
CREATE INDEX "internal_certificate_files_certificate_id_removed_at_idx" ON "internal_certificate_files"("certificate_id", "removed_at");

-- CreateIndex
CREATE INDEX "certificate_product_links_product_id_idx" ON "certificate_product_links"("product_id");

-- CreateIndex
CREATE INDEX "certificate_common_product_links_product_id_idx" ON "certificate_common_product_links"("product_id");

-- AddForeignKey
ALTER TABLE "internal_certificate_files" ADD CONSTRAINT "internal_certificate_files_certificate_id_fkey" FOREIGN KEY ("certificate_id") REFERENCES "internal_certificates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificate_product_links" ADD CONSTRAINT "certificate_product_links_certificate_id_fkey" FOREIGN KEY ("certificate_id") REFERENCES "internal_certificates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificate_product_links" ADD CONSTRAINT "certificate_product_links_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificate_common_product_links" ADD CONSTRAINT "certificate_common_product_links_certificate_id_fkey" FOREIGN KEY ("certificate_id") REFERENCES "internal_certificates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificate_common_product_links" ADD CONSTRAINT "certificate_common_product_links_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "quotation_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
