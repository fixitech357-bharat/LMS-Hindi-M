package api

import (
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/quickhindi/api-go/internal/plans"
)

func (s *Server) handleDashboardStats(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	ctx := r.Context()
	switch au.Role {
	case "superadmin", "admin":
		paid := append(plans.PaidNames(), "Basic", "Premium", "Enterprise")
		var totalStudents, totalTutors, totalAdmins, totalUsers, totalCourses, totalLessons, activePremiumUsers, todayActiveUsers, totalPayments, totalLiveClasses int
		var totalNotes, totalCertificates, totalVideos int
		err := s.DB.QueryRow(ctx,
			`SELECT
			   (SELECT count(*) FROM users WHERE role = 'student'),
			   (SELECT count(*) FROM users WHERE role = 'tutor'),
			   (SELECT count(*) FROM users WHERE role = 'admin'),
			   (SELECT count(*) FROM users),
			   (SELECT count(*) FROM courses),
			   (SELECT count(*) FROM lessons),
			   (SELECT count(*) FROM users WHERE subscription = ANY($1)),
			   (SELECT count(DISTINCT user_id) FROM attendance WHERE date >= $2),
			   (SELECT count(*) FROM payments WHERE status = 'paid'),
			   (SELECT count(*) FROM live_sessions),
			   (SELECT count(*) FROM notes),
			   (SELECT count(*) FROM certificates),
			   (SELECT count(*) FROM content_videos)`, paid, startOfToday()).
			Scan(&totalStudents, &totalTutors, &totalAdmins, &totalUsers, &totalCourses, &totalLessons, &activePremiumUsers, &todayActiveUsers, &totalPayments, &totalLiveClasses, &totalNotes, &totalCertificates, &totalVideos)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not load dashboard stats")
			return
		}
		var activeSubscriptions, mrr int
		if rows, err := s.DB.Query(ctx, `SELECT plan_name, count(*) FROM subscriptions WHERE status = 'active' GROUP BY plan_name`); err == nil {
			for rows.Next() {
				var planName string
				var n int
				if err := rows.Scan(&planName, &n); err == nil {
					activeSubscriptions += n
					if p := plans.Find(planName); p != nil {
						mrr += p.Price * n
					}
				}
			}
			rows.Close()
		}
		writeJSON(w, http.StatusOK, map[string]int{
			"totalStudents":      totalStudents,
			"totalTutors":        totalTutors,
			"totalAdmins":        totalAdmins,
			"totalUsers":         totalUsers,
			"totalCourses":       totalCourses,
			"totalLessons":       totalLessons,
			"totalNotes":          totalNotes,
			"activePremiumUsers": activePremiumUsers,
			"activeSubscriptions": activeSubscriptions,
			"mrr":                mrr,
			"todayActiveUsers":   todayActiveUsers,
			"totalPayments":      totalPayments,
			"totalLiveClasses":   totalLiveClasses,
			"totalCertificates":  totalCertificates,
			"totalVideos":        totalVideos,
		})
	case "tutor":
		var myStudents, mySessions, myCourses, myLessons, myNotes int
		err := s.DB.QueryRow(ctx,
			`SELECT
			   (SELECT count(DISTINCT lp.student_id) FROM lesson_progress lp
			     JOIN courses c ON c.id = lp.course_id WHERE c.tutor_id = $1),
			   (SELECT count(*) FROM live_sessions WHERE tutor_id = $1),
			   (SELECT count(*) FROM courses WHERE tutor_id = $1),
			   (SELECT count(*) FROM lessons l JOIN courses c ON c.id = l.course_id WHERE c.tutor_id = $1),
			   (SELECT count(*) FROM notes)`, au.ID).
			Scan(&myStudents, &mySessions, &myCourses, &myLessons, &myNotes)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not load dashboard stats")
			return
		}
		writeJSON(w, http.StatusOK, map[string]int{
			"myStudents": myStudents,
			"mySessions": mySessions,
			"myCourses":  myCourses,
			"myLessons":  myLessons,
			"myNotes":    myNotes,
		})
	default:
		var lessonsCompleted, videosWatched int
		var quizAverage float64
		err := s.DB.QueryRow(ctx,
			`SELECT
			   (SELECT count(*) FROM lesson_progress WHERE student_id = $1 AND completed = TRUE),
			   (SELECT count(*) FROM lesson_progress WHERE student_id = $1 AND watch_percentage > 0),
			   (SELECT COALESCE(avg(quiz_score), 0) FROM lesson_progress WHERE student_id = $1 AND quiz_score > 0)`,
			au.ID).Scan(&lessonsCompleted, &videosWatched, &quizAverage)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not load dashboard stats")
			return
		}
		var streak int
		var attendance float64
		_ = s.DB.QueryRow(ctx, `SELECT learning_streak, attendance_percentage FROM users WHERE id = $1`, au.ID).Scan(&streak, &attendance)
		writeJSON(w, http.StatusOK, map[string]any{
			"lessonsCompleted":    lessonsCompleted,
			"currentStreak":       streak,
			"attendancePercentage": attendance,
			"quizScoresAverage":   quizAverage,
			"videosWatched":       videosWatched,
		})
	}
}

