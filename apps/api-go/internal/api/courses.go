package api

import (
	"errors"
	"net/http"
	"strings"

	"github.com/jackc/pgx/v5"
)

func scanCourse(sc scanner) (CourseJSON, error) {
	var c CourseJSON
	return c, sc.Scan(courseDest(&c)...)
}

func scanLesson(sc scanner) (LessonJSON, error) {
	var l LessonJSON
	return l, sc.Scan(lessonDest(&l)...)
}

func scanProgress(sc scanner) (ProgressJSON, error) {
	var p ProgressJSON
	return p, sc.Scan(progressDest(&p)...)
}

func (s *Server) handleListCourses(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	rows, err := s.DB.Query(r.Context(), `SELECT `+courseCols+` FROM courses ORDER BY price ASC, created_at ASC`)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Error fetching courses")
		return
	}
	defer rows.Close()
	list := make([]CourseJSON, 0)
	for rows.Next() {
		c, err := scanCourse(rows)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Error fetching courses")
			return
		}
		list = append(list, c)
	}
	writeJSON(w, http.StatusOK, list)
}

func (s *Server) handleGetCourse(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	id := r.PathValue("id")
	if !isUUID(id) {
		writeMsg(w, http.StatusNotFound, "Course not found")
		return
	}
	c, err := scanCourse(s.DB.QueryRow(r.Context(), `SELECT `+courseCols+` FROM courses WHERE id = $1`, id))
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "Course not found")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Error fetching course")
		return
	}
	writeJSON(w, http.StatusOK, c)
}

func (s *Server) handleLessonsByCourse(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	courseID := r.PathValue("courseId")
	list := make([]LessonJSON, 0)
	if !isUUID(courseID) {
		writeJSON(w, http.StatusOK, list)
		return
	}
	rows, err := s.DB.Query(r.Context(),
		`SELECT `+lessonCols+` FROM lessons WHERE course_id = $1 ORDER BY "order" ASC, created_at ASC`, courseID)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Error fetching lessons")
		return
	}
	defer rows.Close()
	for rows.Next() {
		l, err := scanLesson(rows)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Error fetching lessons")
			return
		}
		list = append(list, l)
	}
	writeJSON(w, http.StatusOK, list)
}

func (s *Server) handleGetLesson(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	id := r.PathValue("id")
	if !isUUID(id) {
		writeMsg(w, http.StatusNotFound, "Lesson not found")
		return
	}
	l, err := scanLesson(s.DB.QueryRow(r.Context(), `SELECT `+lessonCols+` FROM lessons WHERE id = $1`, id))
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "Lesson not found")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Error fetching lesson")
		return
	}
	writeJSON(w, http.StatusOK, l)
}

