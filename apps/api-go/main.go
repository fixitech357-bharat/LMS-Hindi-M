package main

import (
	"context"
	"log"
	"net/http"
	"time"

	"github.com/quickhindi/api-go/internal/api"
	"github.com/quickhindi/api-go/internal/config"
	"github.com/quickhindi/api-go/internal/db"
)

func main() {
	cfg := config.Load()
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()

	pool, err := db.Open(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("database error: %v", err)
	}
	defer pool.Close()

	if err := db.Migrate(ctx, pool); err != nil {
		log.Fatalf("migration error: %v", err)
	}

	srv := api.NewServer(pool, cfg)
	addr := ":" + cfg.Port
	log.Printf("Quick Hindi Go API listening on %s", addr)
	log.Printf("Cloudinary uploads: %v | Razorpay live mode: %v", cfg.CloudinaryEnabled(), cfg.RazorpayEnabled())
	if err := http.ListenAndServe(addr, srv.Handler()); err != nil {
		log.Fatalf("server error: %v", err)
	}
}
