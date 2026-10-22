CREATE TABLE "rate_limit_attempts" (
  "id" UUID NOT NULL,
  "scope_hash" VARCHAR(64) NOT NULL,
  "occurred_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "rate_limit_attempts_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "rate_limit_attempts_scope_hash_occurred_at_idx"
  ON "rate_limit_attempts"("scope_hash", "occurred_at");
