package api

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"regexp"
	"sort"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

/* ============================ Study Notes ============================ */

type NoteJSON struct {
	ID               string    `json:"_id"`
	IDA              string    `json:"id"`
	Title            string    `json:"title"`
	Description      string    `json:"description"`
	ImageURL         string    `json:"imageUrl,omitempty"`
	Category         string    `json:"category"`
	Difficulty       string    `json:"difficulty"`
	CreatedBy        string    `json:"createdBy"`
	VisibleToAll     bool      `json:"visibleToAll"`
	HindiText        string    `json:"hindiText,omitempty"`
	TamilMeaning     string    `json:"tamilMeaning,omitempty"`
	EnglishMeaning   string    `json:"englishMeaning,omitempty"`
	Pronunciation    string    `json:"pronunciationTamil,omitempty"`
	Explanation      string    `json:"explanation,omitempty"`
	ExampleSentence  string    `json:"exampleSentence,omitempty"`
	PracticeQuestion string    `json:"practiceQuestion,omitempty"`
	QuizQuestion     string    `json:"quizQuestion,omitempty"`
	QuizOptions      []string  `json:"quizOptions"`
	QuizAnswer       string    `json:"quizAnswer,omitempty"`
	LikesCount       int       `json:"likesCount"`
	BookmarksCount   int       `json:"bookmarksCount"`
	CreatedAt        time.Time `json:"createdAt"`
	UpdatedAt        time.Time `json:"updatedAt"`
}

const noteCols = `id::text, title, description, COALESCE(image_url, ''), category, difficulty,
created_by, visible_to_all, COALESCE(hindi_text, ''), COALESCE(tamil_meaning, ''),
COALESCE(english_meaning, ''), COALESCE(pronunciation_tamil, ''), COALESCE(explanation, ''),
COALESCE(example_sentence, ''), COALESCE(practice_question, ''), COALESCE(quiz_question, ''),
quiz_options, COALESCE(quiz_answer, ''), likes_count, bookmarks_count, created_at, updated_at`

func scanNote(sc scanner) (NoteJSON, error) {
	var n NoteJSON
	err := sc.Scan(&n.ID, &n.Title, &n.Description, &n.ImageURL, &n.Category, &n.Difficulty,
		&n.CreatedBy, &n.VisibleToAll, &n.HindiText, &n.TamilMeaning,
		&n.EnglishMeaning, &n.Pronunciation, &n.Explanation,
		&n.ExampleSentence, &n.PracticeQuestion, &n.QuizQuestion,
		&n.QuizOptions, &n.QuizAnswer, &n.LikesCount, &n.BookmarksCount, &n.CreatedAt, &n.UpdatedAt)
	n.IDA = n.ID
	if n.QuizOptions == nil {
		n.QuizOptions = []string{}
	}
	return n, err
}

func (s *Server) handleListNotes(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	query := `SELECT ` + noteCols + ` FROM notes`
	if au.Role == "student" {
		query += ` WHERE visible_to_all = TRUE`
	}
	query += ` ORDER BY created_at DESC`
	rows, err := s.DB.Query(r.Context(), query)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load notes")
		return
	}
	defer rows.Close()
	list := make([]NoteJSON, 0)
	for rows.Next() {
		n, err := scanNote(rows)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not load notes")
			return
		}
		list = append(list, n)
	}
	writeJSON(w, http.StatusOK, list)
}

type noteBody struct {
	Title            string   `json:"title"`
	Description      string   `json:"description"`
	ImageURL         string   `json:"imageUrl"`
	Category         string   `json:"category"`
	Difficulty       string   `json:"difficulty"`
	VisibleToAll     *bool    `json:"visibleToAll"`
	HindiText        string   `json:"hindiText"`
	TamilMeaning     string   `json:"tamilMeaning"`
	EnglishMeaning   string   `json:"englishMeaning"`
	Pronunciation    string   `json:"pronunciationTamil"`
	Explanation      string   `json:"explanation"`
	ExampleSentence  string   `json:"exampleSentence"`
	PracticeQuestion string   `json:"practiceQuestion"`
	QuizQuestion     string   `json:"quizQuestion"`
	QuizOptions      []string `json:"quizOptions"`
	QuizAnswer       string   `json:"quizAnswer"`
}

func (s *Server) handleCreateNote(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	var b noteBody
	if err := decodeJSON(r, &b); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if strings.TrimSpace(b.Title) == "" || strings.TrimSpace(b.Description) == "" {
		writeMsg(w, http.StatusBadRequest, "Missing required note parameters")
		return
	}
	if strings.TrimSpace(b.Category) == "" {
		b.Category = "Hindi Basics"
	}
	if strings.TrimSpace(b.Difficulty) == "" {
		b.Difficulty = "Beginner"
	}
	if b.QuizOptions == nil {
		b.QuizOptions = []string{}
	}
	visible := true
	if b.VisibleToAll != nil {
		visible = *b.VisibleToAll
	}
	n, err := scanNote(s.DB.QueryRow(r.Context(),
		`INSERT INTO notes (title, description, image_url, category, difficulty, created_by, visible_to_all,
		 hindi_text, tamil_meaning, english_meaning, pronunciation_tamil, explanation, example_sentence,
		 practice_question, quiz_question, quiz_options, quiz_answer)
		 VALUES ($1,$2,NULLIF($3,''),$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
		 RETURNING `+noteCols,
		b.Title, b.Description, b.ImageURL, b.Category, b.Difficulty, au.Email, visible,
		b.HindiText, b.TamilMeaning, b.EnglishMeaning, b.Pronunciation, b.Explanation, b.ExampleSentence,
		b.PracticeQuestion, b.QuizQuestion, b.QuizOptions, b.QuizAnswer))
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not create note")
		return
	}
	writeJSON(w, http.StatusCreated, n)
}