func (s *Server) handleCreateLesson(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	var body struct {
		CourseID     string `json:"courseId"`
		Title        string `json:"title"`
		Description  string `json:"description"`
		YoutubeURL   string `json:"youtubeUrl"`
		InstagramURL string `json:"instagramUrl"`
		ThumbnailURL string `json:"thumbnailUrl"`
		IsPremium    *bool  `json:"isPremium"`
		Order        *int   `json:"order"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if !isUUID(body.CourseID) || strings.TrimSpace(body.Title) == "" || strings.TrimSpace(body.Description) == "" || strings.TrimSpace(body.YoutubeURL) == "" {
		writeMsg(w, http.StatusBadRequest, "courseId, title, description, and youtubeUrl are required")
		return
	}
	isPremium := false
	if body.IsPremium != nil {
		isPremium = *body.IsPremium
	}
	order := 1
	if body.Order != nil {
		order = *body.Order
	}
	l, err := scanLesson(s.DB.QueryRow(r.Context(),
		`INSERT INTO lessons (course_id, title, description, youtube_url, instagram_url, thumbnail_url, is_premium, "order")
		 VALUES ($1, $2, $3, $4, NULLIF($5, ''), NULLIF($6, ''), $7, $8)
		 RETURNING `+lessonCols,
		body.CourseID, strings.TrimSpace(body.Title), body.Description, body.YoutubeURL,
		body.InstagramURL, body.ThumbnailURL, isPremium, order))
	if err != nil {
		if strings.Contains(err.Error(), "foreign key") {
			writeMsg(w, http.StatusBadRequest, "Course not found")
			return
		}
		writeMsg(w, http.StatusInternalServerError, "Could not create lesson")
		return
	}
	writeJSON(w, http.StatusCreated, l)
}

func (s *Server) handleUpdateLesson(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	id := r.PathValue("id")
	if !isUUID(id) {
		writeMsg(w, http.StatusNotFound, "Lesson not found")
		return
	}
	var body struct {
		Title        *string `json:"title"`
		Description  *string `json:"description"`
		YoutubeURL   *string `json:"youtubeUrl"`
		InstagramURL *string `json:"instagramUrl"`
		ThumbnailURL *string `json:"thumbnailUrl"`
		IsPremium    *bool   `json:"isPremium"`
		Order        *int    `json:"order"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	ctx := r.Context()
	l, err := scanLesson(s.DB.QueryRow(ctx, `SELECT `+lessonCols+` FROM lessons WHERE id = $1`, id))
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "Lesson not found")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load lesson")
		return
	}
	if body.Title != nil && strings.TrimSpace(*body.Title) != "" {
		l.Title = strings.TrimSpace(*body.Title)
	}
	if body.Description != nil && strings.TrimSpace(*body.Description) != "" {
		l.Description = *body.Description
	}
	if body.YoutubeURL != nil && strings.TrimSpace(*body.YoutubeURL) != "" {
		l.YoutubeURL = strings.TrimSpace(*body.YoutubeURL)
	}
	if body.InstagramURL != nil {
		l.InstagramURL = *body.InstagramURL
	}
	if body.ThumbnailURL != nil {
		l.ThumbnailURL = *body.ThumbnailURL
	}
	if body.IsPremium != nil {
		l.IsPremium = *body.IsPremium
	}
	if body.Order != nil {
		l.Order = *body.Order
	}
	updated, err := scanLesson(s.DB.QueryRow(ctx,
		`UPDATE lessons SET title = $1, description = $2, youtube_url = $3, instagram_url = NULLIF($4, ''),
		 thumbnail_url = NULLIF($5, ''), is_premium = $6, "order" = $7, updated_at = now()
		 WHERE id = $8 RETURNING `+lessonCols,
		l.Title, l.Description, l.YoutubeURL, l.InstagramURL, l.ThumbnailURL, l.IsPremium, l.Order, id))
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not update lesson")
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

func (s *Server) handleDeleteLesson(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	id := r.PathValue("id")
	if !isUUID(id) {
		writeMsg(w, http.StatusNotFound, "Lesson not found")
		return
	}
	tag, err := s.DB.Exec(r.Context(), `DELETE FROM lessons WHERE id = $1`, id)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not delete lesson")
		return
	}
	if tag.RowsAffected() == 0 {
		writeMsg(w, http.StatusNotFound, "Lesson not found")
		return
	}
	writeMsg(w, http.StatusOK, "Lesson deleted successfully")
}

func (s *Server) handleCourseProgress(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	courseID := r.PathValue("courseId")
	list := make([]ProgressJSON, 0)
	if !isUUID(courseID) {
		writeJSON(w, http.StatusOK, list)
		return
	}
	rows, err := s.DB.Query(r.Context(),
		`SELECT `+progressCols+` FROM lesson_progress WHERE student_id = $1 AND course_id = $2 ORDER BY created_at ASC`,
		au.ID, courseID)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load progress")
		return
	}
	defer rows.Close()
	for rows.Next() {
		p, err := scanProgress(rows)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not load progress")
			return
		}
		list = append(list, p)
	}
	writeJSON(w, http.StatusOK, list)
}

