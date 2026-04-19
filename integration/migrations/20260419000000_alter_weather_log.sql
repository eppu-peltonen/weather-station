-- +goose Up
-- +goose StatementBegin
ALTER TABLE weather_log ALTER COLUMN log_message TYPE TEXT;
ALTER TABLE weather_log ADD COLUMN level VARCHAR(10) NOT NULL DEFAULT 'error';
-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin
ALTER TABLE weather_log DROP COLUMN level;
ALTER TABLE weather_log ALTER COLUMN log_message TYPE VARCHAR(255);
-- +goose StatementEnd