func (s *Server) handleUpdateNote(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	id := r.PathValue("id")
	if !isUUID(id) {
		writeMsg(w, http.StatusNotFound, "Note not found")
		return
	}
	var b noteBody
	if err := decodeJSON(r, &b); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	cur, err := scanNote(s.DB.QueryRow(r.Context(), `SELECT `+noteCols+` FROM notes WHERE id = $1`, id))
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "Note not found")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not update note")
		return
	}
	if strings.TrimSpace(b.Title) != "" {
		cur.Title = b.Title
	}
	if strings.TrimSpace(b.Description) != "" {
		cur.Description = b.Description
	}
	cur.ImageURL = b.ImageURL
	if strings.TrimSpace(b.Category) != "" {
		cur.Category = b.Category
	}
	if strings.TrimSpace(b.Difficulty) != "" {
		cur.Difficulty = b.Difficulty
	}
	if b.VisibleToAll != nil {
		cur.VisibleToAll = *b.VisibleToAll
	}
	if b.HindiText != "" {
		cur.HindiText = b.HindiText
	}
	if b.TamilMeaning != "" {
		cur.TamilMeaning = b.TamilMeaning
	}
	if b.EnglishMeaning != "" {
		cur.EnglishMeaning = b.EnglishMeaning
	}
	if b.Pronunciation != "" {
		cur.Pronunciation = b.Pronunciation
	}
	if b.Explanation != "" {
		cur.Explanation = b.Explanation
	}
	if b.ExampleSentence != "" {
		cur.ExampleSentence = b.ExampleSentence
	}
	if b.PracticeQuestion != "" {
		cur.PracticeQuestion = b.PracticeQuestion
	}
	if b.QuizQuestion != "" {
		cur.QuizQuestion = b.QuizQuestion
	}
	if b.QuizOptions != nil {
		cur.QuizOptions = b.QuizOptions
	}
	if b.QuizAnswer != "" {
		cur.QuizAnswer = b.QuizAnswer
	}
	n, err := scanNote(s.DB.QueryRow(r.Context(),
		`UPDATE notes SET title=$1, description=$2, image_url=NULLIF($3,''), category=$4, difficulty=$5,
		 visible_to_all=$6, hindi_text=$7, tamil_meaning=$8, english_meaning=$9, pronunciation_tamil=$10,
		 explanation=$11, example_sentence=$12, practice_question=$13, quiz_question=$14, quiz_options=$15,
		 quiz_answer=$16, updated_at=now() WHERE id=$17 RETURNING `+noteCols,
		cur.Title, cur.Description, cur.ImageURL, cur.Category, cur.Difficulty, cur.VisibleToAll,
		cur.HindiText, cur.TamilMeaning, cur.EnglishMeaning, cur.Pronunciation, cur.Explanation,
		cur.ExampleSentence, cur.PracticeQuestion, cur.QuizQuestion, cur.QuizOptions, cur.QuizAnswer, id))
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not update note")
		return
	}
	writeJSON(w, http.StatusOK, n)
}

func (s *Server) handleDeleteNote(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	id := r.PathValue("id")
	if !isUUID(id) {
		writeMsg(w, http.StatusNotFound, "Note not found")
		return
	}
	tag, err := s.DB.Exec(r.Context(), `DELETE FROM notes WHERE id = $1`, id)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not delete note")
		return
	}
	if tag.RowsAffected() == 0 {
		writeMsg(w, http.StatusNotFound, "Note not found")
		return
	}
	writeMsg(w, http.StatusOK, "Note deleted successfully")
}

func (s *Server) handleLikeNote(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	s.bumpNoteCounter(w, r, "likes_count")
}

func (s *Server) handleBookmarkNote(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	s.bumpNoteCounter(w, r, "bookmarks_count")
}

func (s *Server) bumpNoteCounter(w http.ResponseWriter, r *http.Request, col string) {
	id := r.PathValue("id")
	if !isUUID(id) {
		writeMsg(w, http.StatusNotFound, "Note not found")
		return
	}
	n, err := scanNote(s.DB.QueryRow(r.Context(),
		`UPDATE notes SET `+col+` = `+col+` + 1, updated_at = now() WHERE id = $1 RETURNING `+noteCols, id))
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "Note not found")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not update note")
		return
	}
	writeJSON(w, http.StatusOK, n)
}

/* ============================ Daily Tasks ============================ */

type TaskJSON struct {
	ID        string    `json:"_id"`
	StudentID string    `json:"studentId"`
	Title     string    `json:"title"`
	Completed bool      `json:"completed"`
	Date      string    `json:"date"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

func (s *Server) handleListTasks(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	rows, err := s.DB.Query(r.Context(),
		`SELECT id::text, student_id::text, title, completed, date, created_at, updated_at
		 FROM tasks WHERE student_id = $1 ORDER BY created_at DESC`, au.ID)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load tasks")
		return
	}
	defer rows.Close()
	list := make([]TaskJSON, 0)
	for rows.Next() {
		var t TaskJSON
		if err := rows.Scan(&t.ID, &t.StudentID, &t.Title, &t.Completed, &t.Date, &t.CreatedAt, &t.UpdatedAt); err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not load tasks")
			return
		}
		list = append(list, t)
	}
	writeJSON(w, http.StatusOK, list)
}

func (s *Server) handleCreateTask(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	var body struct {
		Title string `json:"title"`
		Date  string `json:"date"`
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
	date := strings.TrimSpace(body.Date)
	if date == "" {
		date = time.Now().Format("2006-01-02")
	}
	var t TaskJSON
	err := s.DB.QueryRow(r.Context(),
		`INSERT INTO tasks (student_id, title, completed, date) VALUES ($1,$2,FALSE,$3)
		 RETURNING id::text, student_id::text, title, completed, date, created_at, updated_at`,
		au.ID, title, date).Scan(&t.ID, &t.StudentID, &t.Title, &t.Completed, &t.Date, &t.CreatedAt, &t.UpdatedAt)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not create task")
		return
	}
	writeJSON(w, http.StatusCreated, t)
}

func (s *Server) handleUpdateTask(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	id := r.PathValue("id")
	if !isUUID(id) {
		writeMsg(w, http.StatusNotFound, "Task not found")
		return
	}
	var body struct {
		Completed *bool   `json:"completed"`
		Title     *string `json:"title"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	var t TaskJSON
	err := s.DB.QueryRow(r.Context(),
		`UPDATE tasks SET completed = COALESCE($1, completed), title = COALESCE(NULLIF($2,''), title), updated_at = now()
		 WHERE id = $3 AND student_id = $4
		 RETURNING id::text, student_id::text, title, completed, date, created_at, updated_at`,
		body.Completed, strPtr(body.Title), id, au.ID).
		Scan(&t.ID, &t.StudentID, &t.Title, &t.Completed, &t.Date, &t.CreatedAt, &t.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "Task not found")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not update task")
		return
	}
	writeJSON(w, http.StatusOK, t)
}

func (s *Server) handleDeleteTask(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	id := r.PathValue("id")
	if !isUUID(id) {
		writeMsg(w, http.StatusNotFound, "Task not found")
		return
	}
	tag, err := s.DB.Exec(r.Context(), `DELETE FROM tasks WHERE id = $1 AND student_id = $2`, id, au.ID)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not delete task")
		return
	}
	if tag.RowsAffected() == 0 {
		writeMsg(w, http.StatusNotFound, "Task not found")
		return
	}
	writeMsg(w, http.StatusOK, "Task deleted successfully")
}

/* ============================ Chat Rooms ============================ */

type ChatJSON struct {
	ID         string    `json:"_id"`
	SenderID   string    `json:"senderId,omitempty"`
	SenderName string    `json:"senderName"`
	Message    string    `json:"message"`
	RoomID     string    `json:"roomId"`
	CreatedAt  time.Time `json:"createdAt"`
}

