package api

import (
	"context"
	"crypto/rand"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"math/big"
	"net/http"
	"net/mail"
	"net/smtp"
	"net/url"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5"
	"golang.org/x/crypto/bcrypt"
)

type Claims struct {
	ID    string `json:"id"`
	Email string `json:"email"`
	Role  string `json:"role"`
	jwt.RegisteredClaims
}

func signToken(secret, id, email, role string) (string, error) {
	now := time.Now()
	claims := Claims{
		ID:    id,
		Email: email,
		Role:  role,
		RegisteredClaims: jwt.RegisteredClaims{
			IssuedAt:  jwt.NewNumericDate(now),
			ExpiresAt: jwt.NewNumericDate(now.Add(7 * 24 * time.Hour)),
		},
	}
	return jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString([]byte(secret))
}

func parseToken(secret, tokenStr string) (*Claims, error) {
	claims := &Claims{}
	token, err := jwt.ParseWithClaims(tokenStr, claims, func(t *jwt.Token) (any, error) {
		if t.Method != jwt.SigningMethodHS256 {
			return nil, fmt.Errorf("unexpected signing method")
		}
		return []byte(secret), nil
	})
	if err != nil || !token.Valid {
		return nil, errors.New("invalid token")
	}
	return claims, nil
}

func generateOTP() string {
	n, err := rand.Int(rand.Reader, big.NewInt(900000))
	if err != nil {
		return "123456"
	}
	return fmt.Sprintf("%06d", n.Int64()+100000)
}

func (s *Server) nextSequence(ctx context.Context, key string) (int64, error) {
	var seq int64
	err := s.DB.QueryRow(ctx,
		`INSERT INTO counters(key, seq) VALUES ($1, 1)
		 ON CONFLICT (key) DO UPDATE SET seq = counters.seq + 1
		 RETURNING seq`, key).Scan(&seq)
	return seq, err
}

func (s *Server) generateMemberID(ctx context.Context) (string, int64, error) {
	prefix := s.Cfg.AppPrefix
	if prefix == "" {
		prefix = "QHL"
	}
	seq, err := s.nextSequence(ctx, "memberId_"+prefix)
	if err != nil {
		return "", 0, err
	}
	return fmt.Sprintf("%s-%d-%06d", prefix, time.Now().Year(), seq), seq, nil
}

func makeUserIDCode(role string, seq int64) string {
	code := "STU"
	switch role {
	case "superadmin":
		code = "SAD"
	case "admin":
		code = "ADM"
	case "tutor":
		code = "TUT"
	}
	return fmt.Sprintf("%s-%s-%d-%04d", "QHL", code, time.Now().Year(), seq)
}

func scanUser(sc scanner) (UserJSON, error) {
	var u UserJSON
	err := sc.Scan(userDest(&u)...)
	finishUser(&u)
	return u, err
}

func (s *Server) sendOTPEmail(to, otp, purpose string) error {
	subject := "Verify your Quick Hindi LMS account"
	if purpose == "forgot_password" {
		subject = "Password Reset Request"
	}
	body := fmt.Sprintf("From: \"Quick Hindi LMS\" <%s>\r\nTo: %s\r\nSubject: %s\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=\"UTF-8\"\r\n\r\nYour Quick Hindi LMS code is %s. It expires in 10 minutes.\r\n",
		s.Cfg.SMTPFrom, to, subject, otp)
	auth := smtp.PlainAuth("", s.Cfg.SMTPUser, s.Cfg.SMTPPass, s.Cfg.SMTPHost)
	return smtp.SendMail(s.Cfg.SMTPHost+":"+s.Cfg.SMTPPort, auth, s.Cfg.SMTPFrom, []string{to}, []byte(body))
}

func (s *Server) respondOTP(w http.ResponseWriter, email, otp, purpose string) {
	if s.Cfg.SMTPHost == "" || s.Cfg.SMTPUser == "" {
		writeJSON(w, http.StatusOK, map[string]string{"message": "Test mode: Your OTP is " + otp})
		return
	}
	if err := s.sendOTPEmail(email, otp, purpose); err != nil {
		log.Printf("sendOTPEmail error: %v", err)
		writeMsg(w, http.StatusInternalServerError, "Failed to send OTP email")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"message": "OTP sent to your email"})
}

func (s *Server) saveOTP(ctx context.Context, email, otp, purpose string) error {
	_, err := s.DB.Exec(ctx,
		`INSERT INTO otps (email, otp, type, created_at, expires_at)
		 VALUES ($1, $2, $3, now(), now() + interval '10 minutes')
		 ON CONFLICT (email, type) DO UPDATE
		 SET otp = EXCLUDED.otp, created_at = now(), expires_at = EXCLUDED.expires_at`,
		email, otp, purpose)
	return err
}

