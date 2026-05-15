-- +goose Up
-- +goose StatementBegin
CREATE TABLE IF NOT EXISTS inbound_message (
    id INTEGER PRIMARY KEY,
    message TEXT,
    created_at DATETIME NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS inbound_message_created_at_idx ON inbound_message (created_at);

ALTER TABLE weather_log ADD COLUMN inbound_message_id INTEGER REFERENCES inbound_message(id) ON DELETE SET NULL;
-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin
ALTER TABLE weather_log DROP COLUMN inbound_message_id;
DROP INDEX IF EXISTS inbound_message_created_at_idx;
DROP TABLE IF EXISTS inbound_message;
-- +goose StatementEnd