func (s *Server) handleListChat(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	roomID := strings.TrimSpace(r.PathValue("roomId"))
	if roomID == "" {
		writeMsg(w, http.StatusBadRequest, "roomId is required")
		return
	}
	if roomID == "tutors" && au.Role == "student" {
		writeMsg(w, http.StatusForbidden, "This room is for tutors and staff only")
		return
	}
	rows, err := s.DB.Query(r.Context(),
		`SELECT id::text, COALESCE(sender_id::text, ''), sender_name, message, room_id, created_at
		 FROM chat_messages WHERE room_id = $1 ORDER BY created_at ASC LIMIT 200`, roomID)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load messages")
		return
	}
	defer rows.Close()
	list := make([]ChatJSON, 0)
	for rows.Next() {
		var m ChatJSON
		if err := rows.Scan(&m.ID, &m.SenderID, &m.SenderName, &m.Message, &m.RoomID, &m.CreatedAt); err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not load messages")
			return
		}
		list = append(list, m)
	}
	writeJSON(w, http.StatusOK, list)
}

func (s *Server) handlePostChat(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	var body struct {
		SenderName string `json:"senderName"`
		Message    string `json:"message"`
		RoomID     string `json:"roomId"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	msg := strings.TrimSpace(body.Message)
	room := strings.TrimSpace(body.RoomID)
	if msg == "" || room == "" {
		writeMsg(w, http.StatusBadRequest, "Message and roomId are required")
		return
	}
	if len([]rune(msg)) > 2000 {
		writeMsg(w, http.StatusBadRequest, "Message is too long")
		return
	}
	if room == "tutors" && au.Role == "student" {
		writeMsg(w, http.StatusForbidden, "This room is for tutors and staff only")
		return
	}
	senderName := strings.TrimSpace(body.SenderName)
	_ = s.DB.QueryRow(r.Context(), `SELECT name FROM users WHERE id = $1`, au.ID).Scan(&senderName)
	if senderName == "" {
		senderName = strings.Split(au.Email, "@")[0]
	}
	var m ChatJSON
	err := s.DB.QueryRow(r.Context(),
		`INSERT INTO chat_messages (sender_id, sender_name, message, room_id) VALUES ($1,$2,$3,$4)
		 RETURNING id::text, COALESCE(sender_id::text, ''), sender_name, message, room_id, created_at`,
		au.ID, senderName, msg, room).Scan(&m.ID, &m.SenderID, &m.SenderName, &m.Message, &m.RoomID, &m.CreatedAt)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not send message")
		return
	}
	writeJSON(w, http.StatusCreated, m)
}

/* ======================== Content Video Library ======================== */

type ContentVideoJSON struct {
	ID           string    `json:"_id"`
	Title        string    `json:"title"`
	Description  string    `json:"description"`
	Platform     string    `json:"platform"`
	VideoURL     string    `json:"videoUrl"`
	EmbedURL     string    `json:"embedUrl"`
	ThumbnailURL string    `json:"thumbnailUrl,omitempty"`
	Category     string    `json:"category"`
	CourseID     string    `json:"courseId,omitempty"`
	LessonID     string    `json:"lessonId,omitempty"`
	IsPremium    bool      `json:"isPremium"`
	Status       string    `json:"status"`
	CreatedBy    string    `json:"createdBy"`
	CreatedAt    time.Time `json:"createdAt"`
	UpdatedAt    time.Time `json:"updatedAt"`
}

const contentVideoCols = `id::text, title, description, platform, video_url, embed_url,
COALESCE(thumbnail_url, ''), category, COALESCE(course_id, ''), COALESCE(lesson_id, ''),
is_premium, status, created_by, created_at, updated_at`

func scanContentVideo(sc scanner) (ContentVideoJSON, error) {
	var v ContentVideoJSON
	err := sc.Scan(&v.ID, &v.Title, &v.Description, &v.Platform, &v.VideoURL, &v.EmbedURL,
		&v.ThumbnailURL, &v.Category, &v.CourseID, &v.LessonID, &v.IsPremium, &v.Status, &v.CreatedBy,
		&v.CreatedAt, &v.UpdatedAt)
	return v, err
}

var ytIDRe = regexp.MustCompile(`(?:v=|youtu\.be/|shorts/|embed/)([\w-]{11})`)

func parseVideoLink(link string) (embedURL, platform, thumb string) {
	link = strings.TrimSpace(link)
	if m := ytIDRe.FindStringSubmatch(link); len(m) > 1 && (strings.Contains(link, "youtube.com") || strings.Contains(link, "youtu.be")) {
		return "https://www.youtube.com/embed/" + m[1], "YouTube", "https://img.youtube.com/vi/" + m[1] + "/0.jpg"
	}
	if strings.Contains(link, "instagram.com") {
		clean := strings.TrimRight(link, "/")
		return clean + "/embed", "Instagram", ""
	}
	return link, "YouTube", ""
}

func (s *Server) handleListContentVideos(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	query := `SELECT ` + contentVideoCols + ` FROM content_videos`
	if au.Role == "student" {
		query += ` WHERE status = 'Active'`
	}
	query += ` ORDER BY created_at DESC`
	rows, err := s.DB.Query(r.Context(), query)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load content videos")
		return
	}
	defer rows.Close()
	list := make([]ContentVideoJSON, 0)
	for rows.Next() {
		v, err := scanContentVideo(rows)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not load content videos")
			return
		}
		list = append(list, v)
	}
	writeJSON(w, http.StatusOK, list)
}

type contentVideoBody struct {
	Title       string `json:"title"`
	Description string `json:"description"`
	VideoURL    string `json:"videoUrl"`
	Category    string `json:"category"`
	CourseID    string `json:"courseId"`
	LessonID    string `json:"lessonId"`
	IsPremium   bool   `json:"isPremium"`
	Status      string `json:"status"`
}

func (s *Server) handleCreateContentVideo(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	var b contentVideoBody
	if err := decodeJSON(r, &b); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if strings.TrimSpace(b.Title) == "" || strings.TrimSpace(b.Description) == "" || strings.TrimSpace(b.VideoURL) == "" || strings.TrimSpace(b.Category) == "" {
		writeMsg(w, http.StatusBadRequest, "Missing required parameters")
		return
	}
	embed, platform, thumb := parseVideoLink(b.VideoURL)
	if b.Status == "" {
		b.Status = "Active"
	}
	v, err := scanContentVideo(s.DB.QueryRow(r.Context(),
		`INSERT INTO content_videos (title, description, platform, video_url, embed_url, thumbnail_url, category,
		 course_id, lesson_id, is_premium, status, created_by)
		 VALUES ($1,$2,$3,$4,$5,NULLIF($6,''),$7,NULLIF($8,''),NULLIF($9,''),$10,$11,$12)
		 RETURNING `+contentVideoCols,
		b.Title, b.Description, platform, b.VideoURL, embed, thumb, b.Category,
		b.CourseID, b.LessonID, b.IsPremium, b.Status, au.Email))
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not create content video")
		return
	}
	writeJSON(w, http.StatusCreated, v)
}

func (s *Server) handleImportContentVideos(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	var body struct {
		Category string `json:"category"`
		Links    []struct {
			URL         string `json:"url"`
			Title       string `json:"title"`
			Description string `json:"description"`
		} `json:"links"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if len(body.Links) == 0 {
		writeMsg(w, http.StatusBadRequest, "Payload must contain a non-empty array of links.")
		return
	}
	if strings.TrimSpace(body.Category) == "" {
		body.Category = "Greetings"
	}
	inserted := make([]ContentVideoJSON, 0, len(body.Links))
	for i, l := range body.Links {
		u := strings.TrimSpace(l.URL)
		if u == "" {
			continue
		}
		title := strings.TrimSpace(l.Title)
		if title == "" {
			title = fmt.Sprintf("Imported Video #%d", i+1)
		}
		desc := strings.TrimSpace(l.Description)
		if desc == "" {
			desc = "Imported learning video."
		}
		embed, platform, thumb := parseVideoLink(u)
		v, err := scanContentVideo(s.DB.QueryRow(r.Context(),
			`INSERT INTO content_videos (title, description, platform, video_url, embed_url, thumbnail_url, category, status, created_by)
			 VALUES ($1,$2,$3,$4,$5,NULLIF($6,''),$7,'Active',$8) RETURNING `+contentVideoCols,
			title, desc, platform, u, embed, thumb, body.Category, au.Email))
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not import videos")
			return
		}
		inserted = append(inserted, v)
	}
	writeJSON(w, http.StatusCreated, map[string]any{"imported": len(inserted), "videos": inserted})
}