func (s *Server) handleSendRegisterOTP(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Email string `json:"email"`
		Name  string `json:"name"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	email := normalizeEmail(body.Email)
	name := strings.TrimSpace(body.Name)
	if email == "" || name == "" {
		writeMsg(w, http.StatusBadRequest, "Name and email are required")
		return
	}
	if _, err := mail.ParseAddress(email); err != nil {
		writeMsg(w, http.StatusBadRequest, "Enter a valid email address")
		return
	}
	var exists bool
	if err := s.DB.QueryRow(r.Context(), `SELECT EXISTS(SELECT 1 FROM users WHERE lower(email) = $1)`, email).Scan(&exists); err != nil {
		writeMsg(w, http.StatusInternalServerError, "Database error")
		return
	}
	if exists {
		writeMsg(w, http.StatusBadRequest, "Email already registered")
		return
	}
	otp := generateOTP()
	if err := s.saveOTP(r.Context(), email, otp, "register"); err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not create OTP")
		return
	}
	s.respondOTP(w, email, otp, "register")
}

func (s *Server) handleRegister(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Name     string `json:"name"`
		Email    string `json:"email"`
		Password string `json:"password"`
		OTP      string `json:"otp"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	name := strings.TrimSpace(body.Name)
	email := normalizeEmail(body.Email)
	otp := strings.TrimSpace(body.OTP)
	if name == "" || email == "" || body.Password == "" || otp == "" {
		writeMsg(w, http.StatusBadRequest, "Name, email, password, and OTP are required")
		return
	}
	if len(body.Password) < 6 {
		writeMsg(w, http.StatusBadRequest, "Password must be at least 6 characters")
		return
	}
	ctx := r.Context()

	var otpID string
	err := s.DB.QueryRow(ctx,
		`SELECT id::text FROM otps WHERE email = $1 AND otp = $2 AND type = 'register' AND expires_at > now()`,
		email, otp).Scan(&otpID)
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusBadRequest, "Invalid or expired OTP")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Database error")
		return
	}

	var exists bool
	if err := s.DB.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM users WHERE lower(email) = $1)`, email).Scan(&exists); err != nil {
		writeMsg(w, http.StatusInternalServerError, "Database error")
		return
	}
	if exists {
		writeMsg(w, http.StatusBadRequest, "Email already registered")
		return
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(body.Password), bcrypt.DefaultCost)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not hash password")
		return
	}
	memberID, seq, err := s.generateMemberID(ctx)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not generate member ID")
		return
	}
	now := time.Now()
	var u UserJSON
	err = s.DB.QueryRow(ctx,
		`INSERT INTO users (name, email, role, password_hash, status, subscription, user_id_code, member_id, member_since, created_at, updated_at)
		 VALUES ($1, $2, 'student', $3, 'active', 'Free', $4, $5, $6, $6, $6)
		 RETURNING `+userCols,
		name, email, string(hash), makeUserIDCode("student", seq), memberID, now).
		Scan(userDest(&u)...)
	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			writeMsg(w, http.StatusBadRequest, "Email already registered")
			return
		}
		writeMsg(w, http.StatusInternalServerError, "Could not create user")
		return
	}
	finishUser(&u)
	_, _ = s.DB.Exec(ctx, `DELETE FROM otps WHERE id = $1`, otpID)

	token, err := signToken(s.Cfg.JWTSecret, u.ID, u.Email, u.Role)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not create token")
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{"token": token, "user": u})
}

func (s *Server) handleLogin(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	email := normalizeEmail(body.Email)
	if email == "" || body.Password == "" {
		writeMsg(w, http.StatusBadRequest, "Email and password are required")
		return
	}
	ctx := r.Context()
	var hash string
	u := UserJSON{}
	row := s.DB.QueryRow(ctx, `SELECT COALESCE(password_hash, ''), `+userCols+` FROM users WHERE lower(email) = $1`, email)
	dest := append([]any{&hash}, userDest(&u)...)
	err := row.Scan(dest...)
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusUnauthorized, "Invalid email or password")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Database error")
		return
	}
	finishUser(&u)
	if u.Status == "blocked" {
		writeMsg(w, http.StatusForbidden, "Your account has been deactivated")
		return
	}
	if hash == "" || bcrypt.CompareHashAndPassword([]byte(hash), []byte(body.Password)) != nil {
		writeMsg(w, http.StatusUnauthorized, "Invalid email or password")
		return
	}
	if u.MemberID == "" {
		memberID, _, err := s.generateMemberID(ctx)
		if err == nil {
			now := time.Now()
			_, _ = s.DB.Exec(ctx, `UPDATE users SET member_id = $1, member_since = COALESCE(member_since, $2), updated_at = $2 WHERE id = $3`, memberID, now, u.ID)
			u.MemberID = memberID
			if u.MemberSince == nil {
				u.MemberSince = &now
			}
		}
	}
	token, err := signToken(s.Cfg.JWTSecret, u.ID, u.Email, u.Role)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not create token")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"token": token, "user": u})
}

func (s *Server) handleForgotPassword(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Email string `json:"email"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	email := normalizeEmail(body.Email)
	var exists bool
	if err := s.DB.QueryRow(r.Context(), `SELECT EXISTS(SELECT 1 FROM users WHERE lower(email) = $1)`, email).Scan(&exists); err != nil {
		writeMsg(w, http.StatusInternalServerError, "Database error")
		return
	}
	if !exists {
		writeMsg(w, http.StatusNotFound, "User with this email not found")
		return
	}
	otp := generateOTP()
	if err := s.saveOTP(r.Context(), email, otp, "forgot_password"); err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not create OTP")
		return
	}
	s.respondOTP(w, email, otp, "forgot_password")
}

