-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "citext";

-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "vector";

-- CreateEnum
CREATE TYPE "prompt_type" AS ENUM ('prompt', 'skill', 'workflow');

-- CreateEnum
CREATE TYPE "visibility" AS ENUM ('private', 'public');

-- CreateEnum
CREATE TYPE "publication_status" AS ENUM ('draft', 'submitted', 'changes_requested', 'rejected', 'published', 'archived');

-- CreateEnum
CREATE TYPE "access" AS ENUM ('free', 'paid');

-- CreateEnum
CREATE TYPE "revision_state" AS ENUM ('editing', 'submitted', 'changes_requested', 'approved', 'rejected', 'superseded');

-- CreateEnum
CREATE TYPE "tag_kind" AS ENUM ('topic', 'task', 'output_type', 'ai_tool');

-- CreateEnum
CREATE TYPE "order_status" AS ENUM ('created', 'attempted', 'paid', 'failed', 'cancelled', 'expired');

-- CreateEnum
CREATE TYPE "payment_status" AS ENUM ('authorized', 'captured', 'failed', 'refunded', 'partially_refunded');

-- CreateEnum
CREATE TYPE "refund_status" AS ENUM ('pending', 'processed', 'failed');

-- CreateEnum
CREATE TYPE "entitlement_status" AS ENUM ('active', 'revoked');

-- CreateEnum
CREATE TYPE "webhook_event_status" AS ENUM ('received', 'processed', 'ignored', 'failed');

-- CreateEnum
CREATE TYPE "review_decision_kind" AS ENUM ('approve', 'request_changes', 'reject');

-- CreateEnum
CREATE TYPE "test_outcome" AS ENUM ('pass', 'fail');

-- CreateEnum
CREATE TYPE "report_reason" AS ENUM ('broken', 'misleading', 'copied', 'unsafe', 'spam', 'other');

-- CreateEnum
CREATE TYPE "report_status" AS ENUM ('open', 'actioned', 'dismissed');

-- CreateEnum
CREATE TYPE "job_status" AS ENUM ('pending', 'running', 'done', 'failed');