func (s *Server) handleListNotifications(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	rows, err := s.DB.Query(r.Context(),
		`SELECT id::text, title, message, read, user_id::text, created_at, updated_at
		 FROM notifications WHERE user_id = $1 ORDER BY created_at DESC`, au.ID)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load notifications")
		return
	}
	defer rows.Close()
	list := make([]NotificationJSON, 0)
	for rows.Next() {
		var n NotificationJSON
		if err := rows.Scan(&n.ID, &n.Title, &n.Message, &n.Read, &n.UserID, &n.CreatedAt, &n.UpdatedAt); err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not load notifications")
			return
		}
		list = append(list, n)
	}
	writeJSON(w, http.StatusOK, list)
}

func (s *Server) handleMarkNotificationRead(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	id := r.PathValue("id")
	if !isUUID(id) {
		writeMsg(w, http.StatusNotFound, "Notification not found")
		return
	}
	var n NotificationJSON
	err := s.DB.QueryRow(r.Context(),
		`UPDATE notifications SET read = TRUE, updated_at = now()
		 WHERE id = $1 AND user_id = $2
		 RETURNING id::text, title, message, read, user_id::text, created_at, updated_at`, id, au.ID).
		Scan(&n.ID, &n.Title, &n.Message, &n.Read, &n.UserID, &n.CreatedAt, &n.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "Notification not found")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not update notification")
		return
	}
	writeJSON(w, http.StatusOK, n)
}

func (s *Server) handleListLiveSessions(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	rows, err := s.DB.Query(r.Context(),
		`SELECT id::text, title, COALESCE(description, ''), COALESCE(tutor_id::text, ''), tutor_name,
		 start_time, duration_minutes, meeting_link, room_name, status, created_at, updated_at
		 FROM live_sessions ORDER BY start_time ASC`)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load live sessions")
		return
	}
	defer rows.Close()
	list := make([]LiveSessionJSON, 0)
	for rows.Next() {
		var l LiveSessionJSON
		if err := rows.Scan(&l.ID, &l.Title, &l.Description, &l.TutorID, &l.TutorName,
			&l.StartTime, &l.DurationMinutes, &l.MeetingLink, &l.RoomName, &l.Status, &l.CreatedAt, &l.UpdatedAt); err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not load live sessions")
			return
		}
		l.IDAlias = l.ID
		list = append(list, l)
	}
	writeJSON(w, http.StatusOK, list)
}