func (s *Server) handleResetPassword(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Email       string `json:"email"`
		OTP         string `json:"otp"`
		NewPassword string `json:"newPassword"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	email := normalizeEmail(body.Email)
	otp := strings.TrimSpace(body.OTP)
	if email == "" || otp == "" || body.NewPassword == "" {
		writeMsg(w, http.StatusBadRequest, "Email, OTP, and new password are required")
		return
	}
	if len(body.NewPassword) < 6 {
		writeMsg(w, http.StatusBadRequest, "Password must be at least 6 characters")
		return
	}
	ctx := r.Context()
	var otpID string
	err := s.DB.QueryRow(ctx,
		`SELECT id::text FROM otps WHERE email = $1 AND otp = $2 AND type = 'forgot_password' AND expires_at > now()`,
		email, otp).Scan(&otpID)
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusBadRequest, "Invalid or expired OTP")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Database error")
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(body.NewPassword), bcrypt.DefaultCost)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not hash password")
		return
	}
	tag, err := s.DB.Exec(ctx, `UPDATE users SET password_hash = $1, updated_at = now() WHERE lower(email) = $2`, string(hash), email)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Database error")
		return
	}
	if tag.RowsAffected() == 0 {
		writeMsg(w, http.StatusNotFound, "User not found")
		return
	}
	_, _ = s.DB.Exec(ctx, `DELETE FROM otps WHERE id = $1`, otpID)
	writeMsg(w, http.StatusOK, "Password reset successfully")
}

func (s *Server) handleGoogleAuth(w http.ResponseWriter, r *http.Request) {
	var body struct {
		IDToken string `json:"idToken"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if body.IDToken == "" {
		writeMsg(w, http.StatusBadRequest, "idToken is required")
		return
	}
	if s.Cfg.GoogleClientID == "" {
		writeMsg(w, http.StatusInternalServerError, "Google OAuth is not configured. Missing GOOGLE_CLIENT_ID.")
		return
	}
	resp, err := http.Get("https://oauth2.googleapis.com/tokeninfo?id_token=" + url.QueryEscape(body.IDToken))
	if err != nil {
		writeMsg(w, http.StatusBadRequest, "Could not verify Google token")
		return
	}
	defer resp.Body.Close()
	var info struct {
		Sub     string `json:"sub"`
		Email   string `json:"email"`
		Name    string `json:"name"`
		Picture string `json:"picture"`
		Aud     string `json:"aud"`
	}
	if resp.StatusCode != http.StatusOK || json.NewDecoder(resp.Body).Decode(&info) != nil || info.Email == "" {
		writeMsg(w, http.StatusBadRequest, "Invalid Google token")
		return
	}
	if info.Aud != s.Cfg.GoogleClientID {
		writeMsg(w, http.StatusBadRequest, "Invalid Google token")
		return
	}
	ctx := r.Context()
	email := normalizeEmail(info.Email)
	u := UserJSON{}
	row := s.DB.QueryRow(ctx,
		`SELECT `+userCols+` FROM users WHERE google_id = $1 OR lower(email) = $2 ORDER BY (google_id = $1) DESC LIMIT 1`,
		info.Sub, email)
	err = row.Scan(userDest(&u)...)
	if errors.Is(err, pgx.ErrNoRows) {
		name := strings.TrimSpace(info.Name)
		if name == "" {
			name = "User"
		}
		memberID, seq, err := s.generateMemberID(ctx)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not generate member ID")
			return
		}
		now := time.Now()
		err = s.DB.QueryRow(ctx,
			`INSERT INTO users (name, email, role, status, subscription, google_id, avatar, auth_provider, user_id_code, member_id, member_since, created_at, updated_at)
			 VALUES ($1, $2, 'student', 'active', 'Free', $3, $4, 'google', $5, $6, $7, $7, $7)
			 RETURNING `+userCols,
			name, email, info.Sub, info.Picture, makeUserIDCode("student", seq), memberID, now).
			Scan(userDest(&u)...)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not create user")
			return
		}
	} else if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Database error")
		return
	} else {
		finishUser(&u)
		if u.Status == "blocked" {
			writeMsg(w, http.StatusForbidden, "Your account has been deactivated")
			return
		}
		if u.GoogleID == "" || u.MemberID == "" {
			updates := `UPDATE users SET updated_at = now()`
			args := []any{}
			if u.GoogleID == "" {
				args = append(args, info.Sub)
				updates += fmt.Sprintf(", google_id = $%d, auth_provider = 'google'", len(args))
			}
			if u.MemberID == "" {
				if memberID, _, err := s.generateMemberID(ctx); err == nil {
					args = append(args, memberID)
					updates += fmt.Sprintf(", member_id = $%d, member_since = COALESCE(member_since, now())", len(args))
				}
			}
			args = append(args, u.ID)
			if _, err := s.DB.Exec(ctx, updates+fmt.Sprintf(" WHERE id = $%d", len(args)), args...); err == nil {
				row = s.DB.QueryRow(ctx, `SELECT `+userCols+` FROM users WHERE id = $1`, u.ID)
				_ = row.Scan(userDest(&u)...)
			}
		}
	}
	finishUser(&u)
	token, err := signToken(s.Cfg.JWTSecret, u.ID, u.Email, u.Role)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not create token")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"token": token, "user": u})
}