-- CreateTable
CREATE TABLE "user" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "email_verified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "role" TEXT DEFAULT 'user',
    "banned" BOOLEAN DEFAULT false,
    "ban_reason" TEXT,
    "ban_expires" TIMESTAMPTZ(3),

    CONSTRAINT "user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session" (
    "id" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "token" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "user_id" TEXT NOT NULL,
    "impersonated_by" TEXT,

    CONSTRAINT "session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account" (
    "id" TEXT NOT NULL,
    "account_id" TEXT NOT NULL,
    "provider_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "access_token" TEXT,
    "refresh_token" TEXT,
    "id_token" TEXT,
    "access_token_expires_at" TIMESTAMPTZ(3),
    "refresh_token_expires_at" TIMESTAMPTZ(3),
    "scope" TEXT,
    "password" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile" (
    "user_id" TEXT NOT NULL,
    "handle" CITEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "bio" TEXT,
    "avatar_key" TEXT,
    "is_official" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "profile_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "hub" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "image_key" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "hub_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tag" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "tag_kind" NOT NULL DEFAULT 'topic',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prompt" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "owner_id" TEXT,
    "type" "prompt_type" NOT NULL DEFAULT 'prompt',
    "visibility" "visibility" NOT NULL DEFAULT 'private',
    "status" "publication_status" NOT NULL DEFAULT 'draft',
    "access" "access" NOT NULL DEFAULT 'free',
    "price_minor" INTEGER,
    "currency" CHAR(3),
    "published_revision_id" UUID,
    "star_count" INTEGER NOT NULL DEFAULT 0,
    "is_seed" BOOLEAN NOT NULL DEFAULT false,
    "published_at" TIMESTAMPTZ(3),
    "archived_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "prompt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prompt_revision" (
    "id" UUID NOT NULL,
    "prompt_id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "author_id" TEXT,
    "state" "revision_state" NOT NULL DEFAULT 'editing',
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "hub_id" UUID,
    "language" TEXT NOT NULL DEFAULT 'en',
    "intended_use" TEXT NOT NULL DEFAULT '',
    "requirements" TEXT NOT NULL DEFAULT '',
    "usage_instructions" TEXT NOT NULL DEFAULT '',
    "limitations" TEXT NOT NULL DEFAULT '',
    "attribution" TEXT,
    "locked_preview" TEXT,
    "placeholders" JSONB NOT NULL DEFAULT '[]',
    "content_hash" TEXT,
    "submitted_at" TIMESTAMPTZ(3),
    "approved_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "prompt_revision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prompt_revision_body" (
    "revision_id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prompt_revision_body_pkey" PRIMARY KEY ("revision_id")
);

-- CreateTable
CREATE TABLE "example" (
    "id" UUID NOT NULL,
    "revision_id" UUID NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "sample_input_label" TEXT,
    "sample_input" TEXT,
    "sample_asset_key" TEXT,
    "output" TEXT NOT NULL,
    "model_name" TEXT,
    "generated_on" DATE,
    "is_synthetic" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "example_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "revision_tag" (
    "revision_id" UUID NOT NULL,
    "tag_id" UUID NOT NULL,

    CONSTRAINT "revision_tag_pkey" PRIMARY KEY ("revision_id","tag_id")
);

-- CreateTable
CREATE TABLE "star" (
    "user_id" TEXT NOT NULL,
    "prompt_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "star_pkey" PRIMARY KEY ("user_id","prompt_id")
);

-- CreateTable
CREATE TABLE "collection" (
    "id" UUID NOT NULL,
    "slug" TEXT,
    "owner_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "visibility" "visibility" NOT NULL DEFAULT 'private',
    "is_official" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "collection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collection_item" (
    "collection_id" UUID NOT NULL,
    "prompt_id" UUID NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "added_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "collection_item_pkey" PRIMARY KEY ("collection_id","prompt_id")
);

-- CreateTable
CREATE TABLE "purchase_order" (
    "id" UUID NOT NULL,
    "buyer_id" TEXT,
    "prompt_id" UUID NOT NULL,
    "revision_id" UUID NOT NULL,
    "amount_minor" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "status" "order_status" NOT NULL DEFAULT 'created',
    "provider" TEXT NOT NULL DEFAULT 'razorpay',
    "provider_order_id" TEXT,
    "paid_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "purchase_order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "provider_payment_id" TEXT NOT NULL,
    "status" "payment_status" NOT NULL,
    "amount_minor" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "method" TEXT,
    "error_code" TEXT,
    "captured_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refund" (
    "id" UUID NOT NULL,
    "payment_id" UUID NOT NULL,
    "provider_refund_id" TEXT NOT NULL,
    "amount_minor" INTEGER NOT NULL,
    "status" "refund_status" NOT NULL DEFAULT 'pending',
    "reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "refund_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "entitlement" (
    "id" UUID NOT NULL,
    "buyer_id" TEXT NOT NULL,
    "prompt_id" UUID NOT NULL,
    "revision_id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "status" "entitlement_status" NOT NULL DEFAULT 'active',
    "granted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ(3),
    "revoke_reason" TEXT,

    CONSTRAINT "entitlement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_webhook_event" (
    "id" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "event_id" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "webhook_event_status" NOT NULL DEFAULT 'received',
    "error" TEXT,
    "received_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMPTZ(3),

    CONSTRAINT "payment_webhook_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "review_decision" (
    "id" UUID NOT NULL,
    "revision_id" UUID NOT NULL,
    "reviewer_id" TEXT,
    "decision" "review_decision_kind" NOT NULL,
    "note_to_author" TEXT,
    "internal_note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "review_decision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "revision_test" (
    "id" UUID NOT NULL,
    "revision_id" UUID NOT NULL,
    "tested_by" TEXT,
    "model_name" TEXT NOT NULL,
    "tested_on" DATE NOT NULL,
    "outcome" "test_outcome" NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "revision_test_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report" (
    "id" UUID NOT NULL,
    "prompt_id" UUID NOT NULL,
    "revision_id" UUID,
    "reporter_id" TEXT,
    "reason" "report_reason" NOT NULL,
    "details" TEXT NOT NULL DEFAULT '',
    "status" "report_status" NOT NULL DEFAULT 'open',
    "handled_by" TEXT,
    "handled_at" TIMESTAMPTZ(3),
    "resolution_note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "report_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_log" (
    "id" BIGSERIAL NOT NULL,
    "actor_id" TEXT,
    "action" TEXT NOT NULL,
    "target_type" TEXT NOT NULL,
    "target_id" TEXT NOT NULL,
    "data" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "search_document" (
    "prompt_id" UUID NOT NULL,
    "revision_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "tag_text" TEXT NOT NULL DEFAULT '',
    "hub_id" UUID,
    "language" TEXT NOT NULL,
    "access" "access" NOT NULL,
    "ai_tools" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "search_tsv" tsvector GENERATED ALWAYS AS (
        setweight(to_tsvector('english', coalesce("title", '')), 'A') ||
        setweight(to_tsvector('english', coalesce("summary", '')), 'B') ||
        setweight(to_tsvector('simple', coalesce("tag_text", '')), 'C')
    ) STORED,
    "embedding" vector(1536),
    "embedding_model" TEXT,
    "indexed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "search_document_pkey" PRIMARY KEY ("prompt_id")
);

-- CreateTable
CREATE TABLE "job_outbox" (
    "id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "status" "job_status" NOT NULL DEFAULT 'pending',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "run_after" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_error" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_outbox_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_email_key" ON "user"("email");

-- CreateIndex
CREATE UNIQUE INDEX "session_token_key" ON "session"("token");

-- CreateIndex
CREATE INDEX "session_user_id_idx" ON "session"("user_id");

-- CreateIndex
CREATE INDEX "account_user_id_idx" ON "account"("user_id");

-- CreateIndex
CREATE INDEX "verification_identifier_idx" ON "verification"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "profile_handle_key" ON "profile"("handle");

-- CreateIndex
CREATE UNIQUE INDEX "hub_slug_key" ON "hub"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "tag_slug_key" ON "tag"("slug");

-- CreateIndex
CREATE INDEX "tag_kind_idx" ON "tag"("kind");

-- CreateIndex
CREATE UNIQUE INDEX "prompt_slug_key" ON "prompt"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "prompt_published_revision_id_key" ON "prompt"("published_revision_id");

-- CreateIndex
CREATE INDEX "prompt_public_newest_idx" ON "prompt"("published_at" DESC, "id") WHERE (visibility = 'public' AND status = 'published');

-- CreateIndex
CREATE INDEX "prompt_public_stars_idx" ON "prompt"("star_count" DESC, "id") WHERE (visibility = 'public' AND status = 'published');

-- CreateIndex
CREATE INDEX "prompt_owner_id_updated_at_idx" ON "prompt"("owner_id", "updated_at" DESC);

-- CreateIndex
CREATE INDEX "prompt_revision_prompt_id_version_idx" ON "prompt_revision"("prompt_id", "version" DESC);

-- CreateIndex
CREATE INDEX "prompt_revision_review_queue_idx" ON "prompt_revision"("submitted_at") WHERE (state = 'submitted');

-- CreateIndex
CREATE INDEX "prompt_revision_content_hash_idx" ON "prompt_revision"("content_hash");

-- CreateIndex
CREATE INDEX "prompt_revision_hub_id_idx" ON "prompt_revision"("hub_id");

-- CreateIndex
CREATE UNIQUE INDEX "prompt_revision_prompt_id_version_key" ON "prompt_revision"("prompt_id", "version");

-- CreateIndex
CREATE INDEX "example_revision_id_position_idx" ON "example"("revision_id", "position");

-- CreateIndex
CREATE INDEX "revision_tag_tag_id_revision_id_idx" ON "revision_tag"("tag_id", "revision_id");

-- CreateIndex
CREATE INDEX "star_prompt_id_idx" ON "star"("prompt_id");

-- CreateIndex
CREATE INDEX "star_user_id_created_at_idx" ON "star"("user_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "collection_slug_key" ON "collection"("slug");

-- CreateIndex
CREATE INDEX "collection_owner_id_idx" ON "collection"("owner_id");

-- CreateIndex
CREATE INDEX "collection_item_prompt_id_idx" ON "collection_item"("prompt_id");

-- CreateIndex
CREATE UNIQUE INDEX "purchase_order_provider_order_id_key" ON "purchase_order"("provider_order_id");

-- CreateIndex
CREATE INDEX "purchase_order_buyer_id_created_at_idx" ON "purchase_order"("buyer_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "purchase_order_prompt_id_idx" ON "purchase_order"("prompt_id");

-- CreateIndex
CREATE UNIQUE INDEX "purchase_order_one_open_idx" ON "purchase_order"("buyer_id", "prompt_id") WHERE (status IN ('created', 'attempted'));

-- CreateIndex
CREATE UNIQUE INDEX "payment_provider_payment_id_key" ON "payment"("provider_payment_id");

-- CreateIndex
CREATE INDEX "payment_order_id_idx" ON "payment"("order_id");

-- CreateIndex
CREATE UNIQUE INDEX "refund_provider_refund_id_key" ON "refund"("provider_refund_id");

-- CreateIndex
CREATE INDEX "refund_payment_id_idx" ON "refund"("payment_id");

-- CreateIndex
CREATE UNIQUE INDEX "entitlement_order_id_key" ON "entitlement"("order_id");

-- CreateIndex
CREATE INDEX "entitlement_buyer_id_granted_at_idx" ON "entitlement"("buyer_id", "granted_at" DESC);

-- CreateIndex
CREATE INDEX "entitlement_prompt_id_idx" ON "entitlement"("prompt_id");

-- CreateIndex
CREATE UNIQUE INDEX "entitlement_one_active_idx" ON "entitlement"("buyer_id", "prompt_id") WHERE (status = 'active');

-- CreateIndex
CREATE UNIQUE INDEX "payment_webhook_event_provider_event_id_key" ON "payment_webhook_event"("provider", "event_id");

-- CreateIndex
CREATE INDEX "review_decision_revision_id_created_at_idx" ON "review_decision"("revision_id", "created_at");

-- CreateIndex
CREATE INDEX "revision_test_revision_id_idx" ON "revision_test"("revision_id");

-- CreateIndex
CREATE INDEX "report_status_created_at_idx" ON "report"("status", "created_at");

-- CreateIndex
CREATE INDEX "report_prompt_id_idx" ON "report"("prompt_id");

-- CreateIndex
CREATE UNIQUE INDEX "report_one_open_idx" ON "report"("reporter_id", "prompt_id") WHERE (status = 'open');

-- CreateIndex
CREATE INDEX "audit_log_target_type_target_id_created_at_idx" ON "audit_log"("target_type", "target_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_log_actor_id_created_at_idx" ON "audit_log"("actor_id", "created_at");

-- CreateIndex
CREATE INDEX "search_document_search_tsv_idx" ON "search_document" USING GIN ("search_tsv");

-- CreateIndex
CREATE INDEX "search_document_ai_tools_idx" ON "search_document" USING GIN ("ai_tools");

-- CreateIndex
CREATE INDEX "search_document_hub_id_access_language_idx" ON "search_document"("hub_id", "access", "language");

-- CreateIndex
CREATE INDEX "job_outbox_pending_idx" ON "job_outbox"("run_after") WHERE (status = 'pending');

-- AddForeignKey
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile" ADD CONSTRAINT "profile_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prompt" ADD CONSTRAINT "prompt_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prompt" ADD CONSTRAINT "prompt_published_revision_id_fkey" FOREIGN KEY ("published_revision_id") REFERENCES "prompt_revision"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prompt_revision" ADD CONSTRAINT "prompt_revision_prompt_id_fkey" FOREIGN KEY ("prompt_id") REFERENCES "prompt"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prompt_revision" ADD CONSTRAINT "prompt_revision_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prompt_revision" ADD CONSTRAINT "prompt_revision_hub_id_fkey" FOREIGN KEY ("hub_id") REFERENCES "hub"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prompt_revision_body" ADD CONSTRAINT "prompt_revision_body_revision_id_fkey" FOREIGN KEY ("revision_id") REFERENCES "prompt_revision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "example" ADD CONSTRAINT "example_revision_id_fkey" FOREIGN KEY ("revision_id") REFERENCES "prompt_revision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "revision_tag" ADD CONSTRAINT "revision_tag_revision_id_fkey" FOREIGN KEY ("revision_id") REFERENCES "prompt_revision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "revision_tag" ADD CONSTRAINT "revision_tag_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "tag"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "star" ADD CONSTRAINT "star_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "star" ADD CONSTRAINT "star_prompt_id_fkey" FOREIGN KEY ("prompt_id") REFERENCES "prompt"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection" ADD CONSTRAINT "collection_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_item" ADD CONSTRAINT "collection_item_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "collection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_item" ADD CONSTRAINT "collection_item_prompt_id_fkey" FOREIGN KEY ("prompt_id") REFERENCES "prompt"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order" ADD CONSTRAINT "purchase_order_buyer_id_fkey" FOREIGN KEY ("buyer_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order" ADD CONSTRAINT "purchase_order_prompt_id_fkey" FOREIGN KEY ("prompt_id") REFERENCES "prompt"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order" ADD CONSTRAINT "purchase_order_revision_id_fkey" FOREIGN KEY ("revision_id") REFERENCES "prompt_revision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment" ADD CONSTRAINT "payment_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "purchase_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refund" ADD CONSTRAINT "refund_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entitlement" ADD CONSTRAINT "entitlement_buyer_id_fkey" FOREIGN KEY ("buyer_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entitlement" ADD CONSTRAINT "entitlement_prompt_id_fkey" FOREIGN KEY ("prompt_id") REFERENCES "prompt"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entitlement" ADD CONSTRAINT "entitlement_revision_id_fkey" FOREIGN KEY ("revision_id") REFERENCES "prompt_revision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entitlement" ADD CONSTRAINT "entitlement_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "purchase_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_decision" ADD CONSTRAINT "review_decision_revision_id_fkey" FOREIGN KEY ("revision_id") REFERENCES "prompt_revision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_decision" ADD CONSTRAINT "review_decision_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "revision_test" ADD CONSTRAINT "revision_test_revision_id_fkey" FOREIGN KEY ("revision_id") REFERENCES "prompt_revision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "revision_test" ADD CONSTRAINT "revision_test_tested_by_fkey" FOREIGN KEY ("tested_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report" ADD CONSTRAINT "report_prompt_id_fkey" FOREIGN KEY ("prompt_id") REFERENCES "prompt"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report" ADD CONSTRAINT "report_revision_id_fkey" FOREIGN KEY ("revision_id") REFERENCES "prompt_revision"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report" ADD CONSTRAINT "report_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report" ADD CONSTRAINT "report_handled_by_fkey" FOREIGN KEY ("handled_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "search_document" ADD CONSTRAINT "search_document_prompt_id_fkey" FOREIGN KEY ("prompt_id") REFERENCES "prompt"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "search_document" ADD CONSTRAINT "search_document_revision_id_fkey" FOREIGN KEY ("revision_id") REFERENCES "prompt_revision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "search_document" ADD CONSTRAINT "search_document_hub_id_fkey" FOREIGN KEY ("hub_id") REFERENCES "hub"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ===========================================================================
-- Hand-written below this line: rules Prisma's schema language cannot express.
-- Prisma does not manage CHECK constraints, triggers or the HNSW index, so
-- later `prisma migrate diff` runs leave them alone. See prisma/README.md.
-- ===========================================================================

-- Semantic search index (cosine distance on OpenAI-style embeddings).
CREATE INDEX "search_document_embedding_hnsw_idx" ON "search_document" USING hnsw ("embedding" vector_cosine_ops);

-- ---------------------------------------------------------------------------
-- CHECK constraints
-- ---------------------------------------------------------------------------

ALTER TABLE "profile"
    ADD CONSTRAINT "profile_handle_format" CHECK ("handle"::text ~ '^[a-z0-9_]{3,30}$'),
    ADD CONSTRAINT "profile_display_name_length" CHECK (char_length("display_name") BETWEEN 1 AND 60),
    ADD CONSTRAINT "profile_bio_length" CHECK ("bio" IS NULL OR char_length("bio") <= 280);

ALTER TABLE "hub" ADD CONSTRAINT "hub_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
ALTER TABLE "tag" ADD CONSTRAINT "tag_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
ALTER TABLE "collection" ADD CONSTRAINT "collection_slug_format" CHECK ("slug" IS NULL OR "slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

ALTER TABLE "prompt"
    ADD CONSTRAINT "prompt_slug_format" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    -- Free prompts have no price; paid prompts have a positive price and a currency.
    ADD CONSTRAINT "prompt_price_matches_access" CHECK (
        ("access" = 'free' AND "price_minor" IS NULL AND "currency" IS NULL)
        OR ("access" = 'paid' AND "price_minor" > 0 AND "currency" ~ '^[A-Z]{3}$')
    ),
    -- A published prompt is public and points at a published revision.
    ADD CONSTRAINT "prompt_published_is_public" CHECK (
        "status" <> 'published' OR ("visibility" = 'public' AND "published_revision_id" IS NOT NULL)
    ),
    -- A private prompt is only ever a draft or archived.
    ADD CONSTRAINT "prompt_private_status" CHECK ("visibility" <> 'private' OR "status" IN ('draft', 'archived')),
    ADD CONSTRAINT "prompt_star_count_nonnegative" CHECK ("star_count" >= 0);

ALTER TABLE "prompt_revision"
    ADD CONSTRAINT "prompt_revision_version_positive" CHECK ("version" >= 1),
    ADD CONSTRAINT "prompt_revision_title_length" CHECK (char_length("title") BETWEEN 1 AND 120),
    ADD CONSTRAINT "prompt_revision_placeholders_array" CHECK (jsonb_typeof("placeholders") = 'array');

ALTER TABLE "prompt_revision_body" ADD CONSTRAINT "prompt_revision_body_length" CHECK (char_length("body") BETWEEN 1 AND 20000);

ALTER TABLE "purchase_order"
    ADD CONSTRAINT "purchase_order_amount_positive" CHECK ("amount_minor" > 0),
    ADD CONSTRAINT "purchase_order_currency_format" CHECK ("currency" ~ '^[A-Z]{3}$');
ALTER TABLE "payment"
    ADD CONSTRAINT "payment_amount_positive" CHECK ("amount_minor" > 0),
    ADD CONSTRAINT "payment_currency_format" CHECK ("currency" ~ '^[A-Z]{3}$');
ALTER TABLE "refund" ADD CONSTRAINT "refund_amount_positive" CHECK ("amount_minor" > 0);

ALTER TABLE "report" ADD CONSTRAINT "report_details_length" CHECK (char_length("details") <= 2000);
ALTER TABLE "job_outbox" ADD CONSTRAINT "job_outbox_attempts_nonnegative" CHECK ("attempts" >= 0);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- Star count always comes from real star rows.
CREATE FUNCTION "prompy_star_count"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE "prompt" SET "star_count" = "star_count" + 1 WHERE "id" = NEW."prompt_id";
    ELSE
        UPDATE "prompt" SET "star_count" = "star_count" - 1 WHERE "id" = OLD."prompt_id";
    END IF;
    RETURN NULL;
END $$;
CREATE TRIGGER "star_count_sync" AFTER INSERT OR DELETE ON "star"
    FOR EACH ROW EXECUTE FUNCTION "prompy_star_count"();

-- A revision is editable only while it is being written or after changes were requested.
-- Once submitted, only its review state and review timestamps may change.
CREATE FUNCTION "prompy_revision_frozen"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF OLD."state" NOT IN ('editing', 'changes_requested')
       AND (to_jsonb(NEW) - 'state' - 'submitted_at' - 'approved_at' - 'updated_at')
           IS DISTINCT FROM (to_jsonb(OLD) - 'state' - 'submitted_at' - 'approved_at' - 'updated_at')
       -- deleting the author's account may clear author_id
       AND (to_jsonb(NEW) - 'state' - 'submitted_at' - 'approved_at' - 'updated_at' - 'author_id')
           IS DISTINCT FROM (to_jsonb(OLD) - 'state' - 'submitted_at' - 'approved_at' - 'updated_at' - 'author_id')
    THEN
        RAISE EXCEPTION 'prompt_revision % is frozen in state %', OLD."id", OLD."state" USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER "prompt_revision_frozen" BEFORE UPDATE ON "prompt_revision"
    FOR EACH ROW EXECUTE FUNCTION "prompy_revision_frozen"();

-- Body, examples and tags of a frozen revision cannot be added or changed.
CREATE FUNCTION "prompy_revision_child_frozen"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE s "revision_state";
BEGIN
    SELECT "state" INTO s FROM "prompt_revision" WHERE "id" = NEW."revision_id";
    IF s IS NOT NULL AND s NOT IN ('editing', 'changes_requested') THEN
        RAISE EXCEPTION 'revision % is frozen in state %', NEW."revision_id", s USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER "prompt_revision_body_frozen" BEFORE INSERT OR UPDATE ON "prompt_revision_body"
    FOR EACH ROW EXECUTE FUNCTION "prompy_revision_child_frozen"();
CREATE TRIGGER "example_frozen" BEFORE INSERT OR UPDATE ON "example"
    FOR EACH ROW EXECUTE FUNCTION "prompy_revision_child_frozen"();
CREATE TRIGGER "revision_tag_frozen" BEFORE INSERT OR UPDATE ON "revision_tag"
    FOR EACH ROW EXECUTE FUNCTION "prompy_revision_child_frozen"();

-- The published revision must be an approved revision of the same prompt.
CREATE FUNCTION "prompy_published_revision_valid"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW."published_revision_id" IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM "prompt_revision" r
        WHERE r."id" = NEW."published_revision_id" AND r."prompt_id" = NEW."id" AND r."state" = 'approved'
    ) THEN
        RAISE EXCEPTION 'published revision must be an approved revision of prompt %', NEW."id" USING ERRCODE = 'foreign_key_violation';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER "prompt_published_revision_valid" BEFORE INSERT OR UPDATE OF "published_revision_id" ON "prompt"
    FOR EACH ROW EXECUTE FUNCTION "prompy_published_revision_valid"();

-- Rows that name both a prompt and a revision must name a revision of that prompt.
CREATE FUNCTION "prompy_revision_matches_prompt"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW."revision_id" IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM "prompt_revision" r WHERE r."id" = NEW."revision_id" AND r."prompt_id" = NEW."prompt_id"
    ) THEN
        RAISE EXCEPTION 'revision % does not belong to prompt %', NEW."revision_id", NEW."prompt_id" USING ERRCODE = 'foreign_key_violation';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER "purchase_order_revision_matches" BEFORE INSERT OR UPDATE OF "prompt_id", "revision_id" ON "purchase_order"
    FOR EACH ROW EXECUTE FUNCTION "prompy_revision_matches_prompt"();
CREATE TRIGGER "report_revision_matches" BEFORE INSERT OR UPDATE OF "prompt_id", "revision_id" ON "report"
    FOR EACH ROW EXECUTE FUNCTION "prompy_revision_matches_prompt"();
CREATE TRIGGER "search_document_revision_matches" BEFORE INSERT OR UPDATE OF "prompt_id", "revision_id" ON "search_document"
    FOR EACH ROW EXECUTE FUNCTION "prompy_revision_matches_prompt"();

-- An entitlement can only come from a paid order for the same buyer, prompt and revision.
CREATE FUNCTION "prompy_entitlement_from_paid_order"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM "purchase_order" o
        WHERE o."id" = NEW."order_id" AND o."status" = 'paid'
          AND o."buyer_id" = NEW."buyer_id" AND o."prompt_id" = NEW."prompt_id" AND o."revision_id" = NEW."revision_id"
    ) THEN
        RAISE EXCEPTION 'entitlement needs a paid order for the same buyer, prompt and revision' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER "entitlement_from_paid_order" BEFORE INSERT OR UPDATE OF "buyer_id", "prompt_id", "revision_id", "order_id" ON "entitlement"
    FOR EACH ROW EXECUTE FUNCTION "prompy_entitlement_from_paid_order"();

-- Audit log and review decisions are append-only. The only update allowed is
-- clearing the actor when that user's account is deleted (ON DELETE SET NULL).
CREATE FUNCTION "prompy_append_only"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE col text := TG_ARGV[0];
BEGIN
    IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION '% is append-only', TG_TABLE_NAME USING ERRCODE = 'check_violation';
    END IF;
    IF (to_jsonb(NEW) - col) IS DISTINCT FROM (to_jsonb(OLD) - col) OR (to_jsonb(NEW) -> col) <> 'null'::jsonb THEN
        RAISE EXCEPTION '% is append-only', TG_TABLE_NAME USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER "audit_log_append_only" BEFORE UPDATE OR DELETE ON "audit_log"
    FOR EACH ROW EXECUTE FUNCTION "prompy_append_only"('actor_id');
CREATE TRIGGER "review_decision_append_only" BEFORE UPDATE ON "review_decision"
    FOR EACH ROW EXECUTE FUNCTION "prompy_append_only"('reviewer_id');