func (s *Server) handleStartProgress(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	var body struct {
		CourseID string `json:"courseId"`
		LessonID string `json:"lessonId"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if !isUUID(body.CourseID) || strings.TrimSpace(body.LessonID) == "" {
		writeMsg(w, http.StatusBadRequest, "courseId and lessonId are required")
		return
	}
	// Idempotent upsert: repeated calls (for example React StrictMode double effects) must not fail.
	p, err := scanProgress(s.DB.QueryRow(r.Context(),
		`INSERT INTO lesson_progress (student_id, course_id, lesson_id)
		 VALUES ($1, $2, $3)
		 ON CONFLICT (student_id, course_id, lesson_id)
		 DO UPDATE SET last_viewed = now(), updated_at = now()
		 RETURNING `+progressCols,
		au.ID, body.CourseID, body.LessonID))
	if err != nil {
		if strings.Contains(err.Error(), "foreign key") {
			writeMsg(w, http.StatusBadRequest, "Course not found")
			return
		}
		writeMsg(w, http.StatusInternalServerError, "Could not start lesson")
		return
	}
	writeJSON(w, http.StatusOK, p)
}

func (s *Server) handleUpdateProgress(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	var body struct {
		CourseID        string   `json:"courseId"`
		LessonID        string   `json:"lessonId"`
		WatchPercentage *float64 `json:"watchPercentage"`
		PdfOpened       *bool    `json:"pdfOpened"`
		QuizScore       *float64 `json:"quizScore"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if !isUUID(body.CourseID) || strings.TrimSpace(body.LessonID) == "" {
		writeMsg(w, http.StatusBadRequest, "courseId and lessonId are required")
		return
	}
	ctx := r.Context()
	p, err := scanProgress(s.DB.QueryRow(ctx,
		`SELECT `+progressCols+` FROM lesson_progress WHERE student_id = $1 AND course_id = $2 AND lesson_id = $3`,
		au.ID, body.CourseID, body.LessonID))
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "Lesson progress record not found. Please start the lesson first.")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load progress")
		return
	}
	if body.WatchPercentage != nil && *body.WatchPercentage > p.WatchPercentage {
		p.WatchPercentage = *body.WatchPercentage
	}
	if body.PdfOpened != nil {
		p.PdfOpened = *body.PdfOpened
	}
	if body.QuizScore != nil && *body.QuizScore > p.QuizScore {
		p.QuizScore = *body.QuizScore
	}
	updated, err := scanProgress(s.DB.QueryRow(ctx,
		`UPDATE lesson_progress SET watch_percentage = $1, pdf_opened = $2, quiz_score = $3,
		 last_viewed = now(), updated_at = now() WHERE id = $4 RETURNING `+progressCols,
		p.WatchPercentage, p.PdfOpened, p.QuizScore, p.ID))
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not update progress")
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

