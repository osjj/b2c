-- CreateEnum
CREATE TYPE "TranslationStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "currency" VARCHAR(3) NOT NULL DEFAULT 'USD',
ADD COLUMN     "exchange_rate" DECIMAL(18,8),
ADD COLUMN     "locale" VARCHAR(10) NOT NULL DEFAULT 'en';

-- AlterTable
ALTER TABLE "quotes" ADD COLUMN     "currency" VARCHAR(3) NOT NULL DEFAULT 'USD',
ADD COLUMN     "exchange_rate" DECIMAL(18,8),
ADD COLUMN     "locale" VARCHAR(10) NOT NULL DEFAULT 'en';

-- CreateTable
CREATE TABLE "product_translations" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "locale" VARCHAR(10) NOT NULL,
    "status" "TranslationStatus" NOT NULL DEFAULT 'DRAFT',
    "name" TEXT NOT NULL,
    "description" TEXT,
    "specifications" JSONB,
    "content" JSONB,
    "meta_title" TEXT,
    "meta_description" TEXT,
    "meta_keywords" TEXT,
    "og_title" TEXT,
    "og_description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_image_translations" (
    "id" TEXT NOT NULL,
    "product_image_id" TEXT NOT NULL,
    "locale" VARCHAR(10) NOT NULL,
    "status" "TranslationStatus" NOT NULL DEFAULT 'DRAFT',
    "alt" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_image_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_variant_translations" (
    "id" TEXT NOT NULL,
    "product_variant_id" TEXT NOT NULL,
    "locale" VARCHAR(10) NOT NULL,
    "status" "TranslationStatus" NOT NULL DEFAULT 'DRAFT',
    "name" TEXT NOT NULL,
    "options" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_variant_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "category_translations" (
    "id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "locale" VARCHAR(10) NOT NULL,
    "status" "TranslationStatus" NOT NULL DEFAULT 'DRAFT',
    "name" TEXT NOT NULL,
    "description" TEXT,
    "meta_title" TEXT,
    "meta_description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "category_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collection_translations" (
    "id" TEXT NOT NULL,
    "collection_id" TEXT NOT NULL,
    "locale" VARCHAR(10) NOT NULL,
    "status" "TranslationStatus" NOT NULL DEFAULT 'DRAFT',
    "name" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "collection_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attribute_translations" (
    "id" TEXT NOT NULL,
    "attribute_id" TEXT NOT NULL,
    "locale" VARCHAR(10) NOT NULL,
    "status" "TranslationStatus" NOT NULL DEFAULT 'DRAFT',
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "attribute_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attribute_option_translations" (
    "id" TEXT NOT NULL,
    "attribute_option_id" TEXT NOT NULL,
    "locale" VARCHAR(10) NOT NULL,
    "status" "TranslationStatus" NOT NULL DEFAULT 'DRAFT',
    "value" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "attribute_option_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_attribute_value_translations" (
    "id" TEXT NOT NULL,
    "product_attribute_value_id" TEXT NOT NULL,
    "locale" VARCHAR(10) NOT NULL,
    "status" "TranslationStatus" NOT NULL DEFAULT 'DRAFT',
    "text_value" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_attribute_value_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "solution_translations" (
    "id" TEXT NOT NULL,
    "solution_id" TEXT NOT NULL,
    "locale" VARCHAR(10) NOT NULL,
    "status" "TranslationStatus" NOT NULL DEFAULT 'DRAFT',
    "title" TEXT NOT NULL,
    "excerpt" TEXT,
    "seo_title" TEXT,
    "seo_description" TEXT,
    "seo_keywords" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "solution_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "solution_section_translations" (
    "id" TEXT NOT NULL,
    "solution_section_id" TEXT NOT NULL,
    "locale" VARCHAR(10) NOT NULL,
    "status" "TranslationStatus" NOT NULL DEFAULT 'DRAFT',
    "title" TEXT,
    "data" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "solution_section_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blog_post_translations" (
    "id" TEXT NOT NULL,
    "blog_post_id" TEXT NOT NULL,
    "locale" VARCHAR(10) NOT NULL,
    "status" "TranslationStatus" NOT NULL DEFAULT 'DRAFT',
    "title" TEXT NOT NULL,
    "excerpt" TEXT,
    "content" JSONB,
    "seo_title" TEXT,
    "seo_description" TEXT,
    "seo_keywords" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blog_post_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_study_translations" (
    "id" TEXT NOT NULL,
    "case_study_id" TEXT NOT NULL,
    "locale" VARCHAR(10) NOT NULL,
    "status" "TranslationStatus" NOT NULL DEFAULT 'DRAFT',
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "country" TEXT NOT NULL DEFAULT '',
    "industry" TEXT NOT NULL DEFAULT '',
    "buyer_profile" TEXT NOT NULL DEFAULT '',
    "cover_alt" TEXT NOT NULL DEFAULT '',
    "procurement" JSONB NOT NULL DEFAULT '[]',
    "customization" TEXT NOT NULL DEFAULT '',
    "sections" JSONB NOT NULL DEFAULT '[]',
    "timeline" JSONB NOT NULL DEFAULT '[]',
    "gallery" JSONB NOT NULL DEFAULT '[]',
    "related_links" JSONB NOT NULL DEFAULT '[]',
    "seo_title" TEXT NOT NULL DEFAULT '',
    "seo_description" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "case_study_translations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "product_translations_locale_status_idx" ON "product_translations"("locale", "status");

-- CreateIndex
CREATE INDEX "product_translations_locale_name_idx" ON "product_translations"("locale", "name");

-- CreateIndex
CREATE UNIQUE INDEX "product_translations_product_id_locale_key" ON "product_translations"("product_id", "locale");

-- CreateIndex
CREATE INDEX "product_image_translations_locale_status_idx" ON "product_image_translations"("locale", "status");

-- CreateIndex
CREATE UNIQUE INDEX "product_image_translations_product_image_id_locale_key" ON "product_image_translations"("product_image_id", "locale");

-- CreateIndex
CREATE INDEX "product_variant_translations_locale_status_idx" ON "product_variant_translations"("locale", "status");

-- CreateIndex
CREATE UNIQUE INDEX "product_variant_translations_product_variant_id_locale_key" ON "product_variant_translations"("product_variant_id", "locale");

-- CreateIndex
CREATE INDEX "category_translations_locale_status_idx" ON "category_translations"("locale", "status");

-- CreateIndex
CREATE UNIQUE INDEX "category_translations_category_id_locale_key" ON "category_translations"("category_id", "locale");

-- CreateIndex
CREATE INDEX "collection_translations_locale_status_idx" ON "collection_translations"("locale", "status");

-- CreateIndex
CREATE UNIQUE INDEX "collection_translations_collection_id_locale_key" ON "collection_translations"("collection_id", "locale");

-- CreateIndex
CREATE INDEX "attribute_translations_locale_status_idx" ON "attribute_translations"("locale", "status");

-- CreateIndex
CREATE UNIQUE INDEX "attribute_translations_attribute_id_locale_key" ON "attribute_translations"("attribute_id", "locale");

-- CreateIndex
CREATE INDEX "attribute_option_translations_locale_status_idx" ON "attribute_option_translations"("locale", "status");

-- CreateIndex
CREATE UNIQUE INDEX "attribute_option_translations_attribute_option_id_locale_key" ON "attribute_option_translations"("attribute_option_id", "locale");

-- CreateIndex
CREATE INDEX "product_attribute_value_translations_locale_status_idx" ON "product_attribute_value_translations"("locale", "status");

-- CreateIndex
CREATE UNIQUE INDEX "product_attribute_value_translations_product_attribute_valu_key" ON "product_attribute_value_translations"("product_attribute_value_id", "locale");

-- CreateIndex
CREATE INDEX "solution_translations_locale_status_idx" ON "solution_translations"("locale", "status");

-- CreateIndex
CREATE UNIQUE INDEX "solution_translations_solution_id_locale_key" ON "solution_translations"("solution_id", "locale");

-- CreateIndex
CREATE INDEX "solution_section_translations_locale_status_idx" ON "solution_section_translations"("locale", "status");

-- CreateIndex
CREATE UNIQUE INDEX "solution_section_translations_solution_section_id_locale_key" ON "solution_section_translations"("solution_section_id", "locale");

-- CreateIndex
CREATE INDEX "blog_post_translations_locale_status_idx" ON "blog_post_translations"("locale", "status");

-- CreateIndex
CREATE UNIQUE INDEX "blog_post_translations_blog_post_id_locale_key" ON "blog_post_translations"("blog_post_id", "locale");

-- CreateIndex
CREATE INDEX "case_study_translations_locale_status_idx" ON "case_study_translations"("locale", "status");

-- CreateIndex
CREATE UNIQUE INDEX "case_study_translations_case_study_id_locale_key" ON "case_study_translations"("case_study_id", "locale");

-- AddForeignKey
ALTER TABLE "product_translations" ADD CONSTRAINT "product_translations_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_image_translations" ADD CONSTRAINT "product_image_translations_product_image_id_fkey" FOREIGN KEY ("product_image_id") REFERENCES "product_images"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_variant_translations" ADD CONSTRAINT "product_variant_translations_product_variant_id_fkey" FOREIGN KEY ("product_variant_id") REFERENCES "product_variants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "category_translations" ADD CONSTRAINT "category_translations_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_translations" ADD CONSTRAINT "collection_translations_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "collections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attribute_translations" ADD CONSTRAINT "attribute_translations_attribute_id_fkey" FOREIGN KEY ("attribute_id") REFERENCES "attributes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attribute_option_translations" ADD CONSTRAINT "attribute_option_translations_attribute_option_id_fkey" FOREIGN KEY ("attribute_option_id") REFERENCES "attribute_options"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_attribute_value_translations" ADD CONSTRAINT "product_attribute_value_translations_product_attribute_val_fkey" FOREIGN KEY ("product_attribute_value_id") REFERENCES "product_attribute_values"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solution_translations" ADD CONSTRAINT "solution_translations_solution_id_fkey" FOREIGN KEY ("solution_id") REFERENCES "solutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solution_section_translations" ADD CONSTRAINT "solution_section_translations_solution_section_id_fkey" FOREIGN KEY ("solution_section_id") REFERENCES "solution_sections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blog_post_translations" ADD CONSTRAINT "blog_post_translations_blog_post_id_fkey" FOREIGN KEY ("blog_post_id") REFERENCES "blog_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_study_translations" ADD CONSTRAINT "case_study_translations_case_study_id_fkey" FOREIGN KEY ("case_study_id") REFERENCES "case_studies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