func (s *Server) handleCreateLiveSession(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	var body struct {
		Title           string `json:"title"`
		Description     string `json:"description"`
		TutorName       string `json:"tutorName"`
		StartTime       string `json:"startTime"`
		DurationMinutes *int   `json:"durationMinutes"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	title := strings.TrimSpace(body.Title)
	if title == "" {
		writeMsg(w, http.StatusBadRequest, "Title is required")
		return
	}
	ctx := r.Context()
	tutorName := strings.TrimSpace(body.TutorName)
	if tutorName == "" {
		tutorName = au.Email
		_ = s.DB.QueryRow(ctx, `SELECT name FROM users WHERE id = $1`, au.ID).Scan(&tutorName)
	}
	safeTitle := strings.Map(func(r rune) rune {
		if (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') {
			return r
		}
		return -1
	}, title)
	roomName := fmt.Sprintf("QuickHindi_%s_%s", safeTitle, randHex(2))
	startTime := time.Now().Add(time.Hour)
	if strings.TrimSpace(body.StartTime) != "" {
		if t, err := time.Parse(time.RFC3339, body.StartTime); err == nil {
			startTime = t
		}
	}
	duration := 45
	if body.DurationMinutes != nil && *body.DurationMinutes > 0 {
		duration = *body.DurationMinutes
	}
	var l LiveSessionJSON
	err := s.DB.QueryRow(ctx,
		`INSERT INTO live_sessions (title, description, tutor_id, tutor_name, start_time, duration_minutes, meeting_link, room_name, status)
		 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'scheduled')
		 RETURNING id::text, title, COALESCE(description, ''), COALESCE(tutor_id::text, ''), tutor_name,
		 start_time, duration_minutes, meeting_link, room_name, status, created_at, updated_at`,
		title, body.Description, au.ID, tutorName, startTime, duration, "https://meet.jit.si/"+roomName, roomName).
		Scan(&l.ID, &l.Title, &l.Description, &l.TutorID, &l.TutorName, &l.StartTime, &l.DurationMinutes,
			&l.MeetingLink, &l.RoomName, &l.Status, &l.CreatedAt, &l.UpdatedAt)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not create live session")
		return
	}
	l.IDAlias = l.ID
	writeJSON(w, http.StatusCreated, l)
}

func (s *Server) markLoginAttendance(r *http.Request, userID string) error {
	ctx := r.Context()
	var exists bool
	if err := s.DB.QueryRow(ctx,
		`SELECT EXISTS(SELECT 1 FROM attendance WHERE user_id = $1 AND type = 'login' AND date >= $2)`,
		userID, startOfToday()).Scan(&exists); err != nil {
		return err
	}
	if exists {
		return nil
	}
	_, err := s.DB.Exec(ctx,
		`INSERT INTO attendance (user_id, type, status, date) VALUES ($1, 'login', 'present', now())`, userID)
	return err
}

func (s *Server) handleMarkLogin(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	if err := s.markLoginAttendance(r, au.ID); err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not mark attendance")
		return
	}
	writeMsg(w, http.StatusOK, "Login attendance marked")
}

func (s *Server) handleMarkAttendance(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	var body struct {
		Type            string `json:"type"`
		LessonID        string `json:"lessonId"`
		CourseID        string `json:"courseId"`
		Status          string `json:"status"`
		DurationMinutes int    `json:"durationMinutes"`
		Note            string `json:"note"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	attType := body.Type
	if attType == "" {
		attType = "manual"
	}
	status := body.Status
	if status == "" {
		status = "present"
	}
	ctx := r.Context()
	var id string
	err := s.DB.QueryRow(ctx,
		`SELECT id::text FROM attendance WHERE user_id = $1 AND type = $2 AND date >= $3 ORDER BY date DESC LIMIT 1`,
		au.ID, attType, startOfToday()).Scan(&id)
	if errors.Is(err, pgx.ErrNoRows) {
		var a AttendanceJSON
		err = s.DB.QueryRow(ctx,
			`INSERT INTO attendance (user_id, type, status, lesson_id, course_id, duration_minutes, note, date)
			 VALUES ($1, $2, $3, NULLIF($4, ''), CASE WHEN $5 = '' THEN NULL ELSE $5::uuid END, $6, NULLIF($7, ''), now())
			 RETURNING id::text, type, status, COALESCE(lesson_id, ''), COALESCE(course_id::text, ''), duration_minutes, COALESCE(note, ''), date, created_at`,
			au.ID, attType, status, body.LessonID, body.CourseID, body.DurationMinutes, body.Note).
			Scan(&a.ID, &a.Type, &a.Status, &a.LessonID, &a.CourseID, &a.DurationMinutes, &a.Note, &a.Date, &a.CreatedAt)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not mark attendance")
			return
		}
		a.UserID = au.ID
		writeJSON(w, http.StatusOK, a)
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not mark attendance")
		return
	}
	var a AttendanceJSON
	err = s.DB.QueryRow(ctx,
		`UPDATE attendance SET status = $1,
		 lesson_id = COALESCE(NULLIF($2, ''), lesson_id),
		 duration_minutes = duration_minutes + $3, updated_at = now()
		 WHERE id = $4
		 RETURNING id::text, type, status, COALESCE(lesson_id, ''), COALESCE(course_id::text, ''), duration_minutes, COALESCE(note, ''), date, created_at`,
		status, body.LessonID, body.DurationMinutes, id).
		Scan(&a.ID, &a.Type, &a.Status, &a.LessonID, &a.CourseID, &a.DurationMinutes, &a.Note, &a.Date, &a.CreatedAt)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not mark attendance")
		return
	}
	a.UserID = au.ID
	writeJSON(w, http.StatusOK, a)
}

