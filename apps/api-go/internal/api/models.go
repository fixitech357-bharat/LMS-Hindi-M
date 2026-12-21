package api

import (
	"encoding/json"
	"time"
)

type UserJSON struct {
	ID                    string     `json:"_id"`
	IDAlias               string     `json:"id"`
	Name                  string     `json:"name"`
	Email                 string     `json:"email"`
	Role                  string     `json:"role"`
	Status                string     `json:"status"`
	Subscription          string     `json:"subscription"`
	UserIDCode            string     `json:"userIdCode,omitempty"`
	MemberID              string     `json:"memberId,omitempty"`
	MemberSince           *time.Time `json:"memberSince,omitempty"`
	Avatar                string     `json:"avatar,omitempty"`
	Bio                   string     `json:"bio,omitempty"`
	Phone                 string     `json:"phone,omitempty"`
	AuthProvider          string     `json:"authProvider"`
	GoogleID              string     `json:"googleId,omitempty"`
	LearningStreak        int        `json:"learningStreak"`
	TotalCompletedLessons int        `json:"totalCompletedLessons"`
	AttendancePercentage  float64    `json:"attendancePercentage"`
	CompletedLessons      []string   `json:"completedLessons"`
	CreatedAt             time.Time  `json:"createdAt"`
	UpdatedAt             time.Time  `json:"updatedAt"`
}

const userCols = `id::text, name, email, role, status, subscription,
COALESCE(user_id_code, ''), COALESCE(member_id, ''), member_since,
COALESCE(avatar, ''), COALESCE(bio, ''), COALESCE(phone, ''),
COALESCE(auth_provider, 'local'), COALESCE(google_id, ''),
learning_streak, total_completed_lessons, attendance_percentage,
created_at, updated_at`

func userDest(u *UserJSON) []any {
	return []any{
		&u.ID, &u.Name, &u.Email, &u.Role, &u.Status, &u.Subscription,
		&u.UserIDCode, &u.MemberID, &u.MemberSince, &u.Avatar, &u.Bio, &u.Phone,
		&u.AuthProvider, &u.GoogleID, &u.LearningStreak, &u.TotalCompletedLessons,
		&u.AttendancePercentage, &u.CreatedAt, &u.UpdatedAt,
	}
}

func finishUser(u *UserJSON) {
	u.IDAlias = u.ID
	u.CompletedLessons = []string{}
}

