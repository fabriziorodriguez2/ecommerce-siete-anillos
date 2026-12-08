ALTER TABLE "admin_users"
ADD COLUMN "last_login_at" TIMESTAMPTZ(6);

CREATE TABLE "admin_audit_events" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "actor_user_id" UUID NOT NULL,
  "target_user_id" UUID,
  "action" VARCHAR(80) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "admin_audit_events_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "admin_audit_events_actor_user_id_fkey"
    FOREIGN KEY ("actor_user_id") REFERENCES "admin_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "admin_audit_events_target_user_id_fkey"
    FOREIGN KEY ("target_user_id") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "admin_audit_events_target_user_id_created_at_idx"
ON "admin_audit_events"("target_user_id", "created_at" DESC);

CREATE INDEX "admin_audit_events_actor_user_id_created_at_idx"
ON "admin_audit_events"("actor_user_id", "created_at" DESC);
