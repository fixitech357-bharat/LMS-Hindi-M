package config

import (
	"bufio"
	"os"
	"strings"
)

type Config struct {
	Port                   string
	DatabaseURL            string
	JWTSecret              string
	AppPrefix              string
	PublicBaseURL          string
	UploadDir              string
	CloudinaryCloud        string
	CloudinaryKey          string
	CloudinarySecret       string
	RazorpayKeyID          string
	RazorpayKeySecret      string
	RazorpayWebhookSecret  string
	GoogleClientID         string
	GeminiAPIKey           string
	GeminiModel            string
	SMTPHost               string
	SMTPPort               string
	SMTPUser               string
	SMTPPass               string
	SMTPFrom               string
}

// Load reads optional .env files and then environment variables.
func Load() Config {
	loadDotEnv(".env")
	loadDotEnv("../../.env")
	return Config{
		Port:                  env("PORT", "4000"),
		DatabaseURL:           env("DATABASE_URL", "postgres://postgres@127.0.0.1:5433/quick_hindi_lms?sslmode=disable"),
		JWTSecret:             env("JWT_SECRET", "super_secret_jwt_key_for_local_dev"),
		AppPrefix:             env("APP_PREFIX", "QHL"),
		PublicBaseURL:         env("PUBLIC_BASE_URL", ""),
		UploadDir:             env("UPLOAD_DIR", "./uploads"),
		CloudinaryCloud:       env("CLOUDINARY_CLOUD_NAME", ""),
		CloudinaryKey:         env("CLOUDINARY_API_KEY", ""),
		CloudinarySecret:      env("CLOUDINARY_API_SECRET", ""),
		RazorpayKeyID:         env("RAZORPAY_KEY_ID", "mock_key_id"),
		RazorpayKeySecret:     env("RAZORPAY_KEY_SECRET", "mock_key_secret"),
		RazorpayWebhookSecret: env("RAZORPAY_WEBHOOK_SECRET", "mock_webhook_secret"),
		GoogleClientID:        env("GOOGLE_CLIENT_ID", ""),
		GeminiAPIKey:          env("GEMINI_API_KEY", ""),
		GeminiModel:           env("GEMINI_MODEL", "gemini-2.5-flash"),
		SMTPHost:              env("SMTP_HOST", ""),
		SMTPPort:              env("SMTP_PORT", "587"),
		SMTPUser:              env("SMTP_USER", ""),
		SMTPPass:              env("SMTP_PASS", ""),
		SMTPFrom:              env("SMTP_FROM", "noreply@quickhindilms.com"),
	}
}

func (c Config) CloudinaryEnabled() bool {
	return c.CloudinaryCloud != "" && c.CloudinaryKey != "" && c.CloudinarySecret != ""
}

func (c Config) RazorpayEnabled() bool {
	return c.RazorpayKeyID != "" && c.RazorpayKeyID != "mock_key_id" && c.RazorpayKeySecret != ""
}

func env(key, def string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return def
}

func loadDotEnv(path string) {
	f, err := os.Open(path)
	if err != nil {
		return
	}
	defer f.Close()
	sc := bufio.NewScanner(f)
	for sc.Scan() {
		line := strings.TrimSpace(sc.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		key, val, ok := strings.Cut(line, "=")
		if !ok {
			continue
		}
		key = strings.TrimSpace(key)
		val = strings.Trim(strings.TrimSpace(val), `"'`)
		if key != "" && os.Getenv(key) == "" {
			_ = os.Setenv(key, val)
		}
	}
}
