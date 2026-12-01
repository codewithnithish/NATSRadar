package conn

import (
	"testing"
)

func TestDetermineAuthType(t *testing.T) {
	tests := []struct {
		name     string
		profile  Profile
		expected string
	}{
		{
			name:     "anonymous",
			profile:  Profile{URL: "nats://127.0.0.1:4222"},
			expected: "none",
		},
		{
			name:     "user and password fields",
			profile:  Profile{URL: "nats://127.0.0.1:4222", User: "admin", Password: "secret"},
			expected: "user_password",
		},
		{
			name:     "token field",
			profile:  Profile{URL: "nats://127.0.0.1:4222", Token: "s3cr3t-t0k3n"},
			expected: "token",
		},
		{
			name:     "nkey seed",
			profile:  Profile{URL: "nats://127.0.0.1:4222", NKey: "SUA..."},
			expected: "nkey",
		},
		{
			name:     "credentials content",
			profile:  Profile{URL: "nats://127.0.0.1:4222", Credentials: "-----BEGIN NATS USER JWT-----"},
			expected: "credentials",
		},
		{
			name:     "mtls client certificates",
			profile:  Profile{URL: "tls://127.0.0.1:4443", ClientCert: "CERT", ClientKey: "KEY"},
			expected: "tls_cert",
		},
		{
			name:     "embedded user:pass in url",
			profile:  Profile{URL: "nats://myuser:mypass@127.0.0.1:4222"},
			expected: "user_password",
		},
		{
			name:     "embedded token in url",
			profile:  Profile{URL: "nats://token123@127.0.0.1:4222"},
			expected: "token",
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got := determineAuthType(tc.profile)
			if got != tc.expected {
				t.Errorf("determineAuthType() = %q, expected %q", got, tc.expected)
			}
		})
	}
}

func TestResolveClientName(t *testing.T) {
	tests := []struct {
		desc           string
		name           string
		nameTag        string
		mqttClient     string
		authorizedUser string
		lang           string
		cid            uint64
		wantName       string
		wantExplicit   bool
	}{
		{"explicit name", "orders-service", "tag1", "", "svc", "go", 1, "orders-service", true},
		{"name tag fallback", "", "edge-worker", "", "svc", "go", 2, "edge-worker", true},
		{"mqtt client fallback", "", "", "sensor-42", "", "mqtt", 3, "sensor-42", true},
		{"authorized user fallback", "", "", "", "billing-user", "python", 4, "billing-user", true},
		{"lang fallback instead of IP", "", "", "", "", "go", 5, "go-client", false},
		{"cid fallback when empty", "", "", "", "", "", 9, "client-9", false},
	}

	for _, tc := range tests {
		t.Run(tc.desc, func(t *testing.T) {
			gotName, gotExplicit := resolveClientName(tc.name, tc.nameTag, tc.mqttClient, tc.authorizedUser, tc.lang, tc.cid)
			if gotName != tc.wantName || gotExplicit != tc.wantExplicit {
				t.Fatalf("resolveClientName() = (%q, %v), want (%q, %v)", gotName, gotExplicit, tc.wantName, tc.wantExplicit)
			}
		})
	}
}
