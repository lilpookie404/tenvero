CREATE TYPE "audit_actor_type" AS ENUM ('SYSTEM', 'USER', 'ADMIN', 'JOB');
CREATE TYPE "audit_audience" AS ENUM ('INTERNAL', 'RESOURCE_PARTICIPANTS', 'ACTOR_ONLY');

CREATE TABLE "audit_events" (
    "id" UUID NOT NULL,
    "event_type" VARCHAR(120) NOT NULL,
    "actor_type" "audit_actor_type" NOT NULL,
    "actor_id" UUID,
    "resource_type" VARCHAR(120) NOT NULL,
    "resource_id" VARCHAR(255) NOT NULL,
    "audience" "audit_audience" NOT NULL,
    "request_id" UUID NOT NULL,
    "tenancy_id" UUID,
    "property_id" UUID,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "occurred_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deduplication_key" VARCHAR(255),

    CONSTRAINT "audit_events_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "audit_events_deduplication_key_key" ON "audit_events"("deduplication_key");
CREATE INDEX "audit_events_event_type_occurred_at_idx" ON "audit_events"("event_type", "occurred_at" DESC);
CREATE INDEX "audit_events_resource_occurred_at_idx" ON "audit_events"("resource_type", "resource_id", "occurred_at" DESC);
CREATE INDEX "audit_events_tenancy_occurred_at_idx" ON "audit_events"("tenancy_id", "occurred_at" DESC);
CREATE INDEX "audit_events_property_occurred_at_idx" ON "audit_events"("property_id", "occurred_at" DESC);

CREATE FUNCTION reject_audit_event_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'audit_events is append-only';
END;
$$;

CREATE TRIGGER audit_events_reject_update
BEFORE UPDATE ON "audit_events"
FOR EACH ROW EXECUTE FUNCTION reject_audit_event_mutation();

CREATE TRIGGER audit_events_reject_delete
BEFORE DELETE ON "audit_events"
FOR EACH ROW EXECUTE FUNCTION reject_audit_event_mutation();
