-- +goose Up
-- +goose StatementBegin
CREATE TABLE IF NOT EXISTS inbound_message (
    id SERIAL PRIMARY KEY,
    message TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX inbound_message_created_at_idx ON inbound_message (created_at);

ALTER TABLE weather_log ADD COLUMN inbound_message_id INTEGER REFERENCES inbound_message(id) ON DELETE SET NULL;
-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin
ALTER TABLE weather_log DROP COLUMN IF EXISTS inbound_message_id;
DROP TABLE IF EXISTS inbound_message;
-- +goose StatementEnd
