package main

import (
	"context"
	"crypto/rand"
	"database/sql"
	"errors"
	"strings"
	"testing"

	"golang.org/x/crypto/bcrypt"
)

const testUser = "alice"

func storedHash(t *testing.T, db *sql.DB, username string) string {
	t.Helper()
	var hash string
	if err := db.QueryRow(`SELECT password_hash FROM users WHERE username = ?`, username).Scan(&hash); err != nil {
		t.Fatal(err)
	}
	return hash
}

// loginAccepts runs the backend /login handler's password check against the stored hash.
func loginAccepts(t *testing.T, db *sql.DB, username, password string) bool {
	t.Helper()
	return bcrypt.CompareHashAndPassword([]byte(storedHash(t, db, username)), []byte(password)) == nil
}

func TestCreateUserStoresHashTheLoginAccepts(t *testing.T) {
	db := testDB(t)
	pw := rand.Text()
	if err := createUser(context.Background(), db, newUser{username: testUser, password: pw}); err != nil {
		t.Fatal(err)
	}
	if storedHash(t, db, testUser) == pw {
		t.Fatal("password stored in plain text")
	}
	if !loginAccepts(t, db, testUser, pw) {
		t.Fatal("login rejects the password the user was created with")
	}
	if loginAccepts(t, db, testUser, rand.Text()) {
		t.Fatal("login accepts a wrong password")
	}
}

func TestCreateUserRefusesExistingName(t *testing.T) {
	db := testDB(t)
	ctx := context.Background()
	first, second := rand.Text(), rand.Text()
	if err := createUser(ctx, db, newUser{username: testUser, password: first}); err != nil {
		t.Fatal(err)
	}
	err := createUser(ctx, db, newUser{username: testUser, password: second})
	if !errors.Is(err, errUserExists) {
		t.Fatalf("got %v, want errUserExists", err)
	}
	if !loginAccepts(t, db, testUser, first) {
		t.Fatal("refused create changed the password")
	}
}

func TestCreateUserResetReplacesPassword(t *testing.T) {
	db := testDB(t)
	ctx := context.Background()
	first, second := rand.Text(), rand.Text()
	if err := createUser(ctx, db, newUser{username: testUser, password: first}); err != nil {
		t.Fatal(err)
	}
	if err := createUser(ctx, db, newUser{username: testUser, password: second, reset: true}); err != nil {
		t.Fatal(err)
	}
	if loginAccepts(t, db, testUser, first) || !loginAccepts(t, db, testUser, second) {
		t.Fatal("reset did not replace the password")
	}
}

func TestCreateUserResetNeedsExistingUser(t *testing.T) {
	db := testDB(t)
	err := createUser(context.Background(), db, newUser{username: testUser, password: rand.Text(), reset: true})
	if !errors.Is(err, errUserNotFound) {
		t.Fatalf("got %v, want errUserNotFound", err)
	}
}

func TestCreateUserRefusesEmptyPassword(t *testing.T) {
	db := testDB(t)
	err := createUser(context.Background(), db, newUser{username: testUser})
	if !errors.Is(err, errEmptyPassword) {
		t.Fatalf("got %v, want errEmptyPassword", err)
	}
	var n int
	if err := db.QueryRow(`SELECT COUNT(*) FROM users`).Scan(&n); err != nil || n != 0 {
		t.Fatalf("users = %d (%v), want none", n, err)
	}
}

func TestReadPasswordDropsOneTrailingLineBreak(t *testing.T) {
	pw := rand.Text()
	for in, want := range map[string]string{pw + "\n": pw, pw + "\r\n": pw, pw: pw, " " + pw + " \n": " " + pw + " ", "\n": ""} {
		got, err := readPassword(strings.NewReader(in))
		if err != nil || got != want {
			t.Errorf("readPassword(%q) = %q, %v; want %q", in, got, err, want)
		}
	}
}
