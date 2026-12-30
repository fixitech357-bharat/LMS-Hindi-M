package api

import (
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
	"regexp"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/quickhindi/api-go/internal/config"
)

type Server struct {
	DB  *pgxpool.Pool
	Cfg config.Config
	Mux *http.ServeMux
}

type AuthUser struct {
	ID           string
	Email        string
	Role         string
	Status       string
	Subscription string
}

type authHandler func(http.ResponseWriter, *http.Request, *AuthUser)

type scanner interface {
	Scan(dest ...any) error
}

var uuidRe = regexp.MustCompile(`^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$`)

func isUUID(s string) bool { return uuidRe.MatchString(s) }

func NewServer(db *pgxpool.Pool, cfg config.Config) *Server {
	s := &Server{DB: db, Cfg: cfg, Mux: http.NewServeMux()}
	s.routes()
	return s
}

func (s *Server) Handler() http.Handler {
	return withCORS(s.Mux)
}

func withCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		w.Header().Set("Access-Control-Max-Age", "600")
		w.Header().Set("Access-Control-Allow-Private-Network", "true")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func (s *Server) routes() {
	m := s.Mux
	const v1 = "/api/v1"

	m.HandleFunc("GET /health", s.handleHealth)
	m.HandleFunc("GET /uploads/", http.StripPrefix("/uploads/", http.FileServer(http.Dir(s.Cfg.UploadDir))).ServeHTTP)

	// Auth
	m.HandleFunc("POST "+v1+"/auth/send-register-otp", s.handleSendRegisterOTP)
	m.HandleFunc("POST "+v1+"/auth/register", s.handleRegister)
	m.HandleFunc("POST "+v1+"/auth/login", s.handleLogin)
	m.HandleFunc("POST "+v1+"/auth/forgot-password", s.handleForgotPassword)
	m.HandleFunc("POST "+v1+"/auth/reset-password", s.handleResetPassword)
	m.HandleFunc("POST "+v1+"/auth/google", s.handleGoogleAuth)
	m.HandleFunc("GET "+v1+"/auth/settings", s.requireAuth(s.handleGetSettings))
	m.HandleFunc("PUT "+v1+"/auth/settings", s.requireAuth(s.handleUpdateSettings))

	// Users
	m.HandleFunc("GET "+v1+"/users/stats", s.handlePublicUserStats)
	m.HandleFunc("GET "+v1+"/users/member/{memberId}", s.handlePublicMember)
	m.HandleFunc("GET "+v1+"/users/verify/{memberId}", s.handlePublicMember)
	m.HandleFunc("GET "+v1+"/users/me", s.requireAuth(s.handleGetMe))
	m.HandleFunc("GET "+v1+"/users", s.adminOnly(s.handleListUsers))
	m.HandleFunc("PUT "+v1+"/users/role", s.requireRoles([]string{"superadmin"}, s.handleUpdateUserRole))
	m.HandleFunc("PUT "+v1+"/users/status", s.adminOnly(s.handleUpdateUserStatus))
	m.HandleFunc("PUT "+v1+"/users/{id}", s.adminOnly(s.handleUpdateUser))
	m.HandleFunc("DELETE "+v1+"/users/{id}", s.adminOnly(s.handleDeleteUser))

	// Payments
	m.HandleFunc("POST "+v1+"/payments/orders", s.requireAuth(s.handleCreateOrder))
	m.HandleFunc("POST "+v1+"/payments/create-order", s.requireAuth(s.handleCreateOrder))
	m.HandleFunc("POST "+v1+"/payments/verify", s.requireAuth(s.handleVerifyPayment))
	m.HandleFunc("GET "+v1+"/payments/history", s.requireAuth(s.handlePaymentHistory))
	m.HandleFunc("POST "+v1+"/payments/manual", s.requireAuth(s.handleManualPayment))
	m.HandleFunc("GET "+v1+"/payments/admin", s.adminOnly(s.handleListAllPayments))
	m.HandleFunc("PUT "+v1+"/payments/{id}/review", s.adminOnly(s.handleReviewPayment))
	m.HandleFunc("POST "+v1+"/translate", s.requireAuth(s.handleTranslate))
	m.HandleFunc("POST "+v1+"/payments/webhook", s.handlePaymentWebhook)

	// Courses, lessons, progress
	m.HandleFunc("GET "+v1+"/courses", s.requireAuth(s.handleListCourses))
	m.HandleFunc("GET "+v1+"/courses/{id}", s.requireAuth(s.handleGetCourse))
	m.HandleFunc("GET "+v1+"/lessons/course/{courseId}", s.requireAuth(s.handleLessonsByCourse))
	m.HandleFunc("GET "+v1+"/lessons/{id}", s.requireAuth(s.handleGetLesson))
	m.HandleFunc("POST "+v1+"/lessons", s.staffOnly(s.handleCreateLesson))
	m.HandleFunc("PUT "+v1+"/lessons/{id}", s.staffOnly(s.handleUpdateLesson))
	m.HandleFunc("DELETE "+v1+"/lessons/{id}", s.staffOnly(s.handleDeleteLesson))

	m.HandleFunc("GET "+v1+"/lesson-progress/course/{courseId}", s.requireAuth(s.handleCourseProgress))
	m.HandleFunc("POST "+v1+"/lesson-progress/start", s.requireAuth(s.handleStartProgress))
	m.HandleFunc("POST "+v1+"/lesson-progress/update", s.requireAuth(s.handleUpdateProgress))
	m.HandleFunc("POST "+v1+"/lesson-progress/complete", s.requireAuth(s.handleCompleteProgress))
	m.HandleFunc("POST "+v1+"/lesson-progress/sync", s.requireAuth(s.handleSyncProgress))

	// Stats, notifications, live sessions, attendance (used by the dashboard UI)
	m.HandleFunc("GET "+v1+"/stats/dashboard", s.requireAuth(s.handleDashboardStats))
	m.HandleFunc("GET "+v1+"/notifications", s.requireAuth(s.handleListNotifications))
	m.HandleFunc("PUT "+v1+"/notifications/{id}", s.requireAuth(s.handleMarkNotificationRead))
	m.HandleFunc("GET "+v1+"/live-sessions", s.requireAuth(s.handleListLiveSessions))
	m.HandleFunc("POST "+v1+"/live-sessions", s.staffOnly(s.handleCreateLiveSession))
	m.HandleFunc("POST "+v1+"/attendance/mark-login", s.requireAuth(s.handleMarkLogin))
	m.HandleFunc("POST "+v1+"/attendance/mark", s.requireAuth(s.handleMarkAttendance))
	m.HandleFunc("GET "+v1+"/attendance/my", s.requireAuth(s.handleMyAttendance))
	m.HandleFunc("GET "+v1+"/attendance/admin", s.staffOnly(s.handleAdminAttendance))

	// Media (Cloudinary, with local disk fallback for development)
	m.HandleFunc("POST "+v1+"/media/upload", s.requireAuth(s.handleMediaUpload))
	m.HandleFunc("DELETE "+v1+"/media/delete/{publicId}", s.requireAuth(s.handleMediaDelete))

	// Study notes
	m.HandleFunc("GET "+v1+"/notes", s.requireAuth(s.handleListNotes))
	m.HandleFunc("POST "+v1+"/notes", s.staffOnly(s.handleCreateNote))
	m.HandleFunc("PUT "+v1+"/notes/{id}", s.staffOnly(s.handleUpdateNote))
	m.HandleFunc("DELETE "+v1+"/notes/{id}", s.staffOnly(s.handleDeleteNote))
	m.HandleFunc("POST "+v1+"/notes/{id}/like", s.requireAuth(s.handleLikeNote))
	m.HandleFunc("POST "+v1+"/notes/{id}/bookmark", s.requireAuth(s.handleBookmarkNote))

	// Daily tasks
	m.HandleFunc("GET "+v1+"/tasks", s.requireAuth(s.handleListTasks))
	m.HandleFunc("POST "+v1+"/tasks", s.requireAuth(s.handleCreateTask))
	m.HandleFunc("PUT "+v1+"/tasks/{id}", s.requireAuth(s.handleUpdateTask))
	m.HandleFunc("PATCH "+v1+"/tasks/{id}", s.requireAuth(s.handleUpdateTask))
	m.HandleFunc("DELETE "+v1+"/tasks/{id}", s.requireAuth(s.handleDeleteTask))

	// Chat rooms
	m.HandleFunc("GET "+v1+"/chats/{roomId}", s.requireAuth(s.handleListChat))
	m.HandleFunc("POST "+v1+"/chats", s.requireAuth(s.handlePostChat))

	// Content video library
	m.HandleFunc("GET "+v1+"/content-videos", s.requireAuth(s.handleListContentVideos))
	m.HandleFunc("POST "+v1+"/content-videos", s.staffOnly(s.handleCreateContentVideo))
	m.HandleFunc("POST "+v1+"/content-videos/import", s.staffOnly(s.handleImportContentVideos))
	m.HandleFunc("PUT "+v1+"/content-videos/{id}", s.staffOnly(s.handleUpdateContentVideo))
	m.HandleFunc("DELETE "+v1+"/content-videos/{id}", s.staffOnly(s.handleDeleteContentVideo))
	m.HandleFunc("GET "+v1+"/content-library", s.requireAuth(s.handleListContentVideos))

	// Practice games
	m.HandleFunc("GET "+v1+"/games/questions/{level}", s.requireAuth(s.handleGameQuestionsByLevel))
	m.HandleFunc("GET "+v1+"/games/questions", s.staffOnly(s.handleListGameQuestions))
	m.HandleFunc("POST "+v1+"/games/questions", s.staffOnly(s.handleCreateGameQuestion))
	m.HandleFunc("PUT "+v1+"/games/questions/{id}", s.staffOnly(s.handleUpdateGameQuestion))
	m.HandleFunc("DELETE "+v1+"/games/questions/{id}", s.staffOnly(s.handleDeleteGameQuestion))
	m.HandleFunc("GET "+v1+"/games/progress", s.requireAuth(s.handleGameProgress))
	m.HandleFunc("GET "+v1+"/games/progress/{level}", s.requireAuth(s.handleGameProgressLevel))
	m.HandleFunc("POST "+v1+"/games/progress", s.requireAuth(s.handleSaveGameProgress))

	// AI knowledge base and assistant
	m.HandleFunc("GET "+v1+"/ai-knowledge", s.requireAuth(s.handleListAIKnowledge))
	m.HandleFunc("POST "+v1+"/ai-knowledge", s.staffOnly(s.handleCreateAIKnowledge))
	m.HandleFunc("PUT "+v1+"/ai-knowledge/{id}", s.staffOnly(s.handleUpdateAIKnowledge))
	m.HandleFunc("DELETE "+v1+"/ai-knowledge/{id}", s.staffOnly(s.handleDeleteAIKnowledge))
	m.HandleFunc("POST "+v1+"/ai/ask", s.requireAuth(s.handleAIAsk))

	// Certificates
	m.HandleFunc("POST "+v1+"/certificates", s.requireAuth(s.handleIssueCertificate))
	m.HandleFunc("GET "+v1+"/certificates/my", s.requireAuth(s.handleMyCertificates))
	m.HandleFunc("GET "+v1+"/certificates/verify/{certificateId}", s.handleVerifyCertificate)

	// Tutor applications
	m.HandleFunc("POST "+v1+"/tutor-applications", s.requireAuth(s.handleCreateTutorApplication))
	m.HandleFunc("GET "+v1+"/tutor-applications/me", s.requireAuth(s.handleMyTutorApplication))
	m.HandleFunc("GET "+v1+"/tutor-applications", s.adminOnly(s.handleListTutorApplications))
	m.HandleFunc("PUT "+v1+"/tutor-applications/{id}", s.adminOnly(s.handleReviewTutorApplication))

	m.HandleFunc("/", s.handleNotFound)
}

