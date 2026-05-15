-- +goose Up
-- +goose StatementBegin
ALTER TABLE weather_log ADD COLUMN level TEXT NOT NULL DEFAULT 'error';
-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin
ALTER TABLE weather_log DROP COLUMN level;
-- +goose StatementEnd