func (s *Server) handleUpdateContentVideo(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	id := r.PathValue("id")
	if !isUUID(id) {
		writeMsg(w, http.StatusNotFound, "Video not found")
		return
	}
	var b contentVideoBody
	if err := decodeJSON(r, &b); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	cur, err := scanContentVideo(s.DB.QueryRow(r.Context(), `SELECT `+contentVideoCols+` FROM content_videos WHERE id = $1`, id))
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "Video not found")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not update video")
		return
	}
	if strings.TrimSpace(b.Title) != "" {
		cur.Title = b.Title
	}
	if strings.TrimSpace(b.Description) != "" {
		cur.Description = b.Description
	}
	if strings.TrimSpace(b.VideoURL) != "" && b.VideoURL != cur.VideoURL {
		cur.VideoURL = b.VideoURL
		cur.EmbedURL, cur.Platform, cur.ThumbnailURL = parseVideoLink(b.VideoURL)
	}
	if strings.TrimSpace(b.Category) != "" {
		cur.Category = b.Category
	}
	cur.CourseID = b.CourseID
	cur.LessonID = b.LessonID
	cur.IsPremium = b.IsPremium
	if strings.TrimSpace(b.Status) != "" {
		cur.Status = b.Status
	}
	v, err := scanContentVideo(s.DB.QueryRow(r.Context(),
		`UPDATE content_videos SET title=$1, description=$2, platform=$3, video_url=$4, embed_url=$5,
		 thumbnail_url=NULLIF($6,''), category=$7, course_id=NULLIF($8,''), lesson_id=NULLIF($9,''),
		 is_premium=$10, status=$11, updated_at=now() WHERE id=$12 RETURNING `+contentVideoCols,
		cur.Title, cur.Description, cur.Platform, cur.VideoURL, cur.EmbedURL, cur.ThumbnailURL,
		cur.Category, cur.CourseID, cur.LessonID, cur.IsPremium, cur.Status, id))
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not update video")
		return
	}
	writeJSON(w, http.StatusOK, v)
}

func (s *Server) handleDeleteContentVideo(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	id := r.PathValue("id")
	if !isUUID(id) {
		writeMsg(w, http.StatusNotFound, "Video not found")
		return
	}
	tag, err := s.DB.Exec(r.Context(), `DELETE FROM content_videos WHERE id = $1`, id)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not delete video")
		return
	}
	if tag.RowsAffected() == 0 {
		writeMsg(w, http.StatusNotFound, "Video not found")
		return
	}
	writeMsg(w, http.StatusOK, "Video deleted successfully")
}

/* ============================ Practice Games ============================ */

type GameQuestionJSON struct {
	ID             string    `json:"_id"`
	Level          int       `json:"level"`
	QuestionText   string    `json:"questionText"`
	Options        []string  `json:"options"`
	CorrectAnswer  string    `json:"correctAnswer"`
	HindiChar      string    `json:"hindiChar,omitempty"`
	TamilMeaning   string    `json:"tamilMeaning,omitempty"`
	EnglishMeaning string    `json:"englishMeaning,omitempty"`
	Pronunciation  string    `json:"pronunciation,omitempty"`
	LessonID       string    `json:"lessonId,omitempty"`
	CourseID       string    `json:"courseId,omitempty"`
	IsActive       bool      `json:"isActive"`
	Order          int       `json:"order"`
	Points         int       `json:"points"`
	CreatedAt      time.Time `json:"createdAt"`
	UpdatedAt      time.Time `json:"updatedAt"`
}

const gameQCols = `id::text, level, question_text, options, correct_answer,
COALESCE(hindi_char, ''), COALESCE(tamil_meaning, ''), COALESCE(english_meaning, ''),
COALESCE(pronunciation, ''), COALESCE(lesson_id, ''), COALESCE(course_id, ''),
is_active, "order", points, created_at, updated_at`

func scanGameQ(sc scanner) (GameQuestionJSON, error) {
	var q GameQuestionJSON
	err := sc.Scan(&q.ID, &q.Level, &q.QuestionText, &q.Options, &q.CorrectAnswer,
		&q.HindiChar, &q.TamilMeaning, &q.EnglishMeaning, &q.Pronunciation, &q.LessonID, &q.CourseID,
		&q.IsActive, &q.Order, &q.Points, &q.CreatedAt, &q.UpdatedAt)
	if q.Options == nil {
		q.Options = []string{}
	}
	return q, err
}

func (s *Server) handleGameQuestionsByLevel(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	var level int
	if _, err := fmt.Sscanf(r.PathValue("level"), "%d", &level); err != nil || level < 1 {
		writeMsg(w, http.StatusBadRequest, "Invalid level")
		return
	}
	rows, err := s.DB.Query(r.Context(),
		`SELECT `+gameQCols+` FROM game_questions WHERE level = $1 AND is_active = TRUE ORDER BY random() LIMIT 20`, level)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load questions")
		return
	}
	defer rows.Close()
	list := make([]GameQuestionJSON, 0)
	for rows.Next() {
		q, err := scanGameQ(rows)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not load questions")
			return
		}
		list = append(list, q)
	}
	writeJSON(w, http.StatusOK, list)
}

