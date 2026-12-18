package api

import (
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/quickhindi/api-go/internal/plans"
)

func (s *Server) handlePublicUserStats(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	var students, tutors, totalUsers, courses int
	if err := s.DB.QueryRow(ctx,
		`SELECT
		   (SELECT count(*) FROM users WHERE role = 'student'),
		   (SELECT count(*) FROM users WHERE role = 'tutor'),
		   (SELECT count(*) FROM users),
		   (SELECT count(*) FROM courses)`).
		Scan(&students, &tutors, &totalUsers, &courses); err != nil {
		writeMsg(w, http.StatusInternalServerError, "Error retrieving stats")
		return
	}
	writeJSON(w, http.StatusOK, map[string]int{
		"students":   students,
		"tutors":     tutors,
		"courses":    courses,
		"totalUsers": totalUsers,
	})
}

func (s *Server) handlePublicMember(w http.ResponseWriter, r *http.Request) {
	memberID := strings.TrimSpace(r.PathValue("memberId"))
	type certItem struct {
		ID            string    `json:"_id"`
		CertificateID string    `json:"certificateId"`
		Title         string    `json:"title"`
		CreatedAt     time.Time `json:"createdAt"`
	}
	var out struct {
		ID           string     `json:"_id"`
		IDA          string     `json:"id"`
		Name         string     `json:"name"`
		Role         string     `json:"role"`
		Subscription string     `json:"subscription"`
		Status       string     `json:"status"`
		Avatar       string     `json:"avatar,omitempty"`
		MemberSince  *time.Time `json:"memberSince,omitempty"`
		CreatedAt    time.Time  `json:"createdAt"`
		MemberID     string     `json:"memberId"`
		Certificates []certItem `json:"certificates"`
	}
	err := s.DB.QueryRow(r.Context(),
		`SELECT id::text, name, role, subscription, status, COALESCE(avatar, ''), member_since, COALESCE(member_id, ''), created_at
		 FROM users WHERE member_id = $1`, memberID).
		Scan(&out.ID, &out.Name, &out.Role, &out.Subscription, &out.Status, &out.Avatar, &out.MemberSince, &out.MemberID, &out.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "Member not found")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Error verifying member")
		return
	}
	out.IDA = out.ID
	out.Certificates = []certItem{}
	if rows, err := s.DB.Query(r.Context(),
		`SELECT c.id::text, c.certificate_id, COALESCE(co.title, 'Course Certificate'), c.created_at
		 FROM certificates c LEFT JOIN courses co ON co.id = c.course_id
		 WHERE c.student_id = $1 AND c.status = 'active' ORDER BY c.created_at DESC`, out.ID); err == nil {
		defer rows.Close()
		for rows.Next() {
			var ci certItem
			if err := rows.Scan(&ci.ID, &ci.CertificateID, &ci.Title, &ci.CreatedAt); err == nil {
				out.Certificates = append(out.Certificates, ci)
			}
		}
	}
	writeJSON(w, http.StatusOK, out)
}

func (s *Server) handleGetMe(w http.ResponseWriter, r *http.Request, au *AuthUser) {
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

func (s *Server) handleListUsers(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	rows, err := s.DB.Query(r.Context(), `SELECT `+userCols+` FROM users ORDER BY created_at ASC`)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Error retrieving users")
		return
	}
	defer rows.Close()
	users := make([]UserJSON, 0)
	for rows.Next() {
		u, err := scanUser(rows)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Error retrieving users")
			return
		}
		users = append(users, u)
	}
	writeJSON(w, http.StatusOK, users)
}

func validRole(role string) bool {
	switch role {
	case "superadmin", "admin", "tutor", "student":
		return true
	}
	return false
}

func validStatus(status string) bool {
	switch status {
	case "active", "blocked", "pending":
		return true
	}
	return false
}

