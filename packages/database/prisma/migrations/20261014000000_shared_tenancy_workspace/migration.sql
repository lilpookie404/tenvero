CREATE TYPE "tenancy_status" AS ENUM ('ACTIVE');

CREATE TABLE "accounts" (
  "id" UUID NOT NULL,
  "email" VARCHAR(320) NOT NULL,
  "display_name" VARCHAR(80),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "accounts_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "accounts_email_normalized" CHECK ("email" = lower("email"))
);
CREATE UNIQUE INDEX "accounts_email_key" ON "accounts"("email");

CREATE TABLE "sessions" (
  "id" UUID NOT NULL,
  "account_id" UUID NOT NULL,
  "token_hash" VARCHAR(64) NOT NULL,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "used_at" TIMESTAMPTZ(6),
  "revoked_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");
CREATE INDEX "sessions_account_id_expires_at_idx" ON "sessions"("account_id", "expires_at");

CREATE TABLE "magic_links" (
  "id" UUID NOT NULL,
  "email" VARCHAR(320) NOT NULL,
  "token_hash" VARCHAR(64) NOT NULL,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "used_at" TIMESTAMPTZ(6),
  "revoked_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "magic_links_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "magic_links_email_normalized" CHECK ("email" = lower("email"))
);
CREATE UNIQUE INDEX "magic_links_token_hash_key" ON "magic_links"("token_hash");
CREATE INDEX "magic_links_email_expires_at_idx" ON "magic_links"("email", "expires_at");

CREATE TABLE "properties" (
  "id" UUID NOT NULL,
  "owner_id" UUID NOT NULL,
  "address" VARCHAR(500) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "properties_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "properties_owner_id_idx" ON "properties"("owner_id");

CREATE TABLE "tenancies" (
  "id" UUID NOT NULL,
  "property_id" UUID NOT NULL,
  "status" "tenancy_status" NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "tenancies_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "tenancies_property_id_idx" ON "tenancies"("property_id");
CREATE UNIQUE INDEX "tenancies_one_active_per_property" ON "tenancies"("property_id") WHERE "status" = 'ACTIVE';

CREATE TABLE "tenancy_members" (
  "id" UUID NOT NULL,
  "tenancy_id" UUID NOT NULL,
  "account_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "tenancy_members_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "tenancy_members_tenancy_id_account_id_key" ON "tenancy_members"("tenancy_id", "account_id");

CREATE TABLE "tenancy_invitations" (
  "id" UUID NOT NULL,
  "tenancy_id" UUID NOT NULL,
  "recipient_email" VARCHAR(320) NOT NULL,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "accepted_at" TIMESTAMPTZ(6),
  "revoked_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "tenancy_invitations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "tenancy_invitations_recipient_email_normalized" CHECK ("recipient_email" = lower("recipient_email"))
);
CREATE INDEX "tenancy_invitations_tenancy_id_recipient_email_idx" ON "tenancy_invitations"("tenancy_id", "recipient_email");
CREATE UNIQUE INDEX "tenancy_invitations_one_active_per_recipient" ON "tenancy_invitations"("tenancy_id", "recipient_email") WHERE "accepted_at" IS NULL AND "revoked_at" IS NULL;

ALTER TABLE "sessions" ADD CONSTRAINT "sessions_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE;
ALTER TABLE "properties" ADD CONSTRAINT "properties_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "accounts"("id") ON DELETE RESTRICT;
ALTER TABLE "tenancies" ADD CONSTRAINT "tenancies_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE RESTRICT;
ALTER TABLE "tenancy_members" ADD CONSTRAINT "tenancy_members_tenancy_id_fkey" FOREIGN KEY ("tenancy_id") REFERENCES "tenancies"("id") ON DELETE CASCADE;
ALTER TABLE "tenancy_members" ADD CONSTRAINT "tenancy_members_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE;
ALTER TABLE "tenancy_invitations" ADD CONSTRAINT "tenancy_invitations_tenancy_id_fkey" FOREIGN KEY ("tenancy_id") REFERENCES "tenancies"("id") ON DELETE CASCADE;
