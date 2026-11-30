package main

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestOutputUsageShowsTheDefaultDirectory(t *testing.T) {
	configDirectory, err := os.UserConfigDir()
	if err != nil {
		t.Skipf("no user config directory: %v", err)
	}

	usage := outputUsage()
	expected := filepath.Join(configDirectory, "instadl", "output")

	if !strings.Contains(usage, expected) {
		t.Fatalf("expected %q to contain %q", usage, expected)
	}
}

func TestResolveOutputDirectoryDefault(t *testing.T) {
	configDirectory := t.TempDir()

	directory, err := resolveOutputDirectory("", configDirectory, false)
	if err != nil {
		t.Fatalf("resolveOutputDirectory: %v", err)
	}

	if directory != filepath.Join(configDirectory, "output") {
		t.Fatalf("unexpected directory: %s", directory)
	}

	if info, err := os.Stat(directory); err != nil || !info.IsDir() {
		t.Fatalf("expected the default directory to be created: %v", err)
	}
}

func TestResolveOutputDirectoryRequiresForce(t *testing.T) {
	missing := filepath.Join(t.TempDir(), "missing")

	if _, err := resolveOutputDirectory(missing, t.TempDir(), false); err == nil {
		t.Fatal("expected an error without --force")
	}

	if _, err := resolveOutputDirectory(missing, t.TempDir(), true); err != nil {
		t.Fatalf("expected --force to create the directory: %v", err)
	}
}