func (s *Server) handleMyAttendance(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	rows, err := s.DB.Query(r.Context(),
		`SELECT id::text, type, status, COALESCE(lesson_id, ''), COALESCE(course_id::text, ''),
		 duration_minutes, COALESCE(note, ''), date, created_at
		 FROM attendance WHERE user_id = $1 AND date >= now() - interval '30 days' ORDER BY date DESC`, au.ID)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load attendance")
		return
	}
	defer rows.Close()
	list := make([]AttendanceJSON, 0)
	for rows.Next() {
		var a AttendanceJSON
		if err := rows.Scan(&a.ID, &a.Type, &a.Status, &a.LessonID, &a.CourseID,
			&a.DurationMinutes, &a.Note, &a.Date, &a.CreatedAt); err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not load attendance")
			return
		}
		a.UserID = au.ID
		list = append(list, a)
	}
	writeJSON(w, http.StatusOK, list)
}

type adminAttendanceJSON struct {
	ID              string            `json:"_id"`
	UserID          map[string]string `json:"userId"`
	Type            string            `json:"type"`
	Status          string            `json:"status"`
	LessonID        string            `json:"lessonId,omitempty"`
	CourseID        string            `json:"courseId,omitempty"`
	DurationMinutes int               `json:"durationMinutes"`
	Note            string            `json:"note,omitempty"`
	Date            time.Time         `json:"date"`
	CreatedAt       time.Time         `json:"createdAt"`
}

func (s *Server) handleAdminAttendance(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	where := []string{"1=1"}
	args := []any{}
	add := func(cond string, val any) {
		args = append(args, val)
		where = append(where, fmt.Sprintf(cond, len(args)))
	}
	if v := strings.TrimSpace(r.URL.Query().Get("userId")); v != "" && isUUID(v) {
		add("a.user_id = $%d", v)
	}
	if v := strings.TrimSpace(r.URL.Query().Get("courseId")); v != "" && isUUID(v) {
		add("a.course_id = $%d", v)
	}
	if v := strings.TrimSpace(r.URL.Query().Get("startDate")); v != "" {
		if t, err := time.Parse("2006-01-02", v); err == nil {
			add("a.date >= $%d", t)
		}
	}
	if v := strings.TrimSpace(r.URL.Query().Get("endDate")); v != "" {
		if t, err := time.Parse("2006-01-02", v); err == nil {
			add("a.date <= $%d", t.Add(24*time.Hour))
		}
	}
	query := `SELECT a.id::text, a.user_id::text, COALESCE(u.name, ''), COALESCE(u.email, ''),
	 a.type, a.status, COALESCE(a.lesson_id, ''), COALESCE(a.course_id::text, ''),
	 a.duration_minutes, COALESCE(a.note, ''), a.date, a.created_at
	 FROM attendance a LEFT JOIN users u ON u.id = a.user_id
	 WHERE ` + strings.Join(where, " AND ") + ` ORDER BY a.date DESC LIMIT 500`
	rows, err := s.DB.Query(r.Context(), query, args...)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load attendance")
		return
	}
	defer rows.Close()
	list := make([]adminAttendanceJSON, 0)
	for rows.Next() {
		var a adminAttendanceJSON
		var uid, uname, uemail string
		if err := rows.Scan(&a.ID, &uid, &uname, &uemail, &a.Type, &a.Status, &a.LessonID, &a.CourseID,
			&a.DurationMinutes, &a.Note, &a.Date, &a.CreatedAt); err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not load attendance")
			return
		}
		a.UserID = map[string]string{"_id": uid, "name": uname, "email": uemail}
		list = append(list, a)
	}
	writeJSON(w, http.StatusOK, list)
}