func (s *Server) handleCompleteProgress(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	var body struct {
		CourseID string `json:"courseId"`
		LessonID string `json:"lessonId"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if !isUUID(body.CourseID) || strings.TrimSpace(body.LessonID) == "" {
		writeMsg(w, http.StatusBadRequest, "courseId and lessonId are required")
		return
	}
	ctx := r.Context()
	p, err := scanProgress(s.DB.QueryRow(ctx,
		`SELECT `+progressCols+` FROM lesson_progress WHERE student_id = $1 AND course_id = $2 AND lesson_id = $3`,
		au.ID, body.CourseID, body.LessonID))
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "Lesson progress record not found.")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load progress")
		return
	}
	if p.WatchPercentage < 80 {
		writeMsg(w, http.StatusBadRequest, "You must watch at least 80% of the lesson video to complete it.")
		return
	}
	if !p.PdfOpened {
		writeMsg(w, http.StatusBadRequest, "You must open or download the PDF study material to complete the lesson.")
		return
	}
	if p.QuizScore < 1 {
		writeMsg(w, http.StatusBadRequest, "You must pass the lesson quiz to complete the lesson.")
		return
	}
	updated, err := scanProgress(s.DB.QueryRow(ctx,
		`UPDATE lesson_progress SET completed = TRUE,
		 completion_date = COALESCE(completion_date, now()), last_viewed = now(), updated_at = now()
		 WHERE id = $1 RETURNING `+progressCols, p.ID))
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not complete lesson")
		return
	}
	_, _ = s.DB.Exec(ctx,
		`UPDATE users SET total_completed_lessons =
		   (SELECT count(*) FROM lesson_progress WHERE student_id = $1 AND completed = TRUE),
		 updated_at = now() WHERE id = $1`, au.ID)
	writeJSON(w, http.StatusOK, updated)
}

func (s *Server) handleSyncProgress(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	var body struct {
		CourseID        string   `json:"courseId"`
		LessonID        string   `json:"lessonId"`
		LastWatchTime   *float64 `json:"lastWatchTime"`
		Duration        *float64 `json:"duration"`
		WatchPercentage *float64 `json:"watchPercentage"`
		PdfOpened       *bool    `json:"pdfOpened"`
		Completed       *bool    `json:"completed"`
		QuizScore       *float64 `json:"quizScore"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if !isUUID(body.CourseID) || strings.TrimSpace(body.LessonID) == "" {
		writeMsg(w, http.StatusBadRequest, "courseId and lessonId are required")
		return
	}
	ctx := r.Context()
	p, err := scanProgress(s.DB.QueryRow(ctx,
		`INSERT INTO lesson_progress (student_id, course_id, lesson_id)
		 VALUES ($1, $2, $3)
		 ON CONFLICT (student_id, course_id, lesson_id)
		 DO UPDATE SET last_viewed = now(), updated_at = now()
		 RETURNING `+progressCols,
		au.ID, body.CourseID, body.LessonID))
	if err != nil {
		if strings.Contains(err.Error(), "foreign key") {
			writeMsg(w, http.StatusBadRequest, "Course not found")
			return
		}
		writeMsg(w, http.StatusInternalServerError, "Could not sync progress")
		return
	}
	if body.LastWatchTime != nil {
		p.LastWatchTime = *body.LastWatchTime
	}
	if body.Duration != nil {
		p.Duration = *body.Duration
	}
	if body.WatchPercentage != nil && *body.WatchPercentage > p.WatchPercentage {
		p.WatchPercentage = *body.WatchPercentage
	}
	if body.QuizScore != nil && *body.QuizScore > p.QuizScore {
		p.QuizScore = *body.QuizScore
	}
	if body.PdfOpened != nil && *body.PdfOpened {
		p.PdfOpened = true
	}
	if body.Completed != nil && *body.Completed {
		p.Completed = true
	}
	if p.WatchPercentage >= 90 {
		p.Completed = true
	}
	updated, err := scanProgress(s.DB.QueryRow(ctx,
		`UPDATE lesson_progress SET last_watch_time = $1, duration = $2, watch_percentage = $3,
		 quiz_score = $4, pdf_opened = $5, completed = $6,
		 completion_date = CASE WHEN $6 AND completion_date IS NULL THEN now() ELSE completion_date END,
		 last_viewed = now(), updated_at = now()
		 WHERE id = $7 RETURNING `+progressCols,
		p.LastWatchTime, p.Duration, p.WatchPercentage, p.QuizScore, p.PdfOpened, p.Completed, p.ID))
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not sync progress")
		return
	}
	_, _ = s.DB.Exec(ctx,
		`UPDATE users SET total_completed_lessons =
		   (SELECT count(*) FROM lesson_progress WHERE student_id = $1 AND completed = TRUE),
		 updated_at = now() WHERE id = $1`, au.ID)
	writeJSON(w, http.StatusOK, updated)
}
