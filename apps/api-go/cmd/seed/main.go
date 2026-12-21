package main

import (
	"context"
	"fmt"
	"log"
	"regexp"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/quickhindi/api-go/internal/config"
	"github.com/quickhindi/api-go/internal/db"
	"github.com/quickhindi/api-go/internal/plans"
	"golang.org/x/crypto/bcrypt"
)

type lessonSeed struct {
	Title       string
	Description string
	YoutubeURL  string
}

type courseSeed struct {
	Plan        string
	Title       string
	Description string
	Thumbnail   string
	Duration    string
	Difficulty  string
	Lessons     []lessonSeed
}

var ytRe = regexp.MustCompile(`(?:v=|youtu\.be/|embed/)([\w-]{11})`)

func youtubeID(url string) string {
	m := ytRe.FindStringSubmatch(url)
	if len(m) < 2 {
		return ""
	}
	return m[1]
}

func main() {
	cfg := config.Load()
	ctx, cancel := context.WithTimeout(context.Background(), 90*time.Second)
	defer cancel()

	pool, err := db.Open(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("database error: %v", err)
	}
	defer pool.Close()
	if err := db.Migrate(ctx, pool); err != nil {
		log.Fatalf("migration error: %v", err)
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		log.Fatalf("begin tx: %v", err)
	}
	defer tx.Rollback(ctx)

	if _, err := tx.Exec(ctx, `TRUNCATE TABLE tutor_applications, certificates, ai_knowledge, game_progress, game_questions,
		content_videos, chat_messages, tasks, notes, attendance, live_sessions, notifications, subscriptions, payments,
		lesson_progress, lessons, courses, otps, counters, users RESTART IDENTITY CASCADE`); err != nil {
		log.Fatalf("truncate: %v", err)
	}

	hash, err := bcrypt.GenerateFromPassword([]byte("password123"), bcrypt.DefaultCost)
	if err != nil {
		log.Fatalf("bcrypt: %v", err)
	}
	hashStr := string(hash)
	now := time.Now()

	insertUser := func(name, email, role, subscription, code string, seq int) (string, string) {
		memberID := fmt.Sprintf("QHL-%d-%06d", now.Year(), seq)
		var id string
		err := tx.QueryRow(ctx,
			`INSERT INTO users (name, email, role, password_hash, status, subscription, user_id_code, member_id, member_since, created_at, updated_at)
			 VALUES ($1, $2, $3, $4, 'active', $5, $6, $7, $8, $8, $8) RETURNING id::text`,
			name, email, role, hashStr, subscription, code, memberID, now).Scan(&id)
		if err != nil {
			log.Fatalf("insert user %s: %v", email, err)
		}
		return id, memberID
	}

	var seq int
	// 1 Super Admin
	seq++
	superAdminID, _ := insertUser("Super Admin", "superadmin@quickhindi.com", "superadmin", "Personal Guidance", fmt.Sprintf("QHL-SAD-%d-0001", now.Year()), seq)

	// 2 Admins
	adminIDs := make([]string, 0, 2)
	for i := 1; i <= 2; i++ {
		seq++
		id, _ := insertUser(fmt.Sprintf("Admin Veera %d", i), fmt.Sprintf("admin%d@quickhindi.com", i), "admin", "Personal Guidance",
			fmt.Sprintf("QHL-ADM-%d-%04d", now.Year(), i), seq)
		adminIDs = append(adminIDs, id)
	}
	_ = adminIDs

	// 5 Tutors
	tutorIDs := make([]string, 0, 5)
	tutorNames := make([]string, 0, 5)
	for i := 1; i <= 5; i++ {
		seq++
		name := fmt.Sprintf("Tutor Ramesh %d", i)
		id, _ := insertUser(name, fmt.Sprintf("tutor%d@quickhindi.com", i), "tutor", "Personal Guidance",
			fmt.Sprintf("QHL-TUT-%d-%04d", now.Year(), i), seq)
		tutorIDs = append(tutorIDs, id)
		tutorNames = append(tutorNames, name)
	}

	// 25 Students. Even-numbered students have a paid plan (cycling through the 4 plans).
	studentIDs := make([]string, 0, 25)
	studentNames := make([]string, 0, 25)
	studentPlans := make([]string, 0, 25)
	studentMemberIDs := make([]string, 0, 25)
	paidNames := plans.PaidNames()
	for i := 1; i <= 25; i++ {
		seq++
		sub := "Free"
		if i%2 == 0 {
			sub = paidNames[((i/2)-1)%len(paidNames)]
		}
		name := fmt.Sprintf("Student Aarav %d", i)
		id, memberID := insertUser(name, fmt.Sprintf("student%d@quickhindi.com", i), "student", sub,
			fmt.Sprintf("QHL-STU-%d-%04d", now.Year(), i), seq)
		studentIDs = append(studentIDs, id)
		studentNames = append(studentNames, name)
		studentPlans = append(studentPlans, sub)
		studentMemberIDs = append(studentMemberIDs, memberID)
	}

	// 4 Plan-based courses, 4 real video lessons each.
	courseSeeds := []courseSeed{
		{
			Plan:        "Quick Start",
			Title:       "Quick Start: Hindi Basics for Beginners",
			Description: "Start from zero. Learn Devanagari letters, everyday words, polite phrases and your first Hindi sentences with short video lessons and quick tests.",
			Thumbnail:   "/courses/quick-start.jpg",
			Duration:    "4 Weeks",
			Difficulty:  "Beginner",
			Lessons: []lessonSeed{
				{"Hindi Alphabet: Vowels and Consonants", "Learn स्वर (vowels) and व्यंजन (consonants) with clear sounds and examples.", "https://www.youtube.com/watch?v=Zv55AD9yZKc"},
				{"Family Words in Hindi", "Name family members in Hindi and use them in simple sentences.", "https://www.youtube.com/watch?v=8qSCse2HBRs"},
				{"Polite Words: Please and Thank You", "Use कृपया and धन्यवाद to speak politely every day.", "https://www.youtube.com/watch?v=2dppgrUYOVk"},
				{"Greetings: How Are You?", "Ask and answer आप कैसे हैं? in a natural conversation.", "https://www.youtube.com/watch?v=CYNSBSSnQo8"},
			},
		},
		{
			Plan:        "Kids Hindi",
			Title:       "Kids Hindi: Fun Hindi for Children",
			Description: "A playful Hindi course for children. Sing the alphabet, learn colours and animals, and repeat simple words with fun pictures.",
			Thumbnail:   "/courses/kids-hindi.jpg",
			Duration:    "4 Weeks",
			Difficulty:  "Beginner",
			Lessons: []lessonSeed{
				{"Hindi Alphabet Song", "Sing अ से अनार and learn the Hindi letters with music.", "https://www.youtube.com/watch?v=4nHsq4NnRaY"},
				{"Varnamala with Pictures", "Learn each Hindi letter with a colourful picture word.", "https://www.youtube.com/watch?v=oXTxKM6ZkDY"},
				{"Colours in Hindi", "Learn रंगों के नाम (colour names) with bright examples.", "https://www.youtube.com/watch?v=G0-cNXBjyK8"},
				{"Animals in Hindi", "Learn जानवरों के नाम (animal names) with pictures and sounds.", "https://www.youtube.com/watch?v=s0U5kcttA4M"},
			},
		},
		{
			Plan:        "Speak & Practice",
			Title:       "Speak & Practice: Guided Speaking Practice",
			Description: "Speak Hindi with confidence. Practice live conversations, introductions, phone Hindi and daily dialogues step by step.",
			Thumbnail:   "/courses/speak-practice.jpg",
			Duration:    "6 Weeks",
			Difficulty:  "Intermediate",
			Lessons: []lessonSeed{
				{"Introduce Yourself in Hindi", "Say your name, where you live and what you do with confidence.", "https://www.youtube.com/watch?v=WkgdcOSsbCc"},
				{"Hindi Manners and Polite Phrases", "Use polite words that native speakers use every day.", "https://www.youtube.com/watch?v=5cBchfv42Z0"},
				{"Phone Hindi: Make a Call", "Make and answer phone calls in simple, clear Hindi.", "https://www.youtube.com/watch?v=6cYga3WImTU"},
				{"20 Minutes of Conversation Practice", "Listen and repeat real Hindi conversations on daily topics.", "https://www.youtube.com/watch?v=lsOUAfUHgMA"},
			},
		},
		{
			Plan:        "Personal Guidance",
			Title:       "Personal Guidance: One-to-One Coaching",
			Description: "Get one-to-one guidance for your goals. Personal speaking correction, custom tasks and a learning plan made for you.",
			Thumbnail:   "/courses/personal-guidance.jpg",
			Duration:    "8 Weeks",
			Difficulty:  "Advanced",
			Lessons: []lessonSeed{
				{"Learn Hindi Through English: Lesson 1", "Introduce yourself and describe your mood and work in Hindi.", "https://www.youtube.com/watch?v=AHFBK0YDk3s"},
				{"49 Basic Hindi Phrases for Every Situation", "Master useful phrases for travel, work and daily life.", "https://www.youtube.com/watch?v=1DHoLOKDouI"},
				{"Greetings and Social Hindi", "Greet people correctly in formal and informal situations.", "https://www.youtube.com/watch?v=zQlQWjr8VxA"},
				{"Speak Hindi Fluently: Guided Practice", "Practice longer answers and build speaking fluency with feedback.", "https://www.youtube.com/watch?v=RtBp9zdvYbE"},
			},
		},
	}

	for i, cs := range courseSeeds {
		planDef := plans.Find(cs.Plan)
		if planDef == nil {
			log.Fatalf("unknown plan in seed: %s", cs.Plan)
		}
		var courseID string
		err := tx.QueryRow(ctx,
			`INSERT INTO courses (title, description, thumbnail, language, difficulty, price, duration, plan, tutor_id, created_at, updated_at)
			 VALUES ($1, $2, $3, 'Hindi', $4, $5, $6, $7, $8, $9, $9) RETURNING id::text`,
			cs.Title, cs.Description, cs.Thumbnail, cs.Difficulty, planDef.Price, cs.Duration, cs.Plan, tutorIDs[i%len(tutorIDs)], now).Scan(&courseID)
		if err != nil {
			log.Fatalf("insert course %s: %v", cs.Title, err)
		}
		for j, l := range cs.Lessons {
			thumb := ""
			if yt := youtubeID(l.YoutubeURL); yt != "" {
				thumb = fmt.Sprintf("https://img.youtube.com/vi/%s/hqdefault.jpg", yt)
			}
			if _, err := tx.Exec(ctx,
				`INSERT INTO lessons (course_id, title, description, youtube_url, thumbnail_url, is_premium, "order", created_at, updated_at)
				 VALUES ($1, $2, $3, $4, NULLIF($5, ''), $6, $7, $8, $8)`,
				courseID, l.Title, l.Description, l.YoutubeURL, thumb, j > 0, j+1, now); err != nil {
				log.Fatalf("insert lesson %s: %v", l.Title, err)
			}
		}
	}

	// Hindi Through Tamil interactive book course.
	seedBookCourse(ctx, tx, tutorIDs[0], now)

	// One paid payment + active subscription per paid student. Plan, price and features match the catalog.
	paidPayments := 0
	for idx := range studentIDs {
		i := idx + 1
		planName := studentPlans[idx]
		if planName == "Free" {
			continue
		}
		planDef := plans.Find(planName)
		if planDef == nil {
			log.Fatalf("unknown plan %s", planName)
		}
		paidAt := now.Add(-time.Duration(i) * 24 * time.Hour)
		var paymentID string
		err := tx.QueryRow(ctx,
			`INSERT INTO payments (user_id, plan_id, plan_name, amount, currency, razorpay_order_id, razorpay_payment_id,
			 status, payment_method, paid_at, created_at, updated_at)
			 VALUES ($1, $2, $3, $4, 'INR', $5, $6, 'paid', 'card', $7, $7, $7) RETURNING id::text`,
			studentIDs[idx], planDef.ID, planDef.Name, planDef.Price,
			fmt.Sprintf("order_seed_student%d", i), fmt.Sprintf("pay_seed_student%d", i), paidAt).Scan(&paymentID)
		if err != nil {
			log.Fatalf("insert payment for student %d: %v", i, err)
		}
		if _, err := tx.Exec(ctx,
			`INSERT INTO subscriptions (user_id, plan_name, status, start_date, end_date, payment_id, features, created_at, updated_at)
			 VALUES ($1, $2, 'active', $3, $4, $5, $6, $3, $3)`,
			studentIDs[idx], planDef.Name, paidAt, paidAt.AddDate(0, 0, 30), paymentID, planDef.Features); err != nil {
			log.Fatalf("insert subscription for student %d: %v", i, err)
		}
		paidPayments++
	}

	// One welcome notification per user.
	for idx := range studentIDs {
		if _, err := tx.Exec(ctx,
			`INSERT INTO notifications (title, message, read, user_id, created_at, updated_at)
			 VALUES ($1, $2, FALSE, $3, $4, $4)`,
			"Welcome to Quick Hindi LMS",
			fmt.Sprintf("Your account is active. Current plan: %s. Member ID: %s.", studentPlans[idx], studentMemberIDs[idx]),
			studentIDs[idx], now); err != nil {
			log.Fatalf("insert notification: %v", err)
		}
	}
	_, _ = tx.Exec(ctx,
		`INSERT INTO notifications (title, message, read, user_id, created_at, updated_at)
		 VALUES ('Welcome to Quick Hindi LMS', 'Admin workspace is ready.', FALSE, $1, $2, $2)`, superAdminID, now)

	// Upcoming live sessions hosted by tutors (Jitsi rooms used by the app).
	sessions := []struct {
		Title       string
		Description string
	}{
		{"Live Speaking Practice: Introduce Yourself", "Practice your Hindi introduction with a tutor and other learners."},
		{"Live Speaking Practice: Phone Hindi", "Make and answer phone calls in simple Hindi."},
		{"Live Speaking Practice: Daily Conversations", "Guided conversation practice for everyday situations."},
		{"Live Speaking Practice: Open Doubt Session", "Bring your questions and get speaking correction."},
	}
	for i, sess := range sessions {
		room := fmt.Sprintf("QuickHindiLiveRoom-%d", i+1)
		start := now.Add(time.Duration(i+1) * 24 * time.Hour)
		if _, err := tx.Exec(ctx,
			`INSERT INTO live_sessions (title, description, tutor_id, tutor_name, start_time, duration_minutes, meeting_link, room_name, status, created_at, updated_at)
			 VALUES ($1, $2, $3, $4, $5, 45, $6, $7, 'scheduled', $8, $8)`,
			sess.Title, sess.Description, tutorIDs[i%len(tutorIDs)], tutorNames[i%len(tutorNames)], start,
			"https://meet.jit.si/"+room, room, now); err != nil {
			log.Fatalf("insert live session: %v", err)
		}
	}

	// Original study notes, practice game questions, AI knowledge, and content videos.
	seedLearning(ctx, tx, now)

	// Continue member IDs after the seeded users.
	if _, err := tx.Exec(ctx,
		`INSERT INTO counters (key, seq) VALUES ($1, $2)
		 ON CONFLICT (key) DO UPDATE SET seq = EXCLUDED.seq`, "memberId_"+cfg.AppPrefix, seq); err != nil {
		log.Fatalf("update counter: %v", err)
	}

	if err := tx.Commit(ctx); err != nil {
		log.Fatalf("commit: %v", err)
	}

	count := func(table string) int {
		var n int
		if err := pool.QueryRow(ctx, "SELECT count(*) FROM "+table).Scan(&n); err != nil && err != pgx.ErrNoRows {
			log.Fatalf("count %s: %v", table, err)
		}
		return n
	}
	fmt.Println("Seed complete:")
	fmt.Printf("  users:         %d (1 superadmin, 2 admins, 5 tutors, 25 students)\n", count("users"))
	fmt.Printf("  courses:       %d\n", count("courses"))
	fmt.Printf("  lessons:       %d\n", count("lessons"))
	fmt.Printf("  payments:      %d paid\n", paidPayments)
	fmt.Printf("  subscriptions: %d active\n", count("subscriptions"))
	fmt.Printf("  notifications: %d\n", count("notifications"))
	fmt.Printf("  live_sessions: %d\n", count("live_sessions"))
	fmt.Printf("  notes:         %d\n", count("notes"))
	fmt.Printf("  game_q:        %d\n", count("game_questions"))
	fmt.Printf("  ai_knowledge:  %d\n", count("ai_knowledge"))
	fmt.Printf("  videos:        %d\n", count("content_videos"))
	fmt.Println("All seeded users use password: password123")
}
