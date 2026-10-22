CREATE TABLE "rate_limit_buckets" (
  "scope_hash" VARCHAR(64) NOT NULL,
  "hour_start" TIMESTAMPTZ(6) NOT NULL,
  "count" INTEGER NOT NULL DEFAULT 1,
  CONSTRAINT "rate_limit_buckets_pkey" PRIMARY KEY ("scope_hash", "hour_start")
);
