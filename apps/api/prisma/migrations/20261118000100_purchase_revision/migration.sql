-- CreateEnum
CREATE TYPE "PurchaseKind" AS ENUM ('rab', 'non_rab');

-- CreateEnum
CREATE TYPE "ReplacementCaseStatus" AS ENUM ('awaiting_link', 'awaiting_review', 'resolved', 'cancelled');

-- CreateEnum
CREATE TYPE "NotificationKind" AS ENUM ('request', 'replacement');

-- AlterTable
ALTER TABLE "purchase_requests" ADD COLUMN     "purchase_kind" "PurchaseKind",
ADD COLUMN     "rab_source_item_id" TEXT;

-- AlterTable
ALTER TABLE "request_replacement_proposals" ADD COLUMN     "case_id" TEXT,
ADD COLUMN     "proposed_by_role" "user_role" NOT NULL DEFAULT 'pengaju';

-- AlterTable
ALTER TABLE "user_notifications" ADD COLUMN     "kind" "NotificationKind" NOT NULL DEFAULT 'request',
ADD COLUMN     "proposal_id" TEXT,
ADD COLUMN     "replacement_case_id" TEXT;

-- CreateTable
CREATE TABLE "request_replacement_cases" (
    "id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "origin_status" "replacement_origin_status" NOT NULL,
    "reason" TEXT NOT NULL,
    "requested_by_id" TEXT NOT NULL,
    "requested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "ReplacementCaseStatus" NOT NULL DEFAULT 'awaiting_link',
    "closed_at" TIMESTAMP(3),

    CONSTRAINT "request_replacement_cases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rab_documents" (
    "id" TEXT NOT NULL,
    "research_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "legacy_document_id" TEXT,
    "legacy_version" INTEGER,

    CONSTRAINT "rab_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rab_items" (
    "id" TEXT NOT NULL,
    "document_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unit" TEXT NOT NULL,
    "unit_price" DECIMAL(18,2) NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "legacy_item_id" TEXT,

    CONSTRAINT "rab_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rab_source_files" (
    "id" TEXT NOT NULL,
    "document_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "content" BYTEA NOT NULL,
    "uploaded_by_id" TEXT NOT NULL,
    "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rab_source_files_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "request_replacement_cases_request_id_requested_at_idx" ON "request_replacement_cases"("request_id", "requested_at");

-- CreateIndex
CREATE UNIQUE INDEX "rab_documents_research_id_version_key" ON "rab_documents"("research_id", "version");

-- CreateIndex
CREATE UNIQUE INDEX "rab_documents_research_id_legacy_document_id_key" ON "rab_documents"("research_id", "legacy_document_id");

-- CreateIndex
CREATE INDEX "rab_items_document_id_idx" ON "rab_items"("document_id");

-- CreateIndex
CREATE UNIQUE INDEX "rab_items_document_id_legacy_item_id_key" ON "rab_items"("document_id", "legacy_item_id");

-- CreateIndex
CREATE UNIQUE INDEX "rab_source_files_document_id_key" ON "rab_source_files"("document_id");

-- AddForeignKey
ALTER TABLE "purchase_requests" ADD CONSTRAINT "purchase_requests_rab_source_item_id_fkey" FOREIGN KEY ("rab_source_item_id") REFERENCES "rab_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "request_replacement_proposals" ADD CONSTRAINT "request_replacement_proposals_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "request_replacement_cases"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "request_replacement_cases" ADD CONSTRAINT "request_replacement_cases_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "purchase_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rab_documents" ADD CONSTRAINT "rab_documents_research_id_fkey" FOREIGN KEY ("research_id") REFERENCES "research_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rab_items" ADD CONSTRAINT "rab_items_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "rab_documents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rab_source_files" ADD CONSTRAINT "rab_source_files_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "rab_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Preserve provenance and review ownership of all proposals created before this release.
UPDATE request_replacement_proposals SET proposed_by_role = 'admin';
UPDATE purchase_requests SET purchase_kind = 'rab'
 WHERE rab_document_id IS NOT NULL AND rab_item_id IS NOT NULL;
INSERT INTO request_replacement_cases (id, request_id, origin_status, reason, requested_by_id, requested_at, status)
SELECT 'legacy-case-' || p.id, p.request_id, p.origin_status, p.reason, p.created_by_id, p.created_at,
 CASE WHEN p.status = 'pending' THEN 'awaiting_review'::"ReplacementCaseStatus" ELSE 'awaiting_link'::"ReplacementCaseStatus" END
FROM request_replacement_proposals p JOIN purchase_requests r ON r.id = p.request_id
WHERE NOT r.deleted AND r.status IN ('approved', 'ordered') AND r.owner_id IS NOT NULL
 AND p.status IN ('pending','rejected')
 AND p.id = (SELECT p2.id FROM request_replacement_proposals p2 WHERE p2.request_id=p.request_id ORDER BY p2.created_at DESC, p2.id DESC LIMIT 1);
UPDATE request_replacement_proposals p SET case_id=c.id FROM request_replacement_cases c WHERE c.id='legacy-case-'||p.id;
CREATE UNIQUE INDEX one_open_replacement_case ON request_replacement_cases(request_id) WHERE status IN ('awaiting_link','awaiting_review');
CREATE UNIQUE INDEX one_active_rab_per_research ON rab_documents(research_id) WHERE active;
ALTER TABLE rab_items ADD CONSTRAINT rab_positive_quantity CHECK (quantity > 0), ADD CONSTRAINT rab_positive_price CHECK (unit_price > 0);