func (s *Server) handleListGameQuestions(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	query := `SELECT ` + gameQCols + ` FROM game_questions`
	args := []any{}
	if lv := strings.TrimSpace(r.URL.Query().Get("level")); lv != "" {
		var level int
		if _, err := fmt.Sscanf(lv, "%d", &level); err == nil {
			query += ` WHERE level = $1`
			args = append(args, level)
		}
	}
	query += ` ORDER BY level ASC, "order" ASC, created_at ASC`
	rows, err := s.DB.Query(r.Context(), query, args...)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load questions")
		return
	}
	defer rows.Close()
	list := make([]GameQuestionJSON, 0)
	for rows.Next() {
		q, err := scanGameQ(rows)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not load questions")
			return
		}
		list = append(list, q)
	}
	writeJSON(w, http.StatusOK, list)
}

type gameQBody struct {
	Level          int      `json:"level"`
	QuestionText   string   `json:"questionText"`
	Options        []string `json:"options"`
	CorrectAnswer  string   `json:"correctAnswer"`
	HindiChar      string   `json:"hindiChar"`
	TamilMeaning   string   `json:"tamilMeaning"`
	EnglishMeaning string   `json:"englishMeaning"`
	Pronunciation  string   `json:"pronunciation"`
	LessonID       string   `json:"lessonId"`
	CourseID       string   `json:"courseId"`
	IsActive       *bool    `json:"isActive"`
	Order          int      `json:"order"`
	Points         int      `json:"points"`
}

func (s *Server) handleCreateGameQuestion(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	var b gameQBody
	if err := decodeJSON(r, &b); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if strings.TrimSpace(b.QuestionText) == "" || b.CorrectAnswer == "" || len(b.Options) == 0 {
		writeMsg(w, http.StatusBadRequest, "Question text, options and correct answer are required")
		return
	}
	if b.Level < 1 {
		b.Level = 1
	}
	if b.Points <= 0 {
		b.Points = 10
	}
	active := true
	if b.IsActive != nil {
		active = *b.IsActive
	}
	cleanOpts := make([]string, 0, len(b.Options))
	for _, o := range b.Options {
		if strings.TrimSpace(o) != "" {
			cleanOpts = append(cleanOpts, o)
		}
	}
	q, err := scanGameQ(s.DB.QueryRow(r.Context(),
		`INSERT INTO game_questions (level, question_text, options, correct_answer, hindi_char, tamil_meaning,
		 english_meaning, pronunciation, lesson_id, course_id, is_active, "order", points)
		 VALUES ($1,$2,$3,$4,NULLIF($5,''),NULLIF($6,''),NULLIF($7,''),NULLIF($8,''),NULLIF($9,''),NULLIF($10,''),$11,$12,$13)
		 RETURNING `+gameQCols,
		b.Level, b.QuestionText, cleanOpts, b.CorrectAnswer, b.HindiChar, b.TamilMeaning,
		b.EnglishMeaning, b.Pronunciation, b.LessonID, b.CourseID, active, b.Order, b.Points))
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not create question")
		return
	}
	writeJSON(w, http.StatusCreated, q)
}

func (s *Server) handleUpdateGameQuestion(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	id := r.PathValue("id")
	if !isUUID(id) {
		writeMsg(w, http.StatusNotFound, "Question not found")
		return
	}
	var b gameQBody
	if err := decodeJSON(r, &b); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	cur, err := scanGameQ(s.DB.QueryRow(r.Context(), `SELECT `+gameQCols+` FROM game_questions WHERE id = $1`, id))
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "Question not found")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not update question")
		return
	}
	if b.Level > 0 {
		cur.Level = b.Level
	}
	if strings.TrimSpace(b.QuestionText) != "" {
		cur.QuestionText = b.QuestionText
	}
	if len(b.Options) > 0 {
		cur.Options = b.Options
	}
	if b.CorrectAnswer != "" {
		cur.CorrectAnswer = b.CorrectAnswer
	}
	if b.HindiChar != "" {
		cur.HindiChar = b.HindiChar
	}
	if b.TamilMeaning != "" {
		cur.TamilMeaning = b.TamilMeaning
	}
	if b.EnglishMeaning != "" {
		cur.EnglishMeaning = b.EnglishMeaning
	}
	if b.Pronunciation != "" {
		cur.Pronunciation = b.Pronunciation
	}
	if b.LessonID != "" {
		cur.LessonID = b.LessonID
	}
	if b.CourseID != "" {
		cur.CourseID = b.CourseID
	}
	if b.IsActive != nil {
		cur.IsActive = *b.IsActive
	}
	if b.Points > 0 {
		cur.Points = b.Points
	}
	cur.Order = b.Order
	q, err := scanGameQ(s.DB.QueryRow(r.Context(),
		`UPDATE game_questions SET level=$1, question_text=$2, options=$3, correct_answer=$4,
		 hindi_char=NULLIF($5,''), tamil_meaning=NULLIF($6,''), english_meaning=NULLIF($7,''),
		 pronunciation=NULLIF($8,''), lesson_id=NULLIF($9,''), course_id=NULLIF($10,''),
		 is_active=$11, "order"=$12, points=$13, updated_at=now() WHERE id=$14 RETURNING `+gameQCols,
		cur.Level, cur.QuestionText, cur.Options, cur.CorrectAnswer, cur.HindiChar, cur.TamilMeaning,
		cur.EnglishMeaning, cur.Pronunciation, cur.LessonID, cur.CourseID, cur.IsActive, cur.Order, cur.Points, id))
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not update question")
		return
	}
	writeJSON(w, http.StatusOK, q)
}

func (s *Server) handleDeleteGameQuestion(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	id := r.PathValue("id")
	if !isUUID(id) {
		writeMsg(w, http.StatusNotFound, "Question not found")
		return
	}
	tag, err := s.DB.Exec(r.Context(), `DELETE FROM game_questions WHERE id = $1`, id)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not delete question")
		return
	}
	if tag.RowsAffected() == 0 {
		writeMsg(w, http.StatusNotFound, "Question not found")
		return
	}
	writeMsg(w, http.StatusOK, "Question deleted successfully")
}

type GameProgressJSON struct {
	ID           string    `json:"_id"`
	UserID       string    `json:"userId"`
	CourseID     string    `json:"courseId,omitempty"`
	LessonID     string    `json:"lessonId"`
	Level        int       `json:"level"`
	Score        int       `json:"score"`
	MaxScore     int       `json:"maxScore"`
	Completed    bool      `json:"completed"`
	Attempts     int       `json:"attempts"`
	LastPlayedAt time.Time `json:"lastPlayedAt"`
	CreatedAt    time.Time `json:"createdAt"`
	UpdatedAt    time.Time `json:"updatedAt"`
}

const gamePCols = `id::text, user_id::text, COALESCE(course_id, ''), lesson_id, level, score, max_score,
completed, attempts, last_played_at, created_at, updated_at`

func scanGameP(sc scanner) (GameProgressJSON, error) {
	var p GameProgressJSON
	err := sc.Scan(&p.ID, &p.UserID, &p.CourseID, &p.LessonID, &p.Level, &p.Score, &p.MaxScore,
		&p.Completed, &p.Attempts, &p.LastPlayedAt, &p.CreatedAt, &p.UpdatedAt)
	return p, err
}

