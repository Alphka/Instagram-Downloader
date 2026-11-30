package config

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"maps"
	"os"
	"path/filepath"
	"strings"
	"sync"

	"github.com/Alphka/Instagram-Downloader/log"
	"github.com/zalando/go-keyring"
	_ "modernc.org/sqlite"
)

const keyringService = "instadl"

type Store struct {
	database  *sql.DB
	token     string
	userID    string
	sessionID string
}

type Cookies map[string]string

type Config struct {
	AppID   string
	FbDtsg  string
	Cookies Cookies
}

func DefaultDirectory() (string, error) {
	configDir, err := os.UserConfigDir()
	if err != nil {
		return "", fmt.Errorf("getting user config directory: %w", err)
	}

	appDir := filepath.Join(configDir, "instadl")
	if err := os.MkdirAll(appDir, 0o755); err != nil {
		return "", fmt.Errorf("creating application directory: %w", err)
	}

	return appDir, nil
}

// DefaultOutputDirectory returns the directory used for the downloads when --output is not set.
// Unlike DefaultDirectory, it does not create anything.
func DefaultOutputDirectory() (string, error) {
	configDir, err := os.UserConfigDir()
	if err != nil {
		return "", fmt.Errorf("getting user config directory: %w", err)
	}

	return filepath.Join(configDir, "instadl", "output"), nil
}

func OpenStore(directory string) (*Store, error) {
	path := filepath.Join(directory, "instadl.db")

	database, err := sql.Open("sqlite", path+"?_pragma=journal_mode(WAL)&_pragma=synchronous(NORMAL)")
	if err != nil {
		return nil, fmt.Errorf("opening database at %s: %w", path, err)
	}

	store := &Store{database: database}

	if err := store.migrate(); err != nil {
		database.Close()
		return nil, fmt.Errorf("running migrations: %w", err)
	}

	return store, nil
}

func (store *Store) migrate() error {
	_, err := store.database.Exec(`
		CREATE TABLE IF NOT EXISTS config (
			key   TEXT PRIMARY KEY,
			value TEXT NOT NULL
		) STRICT;
	`)
	return err
}

func (store *Store) Close() error {
	return store.database.Close()
}

func (store *Store) get(key string) (string, error) {
	var value string
	err := store.database.QueryRow(`SELECT value FROM config WHERE key = ?`, key).Scan(&value)

	if errors.Is(err, sql.ErrNoRows) {
		return "", nil
	}

	if err != nil {
		return "", fmt.Errorf("reading key %q: %w", key, err)
	}

	return value, nil
}

func (store *Store) set(key, value string) error {
	_, err := store.database.Exec(`
		INSERT INTO config (key, value) VALUES (?, ?)
		ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
		key, value,
	)

	if err != nil {
		return fmt.Errorf("writing key %q: %w", key, err)
	}

	return nil
}

func (store *Store) GetCookies() (Cookies, error) {
	raw, err := store.get("cookies")
	if err != nil {
		return nil, err
	}

	cookies := make(Cookies)

	if raw == "" {
		return cookies, nil
	}

	if err := json.Unmarshal([]byte(raw), &cookies); err != nil {
		return nil, fmt.Errorf("parsing stored cookies: %w", err)
	}

	return cookies, nil
}

func (store *Store) SetCookies(cookies Cookies) error {
	encoded, err := json.Marshal(cookies)
	if err != nil {
		return fmt.Errorf("encoding cookies: %w", err)
	}

	return store.set("cookies", string(encoded))
}

func (store *Store) MergeCookies(incoming map[string]string) error {
	if len(incoming) == 0 {
		return nil
	}

	cookies, err := store.GetCookies()
	if err != nil {
		return err
	}

	maps.Copy(cookies, incoming)

	return store.SetCookies(cookies)
}

func (store *Store) GetAppID() (string, error) {
	return store.get("app_id")
}

func (store *Store) SetAppID(appID string) error {
	return store.set("app_id", appID)
}

func (store *Store) GetFbDtsg() (string, error) {
	return store.get("fb_dtsg")
}

func (store *Store) SetFbDtsg(fbDtsg string) error {
	return store.set("fb_dtsg", fbDtsg)
}

func BuildCookieHeader(cookies Cookies) string {
	parts := make([]string, 0, len(cookies))

	for key, value := range cookies {
		parts = append(parts, key+"="+value)
	}

	return strings.Join(parts, "; ")
}

var warnKeyringOnce sync.Once

// readCredential returns the credential from the environment variable when it is set, and from the system keyring otherwise.
func readCredential(name, environmentVariable string) string {
	if value := os.Getenv(environmentVariable); value != "" {
		return value
	}

	value, _ := keyring.Get(keyringService, name)

	return value
}

// saveCredential stores the credential in the system keyring and warns once when there is no keyring available.
func saveCredential(name, value string) {
	if err := keyring.Set(keyringService, name, value); err != nil {
		warnKeyringOnce.Do(func() {
			log.Errorf("could not save the credentials in the system keyring (%v); set INSTADL_TOKEN, INSTADL_USERID and INSTADL_SESSIONID instead", err)
		})
	}
}

func (store *Store) InitializeCredentials(flagToken, flagSessionID, flagUserID string) error {
	existingToken := readCredential("csrftoken", "INSTADL_TOKEN")
	existingUserID := readCredential("userid", "INSTADL_USERID")
	existingSessionID := readCredential("sessionid", "INSTADL_SESSIONID")

	finalToken := existingToken
	if flagToken != "" {
		finalToken = flagToken
	}

	finalUserID := existingUserID
	if flagUserID != "" {
		finalUserID = flagUserID
	}

	finalSessionID := existingSessionID
	if flagSessionID != "" {
		finalSessionID = flagSessionID
	}

	if finalUserID != "" && finalUserID != existingUserID && existingUserID != "" {
		store.SetCookies(make(Cookies))
		store.SetFbDtsg("")
	}

	if finalToken == "" || finalSessionID == "" || finalUserID == "" {
		return errors.New("authentication required: token, sessionid, and userid must be set")
	}

	if flagToken != "" && flagToken != existingToken {
		saveCredential("csrftoken", finalToken)
	}

	if flagUserID != "" && flagUserID != existingUserID {
		saveCredential("userid", finalUserID)
	}

	if flagSessionID != "" && flagSessionID != existingSessionID {
		saveCredential("sessionid", finalSessionID)
	}

	store.token = finalToken
	store.userID = finalUserID
	store.sessionID = finalSessionID

	return nil
}

func (store *Store) GetToken() string {
	return store.token
}

func (store *Store) GetUserID() string {
	return store.userID
}

func (store *Store) GetSessionID() string {
	return store.sessionID
}

func (store *Store) UpdateToken(token string) {
	if token != "" && token != store.token {
		store.token = token
		saveCredential("csrftoken", token)
	}
}

func (store *Store) UpdateUserID(userID string) {
	if userID != "" && userID != store.userID {
		store.userID = userID
		saveCredential("userid", userID)
	}
}

func (store *Store) UpdateSessionID(sessionID string) {
	if sessionID == "" || sessionID == store.sessionID {
		return
	}

	store.sessionID = sessionID
	saveCredential("sessionid", sessionID)
}
