package main

import (
	"context"
	"testing"
	"time"

	"github.com/nats-io/nats.go"
	"github.com/nats-io/nats.go/jetstream"

	"github.com/codewithnithish/natsradar/internal/testutil"
)

func TestSeedAndTestStreams(t *testing.T) {
	url := testutil.RunNATS(t)

	if err := run(url); err != nil {
		t.Fatalf("run default seed: %v", err)
	}
	if err := runTestStreams(url, 100); err != nil {
		t.Fatalf("runTestStreams: %v", err)
	}
	if err := runCustomStream(url, "CUSTOM_TEST", []string{"custom.a", "custom.b"}, 50); err != nil {
		t.Fatalf("runCustomStream: %v", err)
	}

	nc, err := nats.Connect(url)
	if err != nil {
		t.Fatalf("connect: %v", err)
	}
	defer nc.Close()

	js, err := jetstream.New(nc)
	if err != nil {
		t.Fatalf("jetstream: %v", err)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	st, err := js.Stream(ctx, "TEST_MULTI_SUBJECTS")
	if err != nil {
		t.Fatalf("get TEST_MULTI_SUBJECTS: %v", err)
	}
	info, err := st.Info(ctx)
	if err != nil {
		t.Fatalf("stream info: %v", err)
	}
	if len(info.Config.Subjects) != 6 {
		t.Fatalf("expected 6 subjects, got %d", len(info.Config.Subjects))
	}
	if info.State.Msgs != 6 {
		t.Fatalf("expected 6 sample messages, got %d", info.State.Msgs)
	}
}