func (s *Server) handleGameProgress(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	rows, err := s.DB.Query(r.Context(),
		`SELECT `+gamePCols+` FROM game_progress WHERE user_id = $1 ORDER BY level ASC`, au.ID)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load progress")
		return
	}
	defer rows.Close()
	list := make([]GameProgressJSON, 0)
	for rows.Next() {
		p, err := scanGameP(rows)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not load progress")
			return
		}
		list = append(list, p)
	}
	writeJSON(w, http.StatusOK, list)
}

func (s *Server) handleGameProgressLevel(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	var level int
	if _, err := fmt.Sscanf(r.PathValue("level"), "%d", &level); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid level")
		return
	}
	p, err := scanGameP(s.DB.QueryRow(r.Context(),
		`SELECT `+gamePCols+` FROM game_progress WHERE user_id = $1 AND level = $2 LIMIT 1`, au.ID, level))
	if errors.Is(err, pgx.ErrNoRows) {
		writeJSON(w, http.StatusOK, GameProgressJSON{UserID: au.ID, Level: level})
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load progress")
		return
	}
	writeJSON(w, http.StatusOK, p)
}

func (s *Server) handleSaveGameProgress(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	var body struct {
		Level     int    `json:"level"`
		Score     int    `json:"score"`
		Completed bool   `json:"completed"`
		LessonID  string `json:"lessonId"`
		CourseID  string `json:"courseId"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if body.Level < 1 {
		writeMsg(w, http.StatusBadRequest, "Invalid level")
		return
	}
	p, err := scanGameP(s.DB.QueryRow(r.Context(),
		`INSERT INTO game_progress (user_id, course_id, lesson_id, level, score, max_score, completed, attempts, last_played_at)
		 VALUES ($1, NULLIF($2,''), $3, $4, $5, $5, $6, 1, now())
		 ON CONFLICT (user_id, level, lesson_id) DO UPDATE SET
		   score = EXCLUDED.score,
		   max_score = GREATEST(game_progress.max_score, EXCLUDED.score),
		   completed = game_progress.completed OR EXCLUDED.completed,
		   attempts = game_progress.attempts + 1,
		   last_played_at = now(),
		   updated_at = now()
		 RETURNING `+gamePCols,
		au.ID, body.CourseID, body.LessonID, body.Level, body.Score, body.Completed))
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not save progress")
		return
	}
	writeJSON(w, http.StatusOK, p)
}

/* ========================= AI Knowledge & Assistant ========================= */

type AIKnowledgeJSON struct {
	ID             string    `json:"_id"`
	Title          string    `json:"title"`
	HindiText      string    `json:"hindiText"`
	TamilMeaning   string    `json:"tamilMeaning"`
	EnglishMeaning string    `json:"englishMeaning"`
	Pronunciation  string    `json:"pronunciationTamil"`
	Category       string    `json:"category"`
	Explanation    string    `json:"explanation"`
	Examples       []string  `json:"examples"`
	Tags           []string  `json:"tags"`
	Status         string    `json:"status"`
	CreatedBy      string    `json:"createdBy"`
	CreatedAt      time.Time `json:"createdAt"`
	UpdatedAt      time.Time `json:"updatedAt"`
}

const aiKCols = `id::text, title, hindi_text, tamil_meaning, english_meaning, pronunciation_tamil,
category, explanation, examples, tags, status, created_by, created_at, updated_at`

func scanAIK(sc scanner) (AIKnowledgeJSON, error) {
	var k AIKnowledgeJSON
	err := sc.Scan(&k.ID, &k.Title, &k.HindiText, &k.TamilMeaning, &k.EnglishMeaning, &k.Pronunciation,
		&k.Category, &k.Explanation, &k.Examples, &k.Tags, &k.Status, &k.CreatedBy, &k.CreatedAt, &k.UpdatedAt)
	if k.Examples == nil {
		k.Examples = []string{}
	}
	if k.Tags == nil {
		k.Tags = []string{}
	}
	return k, err
}

func (s *Server) handleListAIKnowledge(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	rows, err := s.DB.Query(r.Context(), `SELECT `+aiKCols+` FROM ai_knowledge ORDER BY created_at DESC`)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load AI knowledge")
		return
	}
	defer rows.Close()
	list := make([]AIKnowledgeJSON, 0)
	for rows.Next() {
		k, err := scanAIK(rows)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not load AI knowledge")
			return
		}
		list = append(list, k)
	}
	writeJSON(w, http.StatusOK, list)
}

type aiKBody struct {
	Title           string   `json:"title"`
	HindiText       string   `json:"hindiText"`
	TamilMeaning    string   `json:"tamilMeaning"`
	EnglishMeaning  string   `json:"englishMeaning"`
	Pronunciation   string   `json:"pronunciationTamil"`
	Category        string   `json:"category"`
	Explanation     string   `json:"explanation"`
	Examples        []string `json:"examples"`
	Tags            []string `json:"tags"`
	Status          string   `json:"status"`
}

func (s *Server) handleCreateAIKnowledge(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	var b aiKBody
	if err := decodeJSON(r, &b); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	if strings.TrimSpace(b.Title) == "" || strings.TrimSpace(b.HindiText) == "" || strings.TrimSpace(b.TamilMeaning) == "" || strings.TrimSpace(b.EnglishMeaning) == "" {
		writeMsg(w, http.StatusBadRequest, "Missing required AI training content parameters")
		return
	}
	if b.Examples == nil {
		b.Examples = []string{}
	}
	if b.Tags == nil {
		b.Tags = []string{}
	}
	if b.Status == "" {
		b.Status = "active"
	}
	if b.Category == "" {
		b.Category = "Greetings"
	}
	k, err := scanAIK(s.DB.QueryRow(r.Context(),
		`INSERT INTO ai_knowledge (title, hindi_text, tamil_meaning, english_meaning, pronunciation_tamil, category, explanation, examples, tags, status, created_by)
		 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING `+aiKCols,
		b.Title, b.HindiText, b.TamilMeaning, b.EnglishMeaning, b.Pronunciation, b.Category, b.Explanation, b.Examples, b.Tags, b.Status, au.Email))
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not create AI knowledge")
		return
	}
	writeJSON(w, http.StatusCreated, k)
}

func (s *Server) handleUpdateAIKnowledge(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	id := r.PathValue("id")
	if !isUUID(id) {
		writeMsg(w, http.StatusNotFound, "Content not found")
		return
	}
	var b aiKBody
	if err := decodeJSON(r, &b); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	cur, err := scanAIK(s.DB.QueryRow(r.Context(), `SELECT `+aiKCols+` FROM ai_knowledge WHERE id = $1`, id))
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "Content not found")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not update AI knowledge")
		return
	}
	if b.Title != "" {
		cur.Title = b.Title
	}
	if b.HindiText != "" {
		cur.HindiText = b.HindiText
	}
	if b.TamilMeaning != "" {
		cur.TamilMeaning = b.TamilMeaning
	}
	if b.EnglishMeaning != "" {
		cur.EnglishMeaning = b.EnglishMeaning
	}
	if b.Pronunciation != "" {
		cur.Pronunciation = b.Pronunciation
	}
	if b.Category != "" {
		cur.Category = b.Category
	}
	if b.Explanation != "" {
		cur.Explanation = b.Explanation
	}
	if b.Examples != nil {
		cur.Examples = b.Examples
	}
	if b.Tags != nil {
		cur.Tags = b.Tags
	}
	if b.Status != "" {
		cur.Status = b.Status
	}
	k, err := scanAIK(s.DB.QueryRow(r.Context(),
		`UPDATE ai_knowledge SET title=$1, hindi_text=$2, tamil_meaning=$3, english_meaning=$4,
		 pronunciation_tamil=$5, category=$6, explanation=$7, examples=$8, tags=$9, status=$10, updated_at=now()
		 WHERE id=$11 RETURNING `+aiKCols,
		cur.Title, cur.HindiText, cur.TamilMeaning, cur.EnglishMeaning, cur.Pronunciation, cur.Category,
		cur.Explanation, cur.Examples, cur.Tags, cur.Status, id))
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not update AI knowledge")
		return
	}
	writeJSON(w, http.StatusOK, k)
}

func (s *Server) handleDeleteAIKnowledge(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	id := r.PathValue("id")
	if !isUUID(id) {
		writeMsg(w, http.StatusNotFound, "Content not found")
		return
	}
	tag, err := s.DB.Exec(r.Context(), `DELETE FROM ai_knowledge WHERE id = $1`, id)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not delete AI knowledge")
		return
	}
	if tag.RowsAffected() == 0 {
		writeMsg(w, http.StatusNotFound, "Content not found")
		return
	}
	writeMsg(w, http.StatusOK, "Content deleted successfully")
}

var aiStopWords = map[string]bool{
	"the": true, "what": true, "does": true, "mean": true, "means": true, "meaning": true,
	"how": true, "say": true, "you": true, "your": true, "this": true, "that": true,
	"hindi": true, "please": true, "word": true, "tell": true, "about": true, "and": true,
	"for": true, "with": true, "can": true, "give": true, "explain": true, "sentence": true,
}

func tokenize(s string) []string {
	fields := strings.FieldsFunc(strings.ToLower(s), func(r rune) bool {
		return !(r >= 'a' && r <= 'z') && !(r >= '0' && r <= '9')
	})
	out := make([]string, 0, len(fields))
	for _, f := range fields {
		if len(f) >= 3 && !aiStopWords[f] {
			out = append(out, f)
		}
	}
	return out
}

func (s *Server) handleAIAsk(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	var body struct {
		Prompt string `json:"prompt"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	prompt := strings.TrimSpace(body.Prompt)
	if prompt == "" {
		writeMsg(w, http.StatusBadRequest, "Prompt is required")
		return
	}
	ctx := r.Context()
	if s.Cfg.GeminiAPIKey != "" {
		if text, err := s.askGemini(ctx, prompt); err == nil && strings.TrimSpace(text) != "" {
			writeJSON(w, http.StatusOK, map[string]string{"response": text, "source": "gemini"})
			return
		}
	}

	rows, err := s.DB.Query(ctx, `SELECT `+aiKCols+` FROM ai_knowledge WHERE status = 'active'`)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load AI knowledge")
		return
	}
	defer rows.Close()
	type scored struct {
		item  AIKnowledgeJSON
		score int
	}
	tokens := tokenize(prompt)
	candidates := make([]scored, 0)
	for rows.Next() {
		k, err := scanAIK(rows)
		if err != nil {
			continue
		}
		tagsHay := strings.ToLower(strings.Join(k.Tags, " "))
		titleHay := strings.ToLower(k.Title)
		core := strings.ToLower(k.HindiText + " " + k.EnglishMeaning + " " + k.TamilMeaning)
		explainHay := strings.ToLower(k.Explanation)
		score := 0
		for _, t := range tokens {
			if strings.Contains(tagsHay, t) || strings.Contains(titleHay, t) {
				score += 3
			}
			if strings.Contains(core, t) {
				score += 2
			}
			if strings.Contains(explainHay, t) {
				score += 1
			}
		}
		if len([]rune(prompt)) > 0 && strings.Contains(strings.ToLower(k.HindiText), strings.ToLower(prompt)) {
			score += 5
		}
		if score > 0 {
			candidates = append(candidates, scored{k, score})
		}
	}
	sort.SliceStable(candidates, func(i, j int) bool { return candidates[i].score > candidates[j].score })
	response := ""
	if len(candidates) > 0 {
		k := candidates[0].item
		var sb strings.Builder
		fmt.Fprintf(&sb, "Hindi: %s\nEnglish: %s\nTamil: %s", k.HindiText, k.EnglishMeaning, k.TamilMeaning)
		if k.Pronunciation != "" {
			fmt.Fprintf(&sb, " (%s)", k.Pronunciation)
		}
		if k.Explanation != "" {
			fmt.Fprintf(&sb, "\n\n%s", k.Explanation)
		}
		if len(k.Examples) > 0 {
			fmt.Fprintf(&sb, "\n\nExamples:\n- %s", strings.Join(k.Examples, "\n- "))
		}
		response = sb.String()
	}
	if response == "" {
		response = "Namaste! I am your Hindi assistant. I can explain Hindi words, greetings, grammar and daily sentences from the study notes. Ask me a short question like \"How do I say thank you in Hindi?\" or \"What does paani mean?\"."
	}
	writeJSON(w, http.StatusOK, map[string]string{"response": response, "source": "knowledge-base"})
}

