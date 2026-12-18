package api

import (
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

type tutorApplicationJSON struct {
	ID              string         `json:"_id"`
	UserID          map[string]any `json:"userId"`
	FullName        string         `json:"fullName"`
	Email           string         `json:"email"`
	Phone           string         `json:"phone"`
	Qualification   string         `json:"qualification"`
	Languages       string         `json:"languages"`
	ExperienceYears int            `json:"experienceYears"`
	Availability    string         `json:"availability"`
	Message         string         `json:"message"`
	Status          string         `json:"status"`
	AdminNote       string         `json:"adminNote"`
	ReviewedAt      *time.Time     `json:"reviewedAt,omitempty"`
	CreatedAt       time.Time      `json:"createdAt"`
	UpdatedAt       time.Time      `json:"updatedAt"`
}

const tutorAppSelect = `SELECT a.id::text, a.full_name, a.email, a.phone, a.qualification, a.languages,
 a.experience_years, a.availability, a.message, a.status, a.admin_note, a.reviewed_at, a.created_at, a.updated_at,
 COALESCE(u.id::text, ''), COALESCE(u.name, ''), COALESCE(u.email, ''), COALESCE(u.role, '')
 FROM tutor_applications a LEFT JOIN users u ON u.id = a.user_id`

func scanTutorApp(sc scanner) (tutorApplicationJSON, error) {
	var a tutorApplicationJSON
	var uid, uname, uemail, urole string
	err := sc.Scan(&a.ID, &a.FullName, &a.Email, &a.Phone, &a.Qualification, &a.Languages,
		&a.ExperienceYears, &a.Availability, &a.Message, &a.Status, &a.AdminNote, &a.ReviewedAt,
		&a.CreatedAt, &a.UpdatedAt, &uid, &uname, &uemail, &urole)
	a.UserID = map[string]any{"_id": uid, "name": uname, "email": uemail, "role": urole}
	return a, err
}

func (s *Server) handleCreateTutorApplication(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	if au.Role == "tutor" || au.Role == "admin" || au.Role == "superadmin" {
		writeMsg(w, http.StatusBadRequest, "Your account already has a teaching or admin role")
		return
	}
	var body struct {
		FullName        string `json:"fullName"`
		Phone           string `json:"phone"`
		Qualification   string `json:"qualification"`
		Languages       string `json:"languages"`
		ExperienceYears int    `json:"experienceYears"`
		Availability    string `json:"availability"`
		Message         string `json:"message"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	fullName := strings.TrimSpace(body.FullName)
	qualification := strings.TrimSpace(body.Qualification)
	message := strings.TrimSpace(body.Message)
	if fullName == "" || qualification == "" || message == "" {
		writeMsg(w, http.StatusBadRequest, "Full name, qualification and message are required")
		return
	}
	ctx := r.Context()
	var pending bool
	if err := s.DB.QueryRow(ctx,
		`SELECT EXISTS(SELECT 1 FROM tutor_applications WHERE user_id = $1 AND status = 'pending')`, au.ID).Scan(&pending); err != nil {
		writeMsg(w, http.StatusInternalServerError, "Database error")
		return
	}
	if pending {
		writeMsg(w, http.StatusBadRequest, "You already have a pending tutor application")
		return
	}
	if body.ExperienceYears < 0 {
		body.ExperienceYears = 0
	}
	var id string
	err := s.DB.QueryRow(ctx,
		`INSERT INTO tutor_applications (user_id, full_name, email, phone, qualification, languages, experience_years, availability, message)
		 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id::text`,
		au.ID, fullName, au.Email, strings.TrimSpace(body.Phone), qualification, strings.TrimSpace(body.Languages),
		body.ExperienceYears, strings.TrimSpace(body.Availability), message).Scan(&id)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not submit application")
		return
	}
	_, _ = s.DB.Exec(ctx,
		`INSERT INTO notifications (title, message, user_id)
		 SELECT 'New tutor application', $1, id FROM users WHERE role IN ('admin', 'superadmin')`,
		fullName+" applied to become a Hindi tutor. Review it in Tutor Applications.")
	app, err := s.fetchTutorApp(r, id)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load application")
		return
	}
	writeJSON(w, http.StatusCreated, app)
}

func (s *Server) fetchTutorApp(r *http.Request, id string) (tutorApplicationJSON, error) {
	return scanTutorApp(s.DB.QueryRow(r.Context(), tutorAppSelect+` WHERE a.id = $1 LIMIT 1`, id))
}

func (s *Server) handleMyTutorApplication(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	a, err := scanTutorApp(s.DB.QueryRow(r.Context(),
		tutorAppSelect+` WHERE a.user_id = $1 ORDER BY a.created_at DESC LIMIT 1`, au.ID))
	if errors.Is(err, pgx.ErrNoRows) {
		writeJSON(w, http.StatusOK, nil)
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load application")
		return
	}
	writeJSON(w, http.StatusOK, a)
}

func (s *Server) handleListTutorApplications(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	query := tutorAppSelect
	args := []any{}
	if st := strings.TrimSpace(r.URL.Query().Get("status")); st != "" {
		query += ` WHERE a.status = $1`
		args = append(args, st)
	}
	query += ` ORDER BY a.created_at DESC`
	rows, err := s.DB.Query(r.Context(), query, args...)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load applications")
		return
	}
	defer rows.Close()
	list := make([]tutorApplicationJSON, 0)
	for rows.Next() {
		a, err := scanTutorApp(rows)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not load applications")
			return
		}
		list = append(list, a)
	}
	writeJSON(w, http.StatusOK, list)
}

func (s *Server) handleReviewTutorApplication(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	id := r.PathValue("id")
	if !isUUID(id) {
		writeMsg(w, http.StatusNotFound, "Application not found")
		return
	}
	var body struct {
		Status    string `json:"status"`
		AdminNote string `json:"adminNote"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	status := strings.ToLower(strings.TrimSpace(body.Status))
	if status != "approved" && status != "rejected" {
		writeMsg(w, http.StatusBadRequest, "Status must be approved or rejected")
		return
	}
	ctx := r.Context()
	var userID string
	err := s.DB.QueryRow(ctx,
		`UPDATE tutor_applications SET status = $1, admin_note = $2, reviewed_by = $3, reviewed_at = now(), updated_at = now()
		 WHERE id = $4 AND status = 'pending' RETURNING user_id::text`,
		status, strings.TrimSpace(body.AdminNote), au.ID, id).Scan(&userID)
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "Pending application not found")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not update application")
		return
	}
	title := "Tutor application rejected"
	msg := "Your tutor application was not approved this time."
	if status == "approved" {
		title = "Tutor application approved"
		msg = "Congratulations! Your account now has the tutor role."
		_, _ = s.DB.Exec(ctx, `UPDATE users SET role = 'tutor', updated_at = now() WHERE id = $1`, userID)
	}
	_, _ = s.DB.Exec(ctx, `INSERT INTO notifications (title, message, user_id) VALUES ($1,$2,$3)`, title, msg, userID)
	app, err := s.fetchTutorApp(r, id)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load application")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"message":     fmt.Sprintf("Application %s", status),
		"application": app,
	})
}
