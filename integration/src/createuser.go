package main

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"io"
	"strings"

	"golang.org/x/crypto/bcrypt"
)

// passwordCost is the bcrypt cost of stored password hashes. The backend's login check
// compares with bcrypt.CompareHashAndPassword, which reads the cost from the hash, so the
// library default is what it expects.
const passwordCost = bcrypt.DefaultCost

// newUser is one `create-user` request: who, with which password, and whether an existing
// user's password may be replaced.
type newUser struct {
	username string
	password string
	reset    bool
}

var (
	errUserExists    = errors.New("user already exists; pass --reset to replace their password")
	errUserNotFound  = errors.New("user does not exist; run create-user without --reset to create it")
	errEmptyPassword = errors.New("password is empty; pipe the password on stdin, e.g. printf '%s' \"$PASSWORD\" | integration create-user <username>")
	errEmptyUsername = errors.New("username is empty; usage: integration create-user [--reset] <username>")
)

// readPassword reads the password piped on stdin, dropping one trailing line break.
func readPassword(r io.Reader) (string, error) {
	raw, err := io.ReadAll(r)
	if err != nil {
		return "", fmt.Errorf("reading the password from stdin: %w", err)
	}
	pw := strings.TrimSuffix(string(raw), "\n")
	return strings.TrimSuffix(pw, "\r"), nil
}

// createUser stores u with a bcrypt hash of its password, or with reset replaces the
// password of the existing user of that name.
func createUser(ctx context.Context, db *sql.DB, u newUser) error {
	if u.username == "" {
		return errEmptyUsername
	}
	if u.password == "" {
		return errEmptyPassword
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(u.password), passwordCost)
	if err != nil {
		return fmt.Errorf("hashing the password: %w; choose a password of at most 72 bytes", err)
	}

	exists, err := userExists(ctx, db, u.username)
	if err != nil {
		return err
	}
	switch {
	case exists && !u.reset:
		return fmt.Errorf("%q: %w", u.username, errUserExists)
	case !exists && u.reset:
		return fmt.Errorf("%q: %w", u.username, errUserNotFound)
	case exists:
		_, err = db.ExecContext(ctx, `UPDATE users SET password_hash = ? WHERE username = ?`, string(hash), u.username)
	default:
		_, err = db.ExecContext(ctx, `INSERT INTO users (username, password_hash) VALUES (?, ?)`, u.username, string(hash))
	}
	if err != nil {
		return fmt.Errorf("saving user %q: %w", u.username, err)
	}
	return nil
}

func userExists(ctx context.Context, db *sql.DB, username string) (bool, error) {
	var n int
	err := db.QueryRowContext(ctx, `SELECT COUNT(*) FROM users WHERE username = ?`, username).Scan(&n)
	if err != nil {
		return false, fmt.Errorf("looking up user %q: %w", username, err)
	}
	return n > 0, nil
}