func (s *Server) askGemini(ctx context.Context, prompt string) (string, error) {
	urlStr := "https://generativelanguage.googleapis.com/v1beta/models/" + url.PathEscape(s.Cfg.GeminiModel) + ":generateContent?key=" + url.QueryEscape(s.Cfg.GeminiAPIKey)
	payload := map[string]any{
		"system_instruction": map[string]any{
			"parts": []map[string]string{{"text": "You are a friendly Hindi tutor for English and Tamil speakers. Give short, simple answers with Hindi in Devanagari, pronunciation and meaning."}},
		},
		"contents": []map[string]any{
			{"parts": []map[string]string{{"text": prompt}}},
		},
	}
	raw, _ := json.Marshal(payload)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, urlStr, bytes.NewReader(raw))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := (&http.Client{Timeout: 20 * time.Second}).Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	var out struct {
		Candidates []struct {
			Content struct {
				Parts []struct {
					Text string `json:"text"`
				} `json:"parts"`
			} `json:"content"`
		} `json:"candidates"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&out); err != nil {
		return "", err
	}
	if resp.StatusCode >= 400 || len(out.Candidates) == 0 || len(out.Candidates[0].Content.Parts) == 0 {
		return "", errors.New("gemini request failed")
	}
	return out.Candidates[0].Content.Parts[0].Text, nil
}

/* ============================ Certificates ============================ */

type certJSON struct {
	ID            string         `json:"_id"`
	CertificateID string         `json:"certificateId"`
	StudentID     map[string]any `json:"studentId"`
	CourseID      map[string]any `json:"courseId"`
	Score         float64        `json:"score"`
	Rank          int            `json:"rank"`
	Status        string         `json:"status"`
	IssueDate     time.Time      `json:"issueDate"`
	CreatedAt     time.Time      `json:"createdAt"`
	UpdatedAt     time.Time      `json:"updatedAt"`
}

const certSelect = `SELECT c.id::text, c.certificate_id, c.score, c.rank, c.status, c.created_at, c.updated_at,
 COALESCE(u.id::text, ''), COALESCE(u.name, ''), COALESCE(u.member_id, ''), COALESCE(u.email, ''), COALESCE(u.avatar, ''),
 COALESCE(c.course_id::text, ''), COALESCE(co.title, ''), COALESCE(co.description, ''), COALESCE(co.difficulty, '')
 FROM certificates c
 LEFT JOIN users u ON u.id = c.student_id
 LEFT JOIN courses co ON co.id = c.course_id`

func scanCertRow(sc scanner) (certJSON, error) {
	var c certJSON
	var sID, sName, sMember, sEmail, sAvatar, coID, coTitle, coDesc, coDiff string
	err := sc.Scan(&c.ID, &c.CertificateID, &c.Score, &c.Rank, &c.Status, &c.CreatedAt, &c.UpdatedAt,
		&sID, &sName, &sMember, &sEmail, &sAvatar, &coID, &coTitle, &coDesc, &coDiff)
	c.StudentID = map[string]any{"_id": sID, "name": sName, "memberId": sMember, "email": sEmail, "avatar": sAvatar}
	c.CourseID = map[string]any{"_id": coID, "title": coTitle, "description": coDesc, "difficulty": coDiff}
	c.IssueDate = c.CreatedAt
	return c, err
}

func (s *Server) fetchCertificate(r *http.Request, where string, args ...any) (certJSON, error) {
	row := s.DB.QueryRow(r.Context(), certSelect+" "+where+" LIMIT 1", args...)
	return scanCertRow(row)
}

func (s *Server) handleIssueCertificate(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	var body struct {
		CourseID string `json:"courseId"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	courseID := strings.TrimSpace(body.CourseID)
	if !isUUID(courseID) {
		writeMsg(w, http.StatusBadRequest, "courseId is required")
		return
	}
	ctx := r.Context()
	// Return the existing certificate if it was already issued.
	if cert, err := s.fetchCertificate(r, `WHERE c.student_id = $1 AND c.course_id = $2`, au.ID, courseID); err == nil {
		writeJSON(w, http.StatusOK, cert)
		return
	}
	var title string
	err := s.DB.QueryRow(ctx, `SELECT title FROM courses WHERE id = $1`, courseID).Scan(&title)
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "Course not found")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load course")
		return
	}
	var lessons int
	_ = s.DB.QueryRow(ctx, `SELECT count(*) FROM lessons WHERE course_id = $1`, courseID).Scan(&lessons)
	if lessons == 0 {
		writeMsg(w, http.StatusBadRequest, "Course has no lessons")
		return
	}
	var completed int
	var avg float64
	err = s.DB.QueryRow(ctx,
		`SELECT count(*) FILTER (WHERE completed = TRUE), COALESCE(avg(quiz_score) FILTER (WHERE completed = TRUE), 0)
		 FROM lesson_progress WHERE student_id = $1 AND course_id = $2`, au.ID, courseID).Scan(&completed, &avg)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load progress")
		return
	}
	if completed < lessons {
		writeMsg(w, http.StatusBadRequest, fmt.Sprintf("You must complete all lessons to generate a certificate (%d/%d done)", completed, lessons))
		return
	}
	if avg < 50 {
		writeMsg(w, http.StatusBadRequest, fmt.Sprintf("Your average quiz score (%.0f%%) is below the passing score of 50%%", avg))
		return
	}
	var rank int
	_ = s.DB.QueryRow(ctx, `SELECT count(*) + 1 FROM certificates WHERE course_id = $1`, courseID).Scan(&rank)
	certID := "QHL-CERT-" + strings.ToUpper(randHex(3))
	var newID string
	err = s.DB.QueryRow(ctx,
		`INSERT INTO certificates (certificate_id, student_id, course_id, score, rank, status)
		 VALUES ($1,$2,$3,$4,$5,'active') RETURNING id::text`, certID, au.ID, courseID, avg, rank).Scan(&newID)
	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			if cert, e := s.fetchCertificate(r, `WHERE c.student_id = $1 AND c.course_id = $2`, au.ID, courseID); e == nil {
				writeJSON(w, http.StatusOK, cert)
				return
			}
		}
		writeMsg(w, http.StatusInternalServerError, "Could not generate certificate")
		return
	}
	// Notify the student.
	_, _ = s.DB.Exec(ctx, `INSERT INTO notifications (title, message, user_id) VALUES ($1,$2,$3)`,
		"Certificate issued", "Your certificate for "+title+" is ready.", au.ID)
	cert, err := s.fetchCertificate(r, `WHERE c.id = $1`, newID)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load certificate")
		return
	}
	writeJSON(w, http.StatusCreated, cert)
}