type CourseJSON struct {
	ID          string    `json:"_id"`
	Title       string    `json:"title"`
	Description string    `json:"description"`
	Thumbnail   string    `json:"thumbnail"`
	PreviewVideo string   `json:"previewVideo,omitempty"`
	Language    string    `json:"language"`
	Difficulty  string    `json:"difficulty"`
	Price       int       `json:"price"`
	Duration    string    `json:"duration"`
	Plan        string    `json:"plan,omitempty"`
	TutorID     string    `json:"tutorId,omitempty"`
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`
}

const courseCols = `id::text, title, description, thumbnail, COALESCE(preview_video, ''),
language, difficulty, price, duration, COALESCE(plan, ''), COALESCE(tutor_id::text, ''),
created_at, updated_at`

func courseDest(c *CourseJSON) []any {
	return []any{
		&c.ID, &c.Title, &c.Description, &c.Thumbnail, &c.PreviewVideo,
		&c.Language, &c.Difficulty, &c.Price, &c.Duration, &c.Plan, &c.TutorID,
		&c.CreatedAt, &c.UpdatedAt,
	}
}

type LessonJSON struct {
	ID           string    `json:"_id"`
	CourseID     string    `json:"courseId"`
	Title        string    `json:"title"`
	Description  string    `json:"description"`
	YoutubeURL   string    `json:"youtubeUrl"`
	InstagramURL string    `json:"instagramUrl,omitempty"`
	ThumbnailURL string    `json:"thumbnailUrl,omitempty"`
	IsPremium    bool      `json:"isPremium"`
	Order        int       `json:"order"`
	BookContent  json.RawMessage `json:"bookContent,omitempty"`
	CreatedAt    time.Time `json:"createdAt"`
	UpdatedAt    time.Time `json:"updatedAt"`
}

const lessonCols = `id::text, course_id::text, title, description, youtube_url,
COALESCE(instagram_url, ''), COALESCE(thumbnail_url, ''), is_premium, "order",
COALESCE(book_content, 'null'::jsonb), created_at, updated_at`

func lessonDest(l *LessonJSON) []any {
	return []any{
		&l.ID, &l.CourseID, &l.Title, &l.Description, &l.YoutubeURL,
		&l.InstagramURL, &l.ThumbnailURL, &l.IsPremium, &l.Order,
		&l.BookContent, &l.CreatedAt, &l.UpdatedAt,
	}
}

type ProgressJSON struct {
	ID             string     `json:"_id"`
	StudentID      string     `json:"studentId"`
	CourseID       string     `json:"courseId"`
	LessonID       string     `json:"lessonId"`
	WatchPercentage float64   `json:"watchPercentage"`
	PdfOpened      bool       `json:"pdfOpened"`
	QuizScore      float64    `json:"quizScore"`
	Completed      bool       `json:"completed"`
	CompletionDate *time.Time `json:"completionDate,omitempty"`
	StartedAt      time.Time  `json:"startedAt"`
	LastViewed     time.Time  `json:"lastViewed"`
	LastWatchTime  float64    `json:"lastWatchTime"`
	Duration       float64    `json:"duration"`
	CreatedAt      time.Time  `json:"createdAt"`
	UpdatedAt      time.Time  `json:"updatedAt"`
}

const progressCols = `id::text, student_id::text, course_id::text, lesson_id,
watch_percentage, pdf_opened, quiz_score, completed, completion_date,
started_at, last_viewed, last_watch_time, duration, created_at, updated_at`

func progressDest(p *ProgressJSON) []any {
	return []any{
		&p.ID, &p.StudentID, &p.CourseID, &p.LessonID,
		&p.WatchPercentage, &p.PdfOpened, &p.QuizScore, &p.Completed, &p.CompletionDate,
		&p.StartedAt, &p.LastViewed, &p.LastWatchTime, &p.Duration, &p.CreatedAt, &p.UpdatedAt,
	}
}

type PaymentJSON struct {
	ID                string     `json:"_id"`
	UserID            string     `json:"userId"`
	PlanID            string     `json:"planId,omitempty"`
	PlanName          string     `json:"planName"`
	Amount            int        `json:"amount"`
	Currency          string     `json:"currency"`
	RazorpayOrderID   string     `json:"razorpayOrderId"`
	RazorpayPaymentID string     `json:"razorpayPaymentId,omitempty"`
	RazorpaySignature string     `json:"razorpaySignature,omitempty"`
	Status            string     `json:"status"`
	PaymentMethod     string     `json:"paymentMethod,omitempty"`
	ProofURL          string     `json:"proofUrl,omitempty"`
	ProofStatus       string     `json:"proofStatus,omitempty"`
	PaymentReference  string     `json:"paymentReference,omitempty"`
	ReviewNote        string     `json:"reviewNote,omitempty"`
	PaidAt            *time.Time `json:"paidAt,omitempty"`
	CreatedAt         time.Time  `json:"createdAt"`
	UpdatedAt         time.Time  `json:"updatedAt"`
}

const paymentCols = `id::text, user_id::text, COALESCE(plan_id, ''), plan_name, amount,
currency, razorpay_order_id, COALESCE(razorpay_payment_id, ''), COALESCE(razorpay_signature, ''),
status, COALESCE(payment_method, ''), COALESCE(proof_url, ''), COALESCE(proof_status, ''),
COALESCE(payment_reference, ''), COALESCE(review_note, ''), paid_at, created_at, updated_at`

func paymentDest(p *PaymentJSON) []any {
	return []any{
		&p.ID, &p.UserID, &p.PlanID, &p.PlanName, &p.Amount, &p.Currency,
		&p.RazorpayOrderID, &p.RazorpayPaymentID, &p.RazorpaySignature, &p.Status,
		&p.PaymentMethod, &p.ProofURL, &p.ProofStatus, &p.PaymentReference,
		&p.ReviewNote, &p.PaidAt, &p.CreatedAt, &p.UpdatedAt,
	}
}

type SubscriptionJSON struct {
	ID        string    `json:"_id"`
	UserID    string    `json:"userId"`
	PlanName  string    `json:"planName"`
	Status    string    `json:"status"`
	StartDate time.Time `json:"startDate"`
	EndDate   time.Time `json:"endDate"`
	PaymentID string    `json:"paymentId,omitempty"`
	Features  []string  `json:"features"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

const subscriptionCols = `id::text, user_id::text, plan_name, status, start_date,
end_date, COALESCE(payment_id, ''), features, created_at, updated_at`

func subscriptionDest(s *SubscriptionJSON) []any {
	return []any{
		&s.ID, &s.UserID, &s.PlanName, &s.Status, &s.StartDate,
		&s.EndDate, &s.PaymentID, &s.Features, &s.CreatedAt, &s.UpdatedAt,
	}
}

type NotificationJSON struct {
	ID        string    `json:"_id"`
	Title     string    `json:"title"`
	Message   string    `json:"message"`
	Read      bool      `json:"read"`
	UserID    string    `json:"userId"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

type LiveSessionJSON struct {
	ID              string    `json:"_id"`
	IDAlias         string    `json:"id"`
	Title           string    `json:"title"`
	Description     string    `json:"description"`
	TutorID         string    `json:"tutorId,omitempty"`
	TutorName       string    `json:"tutorName"`
	StartTime       time.Time `json:"startTime"`
	DurationMinutes int       `json:"durationMinutes"`
	MeetingLink     string    `json:"meetingLink"`
	RoomName        string    `json:"roomName"`
	Status          string    `json:"status"`
	CreatedAt       time.Time `json:"createdAt"`
	UpdatedAt       time.Time `json:"updatedAt"`
}

type AttendanceJSON struct {
	ID              string    `json:"_id"`
	UserID          any       `json:"userId"`
	Type            string    `json:"type"`
	Status          string    `json:"status"`
	LessonID        string    `json:"lessonId,omitempty"`
	CourseID        string    `json:"courseId,omitempty"`
	DurationMinutes int       `json:"durationMinutes"`
	Note            string    `json:"note,omitempty"`
	Date            time.Time `json:"date"`
	CreatedAt       time.Time `json:"createdAt"`
}