func (s *Server) handleGetSettings(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	u, err := scanUser(s.DB.QueryRow(r.Context(), `SELECT `+userCols+` FROM users WHERE id = $1`, au.ID))
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "User not found")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Error retrieving user session")
		return
	}
	writeJSON(w, http.StatusOK, u)
}

func (s *Server) handleUpdateSettings(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	var body struct {
		Name     *string `json:"name"`
		Email    *string `json:"email"`
		Password *string `json:"password"`
		Bio      *string `json:"bio"`
		Avatar   *string `json:"avatar"`
		Phone    *string `json:"phone"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	ctx := r.Context()
	u, err := scanUser(s.DB.QueryRow(ctx, `SELECT `+userCols+` FROM users WHERE id = $1`, au.ID))
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "User not found")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Database error")
		return
	}
	name, email := u.Name, u.Email
	if body.Name != nil && strings.TrimSpace(*body.Name) != "" {
		name = strings.TrimSpace(*body.Name)
	}
	if body.Email != nil && strings.TrimSpace(*body.Email) != "" {
		email = normalizeEmail(*body.Email)
		if _, err := mail.ParseAddress(email); err != nil {
			writeMsg(w, http.StatusBadRequest, "Enter a valid email address")
			return
		}
		if email != u.Email {
			var exists bool
			if err := s.DB.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM users WHERE lower(email) = $1 AND id <> $2)`, email, au.ID).Scan(&exists); err != nil {
				writeMsg(w, http.StatusInternalServerError, "Database error")
				return
			}
			if exists {
				writeMsg(w, http.StatusBadRequest, "Email already registered")
				return
			}
		}
	}
	bio, avatar, phone := u.Bio, u.Avatar, u.Phone
	if body.Bio != nil {
		bio = strings.TrimSpace(*body.Bio)
	}
	if body.Avatar != nil {
		avatar = strings.TrimSpace(*body.Avatar)
	}
	if body.Phone != nil {
		phone = strings.TrimSpace(*body.Phone)
	}
	hash := ""
	updatePassword := false
	if body.Password != nil && *body.Password != "" {
		if len(*body.Password) < 6 {
			writeMsg(w, http.StatusBadRequest, "Password must be at least 6 characters")
			return
		}
		b, err := bcrypt.GenerateFromPassword([]byte(*body.Password), bcrypt.DefaultCost)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not hash password")
			return
		}
		hash = string(b)
		updatePassword = true
	}
	if updatePassword {
		_, err = s.DB.Exec(ctx,
			`UPDATE users SET name = $1, email = $2, bio = $3, avatar = $4, phone = $5, password_hash = $6, updated_at = now() WHERE id = $7`,
			name, email, bio, avatar, phone, hash, au.ID)
	} else {
		_, err = s.DB.Exec(ctx,
			`UPDATE users SET name = $1, email = $2, bio = $3, avatar = $4, phone = $5, updated_at = now() WHERE id = $6`,
			name, email, bio, avatar, phone, au.ID)
	}
	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			writeMsg(w, http.StatusBadRequest, "Email already registered")
			return
		}
		writeMsg(w, http.StatusInternalServerError, "Could not update profile")
		return
	}
	updated, err := scanUser(s.DB.QueryRow(ctx, `SELECT `+userCols+` FROM users WHERE id = $1`, au.ID))
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load updated profile")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"message": "Profile updated successfully", "user": updated})
}
