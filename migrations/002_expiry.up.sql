ALTER TABLE links ADD COLUMN expires_at TEXT;

CREATE TABLE flags (
  name TEXT PRIMARY KEY NOT NULL,
  enabled INTEGER NOT NULL CHECK (enabled IN (0, 1))
);
INSERT INTO flags (name, enabled) VALUES ('expiry', 0);
