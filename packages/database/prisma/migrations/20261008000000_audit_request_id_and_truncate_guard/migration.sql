ALTER TABLE "audit_events"
  ALTER COLUMN "request_id" TYPE VARCHAR(128)
  USING "request_id"::text;

ALTER TABLE "audit_events"
  ADD CONSTRAINT "audit_events_request_id_length_check"
  CHECK (char_length("request_id") BETWEEN 1 AND 128);

CREATE TRIGGER audit_events_reject_truncate
BEFORE TRUNCATE ON "audit_events"
FOR EACH STATEMENT EXECUTE FUNCTION reject_audit_event_mutation();