func (s *Server) handleVerifyCertificate(w http.ResponseWriter, r *http.Request) {
	certID := strings.TrimSpace(r.PathValue("certificateId"))
	if certID == "" {
		writeMsg(w, http.StatusBadRequest, "certificateId is required")
		return
	}
	cert, err := s.fetchCertificate(r, `WHERE c.certificate_id = $1`, certID)
	if errors.Is(err, pgx.ErrNoRows) {
		writeMsg(w, http.StatusNotFound, "Certificate not found or invalid")
		return
	}
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not verify certificate")
		return
	}
	writeJSON(w, http.StatusOK, cert)
}

func (s *Server) handleMyCertificates(w http.ResponseWriter, r *http.Request, au *AuthUser) {
	rows, err := s.DB.Query(r.Context(), certSelect+` WHERE c.student_id = $1 ORDER BY c.created_at DESC`, au.ID)
	if err != nil {
		writeMsg(w, http.StatusInternalServerError, "Could not load certificates")
		return
	}
	defer rows.Close()
	list := make([]certJSON, 0)
	for rows.Next() {
		c, err := scanCertRow(rows)
		if err != nil {
			writeMsg(w, http.StatusInternalServerError, "Could not load certificates")
			return
		}
		list = append(list, c)
	}
	writeJSON(w, http.StatusOK, list)
}
