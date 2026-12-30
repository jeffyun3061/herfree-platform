-- No backfill: existing posts remain private to guest previews.
ALTER TABLE posts
    ADD COLUMN guest_preview_version VARCHAR(32) NULL,
    ADD COLUMN guest_preview_consented_at DATETIME(6) NULL;
