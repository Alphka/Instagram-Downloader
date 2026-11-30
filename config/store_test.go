package config

import (
	"testing"

	"github.com/zalando/go-keyring"
)

func openTestStore(t *testing.T) *Store {
	t.Helper()
	keyring.MockInit()

	store, err := OpenStore(t.TempDir())
	if err != nil {
		t.Fatalf("OpenStore: %v", err)
	}

	t.Cleanup(func() { store.Close() })

	return store
}

func TestInitializeCredentialsRequiresAllValues(t *testing.T) {
	t.Setenv("INSTADL_TOKEN", "")
	t.Setenv("INSTADL_USERID", "")
	t.Setenv("INSTADL_SESSIONID", "")

	store := openTestStore(t)

	if err := store.InitializeCredentials("token", "", "user"); err == nil {
		t.Fatal("expected an error when the session ID is missing")
	}
}

func TestInitializeCredentialsFromEnvironment(t *testing.T) {
	t.Setenv("INSTADL_TOKEN", "env-token")
	t.Setenv("INSTADL_USERID", "env-user")
	t.Setenv("INSTADL_SESSIONID", "env-session")

	store := openTestStore(t)

	if err := store.InitializeCredentials("", "", ""); err != nil {
		t.Fatalf("InitializeCredentials: %v", err)
	}

	if store.GetToken() != "env-token" || store.GetUserID() != "env-user" || store.GetSessionID() != "env-session" {
		t.Fatalf("unexpected credentials: %q %q %q", store.GetToken(), store.GetUserID(), store.GetSessionID())
	}
}

func TestInitializeCredentialsFlagsOverrideEnvironment(t *testing.T) {
	t.Setenv("INSTADL_TOKEN", "env-token")
	t.Setenv("INSTADL_USERID", "env-user")
	t.Setenv("INSTADL_SESSIONID", "env-session")

	store := openTestStore(t)

	if err := store.InitializeCredentials("flag-token", "", ""); err != nil {
		t.Fatalf("InitializeCredentials: %v", err)
	}

	if store.GetToken() != "flag-token" || store.GetUserID() != "env-user" {
		t.Fatalf("unexpected credentials: %q %q", store.GetToken(), store.GetUserID())
	}
}

func TestInitializeCredentialsFromKeyring(t *testing.T) {
	t.Setenv("INSTADL_TOKEN", "")
	t.Setenv("INSTADL_USERID", "")
	t.Setenv("INSTADL_SESSIONID", "")

	store := openTestStore(t)

	if err := store.InitializeCredentials("saved-token", "saved-session", "saved-user"); err != nil {
		t.Fatalf("saving credentials: %v", err)
	}

	next, err := OpenStore(t.TempDir())
	if err != nil {
		t.Fatalf("OpenStore: %v", err)
	}

	t.Cleanup(func() { next.Close() })

	if err := next.InitializeCredentials("", "", ""); err != nil {
		t.Fatalf("reading credentials from the keyring: %v", err)
	}

	if next.GetToken() != "saved-token" || next.GetUserID() != "saved-user" || next.GetSessionID() != "saved-session" {
		t.Fatalf("unexpected credentials: %q %q %q", next.GetToken(), next.GetUserID(), next.GetSessionID())
	}
}