func (s *Server) requireAuth(next authHandler) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		u, ok := s.authenticate(w, r)
		if !ok {
			return
		}
		next(w, r, u)
	}
}

func (s *Server) requireRoles(roles []string, next authHandler) http.HandlerFunc {
	return s.requireAuth(func(w http.ResponseWriter, r *http.Request, u *AuthUser) {
		for _, role := range roles {
			if u.Role == role {
				next(w, r, u)
				return
			}
		}
		writeMsg(w, http.StatusForbidden, "Forbidden")
	})
}

func (s *Server) adminOnly(next authHandler) http.HandlerFunc {
	return s.requireRoles([]string{"admin", "superadmin"}, next)
}

func (s *Server) staffOnly(next authHandler) http.HandlerFunc {
	return s.requireRoles([]string{"admin", "superadmin", "tutor"}, next)
}

func (s *Server) authenticate(w http.ResponseWriter, r *http.Request) (*AuthUser, bool) {
	header := r.Header.Get("Authorization")
	if !strings.HasPrefix(header, "Bearer ") {
		writeMsg(w, http.StatusUnauthorized, "Unauthorized")
		return nil, false
	}
	tokenStr := strings.TrimSpace(strings.TrimPrefix(header, "Bearer "))
	claims, err := parseToken(s.Cfg.JWTSecret, tokenStr)
	if err != nil {
		writeMsg(w, http.StatusUnauthorized, "Invalid token")
		return nil, false
	}
	if !isUUID(claims.ID) {
		writeMsg(w, http.StatusUnauthorized, "User record not found")
		return nil, false
	}
	var u AuthUser
	err = s.DB.QueryRow(r.Context(),
		`SELECT id::text, email, role, status, subscription FROM users WHERE id = $1`, claims.ID).
		Scan(&u.ID, &u.Email, &u.Role, &u.Status, &u.Subscription)
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusUnauthorized, "User record not found")
		return nil, false
	}
	if err != nil {
		writeMsg(w, http.StatusUnauthorized, "Unauthorized")
		return nil, false
	}
	if u.Status == "blocked" {
		writeMsg(w, http.StatusForbidden, "Your account is blocked")
		return nil, false
	}
	return &u, true
}

func (s *Server) handleHealth(w http.ResponseWriter, r *http.Request) {
	dbStatus := "up"
	if _, err := s.DB.Exec(r.Context(), "SELECT 1"); err != nil {
		dbStatus = "down"
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status":   "ok",
		"service":  "quick-hindi-api-go",
		"database": dbStatus,
		"roles":    []string{"superadmin", "admin", "tutor", "student"},
	})
}

func (s *Server) handleNotFound(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusNotFound, map[string]any{
		"error":  "Not Found",
		"method": r.Method,
		"path":   r.URL.Path,
	})
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(v); err != nil {
		log.Printf("writeJSON error: %v", err)
	}
}

func writeMsg(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"message": msg})
}

func decodeJSON(r *http.Request, dst any) error {
	body, err := io.ReadAll(io.LimitReader(r.Body, 1<<20))
	if err != nil {
		return err
	}
	if len(strings.TrimSpace(string(body))) == 0 {
		return errors.New("empty request body")
	}
	return json.Unmarshal(body, dst)
}

func strPtr(p *string) string {
	if p == nil {
		return ""
	}
	return strings.TrimSpace(*p)
}

func normalizeEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}

func startOfToday() time.Time {
	now := time.Now()
	return time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
}