func (s *Server) handleUpdateUserRole(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	var body struct {
		UserID  string `json:"userId"`
		NewRole string `json:"newRole"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if !isUUID(body.UserID) {
		writeMsg(w, http.StatusNotFound, "User not found")
		return
	}
	if !validRole(body.NewRole) {
		writeMsg(w, http.StatusBadRequest, "Invalid role")
		return
	}
	u, err := scanUser(s.DB.QueryRow(r.Context(),
		`UPDATE users SET role = $1, updated_at = now() WHERE id = $2 RETURNING `+userCols, body.NewRole, body.UserID))
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "User not found")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Error updating user role")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"message": "Role updated successfully", "user": u})
}

func (s *Server) handleUpdateUserStatus(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	var body struct {
		UserID    string `json:"userId"`
		NewStatus string `json:"newStatus"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if !isUUID(body.UserID) {
		writeMsg(w, http.StatusNotFound, "User not found")
		return
	}
	if !validStatus(body.NewStatus) {
		writeMsg(w, http.StatusBadRequest, "Invalid status")
		return
	}
	u, err := scanUser(s.DB.QueryRow(r.Context(),
		`UPDATE users SET status = $1, updated_at = now() WHERE id = $2 RETURNING `+userCols, body.NewStatus, body.UserID))
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "User not found")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Error updating user status")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"message": "Status updated successfully", "user": u})
}

func (s *Server) handleUpdateUser(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	id := r.PathValue("id")
	if !isUUID(id) {
		writeMsg(w, http.StatusNotFound, "User not found")
		return
	}
	var body struct {
		Name         *string `json:"name"`
		Email        *string `json:"email"`
		Role         *string `json:"role"`
		Status       *string `json:"status"`
		Subscription *string `json:"subscription"`
		MemberID     *string `json:"memberId"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	ctx := r.Context()
	u, err := scanUser(s.DB.QueryRow(ctx, `SELECT `+userCols+` FROM users WHERE id = $1`, id))
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "User not found")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Error updating user")
		return
	}
	name, email, role, status, subscription, memberID := u.Name, u.Email, u.Role, u.Status, u.Subscription, u.MemberID
	if body.Name != nil && strings.TrimSpace(*body.Name) != "" {
		name = strings.TrimSpace(*body.Name)
	}
	if body.Email != nil && strings.TrimSpace(*body.Email) != "" {
		email = normalizeEmail(*body.Email)
	}
	if body.Role != nil {
		if !validRole(*body.Role) {
			writeMsg(w, http.StatusBadRequest, "Invalid role")
			return
		}
		role = *body.Role
	}
	if body.Status != nil {
		if !validStatus(*body.Status) {
			writeMsg(w, http.StatusBadRequest, "Invalid status")
			return
		}
		status = *body.Status
	}
	if body.Subscription != nil {
		if !plans.ValidSubscription(*body.Subscription) {
			writeMsg(w, http.StatusBadRequest, "Invalid subscription plan")
			return
		}
		subscription = *body.Subscription
	}
	if body.MemberID != nil {
		memberID = strings.TrimSpace(*body.MemberID)
		if memberID != "" && memberID != "Pending" {
			var inUse bool
			if err := s.DB.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM users WHERE member_id = $1 AND id <> $2)`, memberID, id).Scan(&inUse); err != nil {
				writeMsg(w, http.StatusInternalServerError, "Error updating user")
				return
			}
			if inUse {
				writeMsg(w, http.StatusBadRequest, "Member ID already in use")
				return
			}
		} else if memberID == "Pending" {
			memberID = ""
		}
	}
	updated, err := scanUser(s.DB.QueryRow(ctx,
		`UPDATE users SET name = $1, email = $2, role = $3, status = $4, subscription = $5,
		 member_id = NULLIF($6, ''), updated_at = now() WHERE id = $7 RETURNING `+userCols,
		name, email, role, status, subscription, memberID, id))
	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			writeMsg(w, http.StatusBadRequest, "Email or member ID already in use")
			return
		}
		writeMsg(w, http.StatusInternalServerError, "Error updating user")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"message": "User updated successfully", "user": updated})
}

func (s *Server) handleDeleteUser(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	id := r.PathValue("id")
	if !isUUID(id) {
		writeMsg(w, http.StatusNotFound, "User not found")
		return
	}
	tag, err := s.DB.Exec(r.Context(), `DELETE FROM users WHERE id = $1`, id)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Error deleting user")
		return
	}
	if tag.RowsAffected() == 0 {
		writeMsg(w, http.StatusNotFound, "User not found")
		return
	}
	writeMsg(w, http.StatusOK, "User deleted successfully")
}
