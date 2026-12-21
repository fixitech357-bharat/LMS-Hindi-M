package main

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"time"

	"github.com/jackc/pgx/v5"
)

type bookLessonSeed struct {
	Key   string
	Title string
	Desc  string
}

// Hindi Through Tamil book course. Detailed section content lives in the web app
// and is selected by the key stored in lessons.book_content.
var bookSections = []bookLessonSeed{
	{"01-vowels", "எழுத்து பயிற்சி – Hindi Vowels (स्वर)", "Learn all Hindi vowels with Tamil sounds and example words."},
	{"02-matras", "मात्रा – Matras and Barakhadi", "Learn vowel signs, barakhadi and joined letters."},
	{"03-consonants", "व्यंजन – Hindi Consonants", "Learn all Hindi consonants grouped by mouth position."},
	{"04-easy-words", "सुलभ शब्द – Easy Everyday Words", "Common daily words: home, family, school and nature."},
	{"05-numbers", "संख्याएँ – Numbers (எண்கள்)", "Hindi numbers from 1 to 100 with Tamil pronunciation."},
	{"06-time", "दिन, महीने और समय – Days, Months & Time", "Weekdays, months, seasons and time words."},
	{"07-relations", "उறவினர்கள் – Family & Relations", "Names of family members and relatives in Hindi."},
	{"08-people", "लोग और पेशे – People & Professions", "Common jobs and people around us."},
	{"09-food", "खाना, फल और सब्जियाँ – Food, Fruits & Vegetables", "Food items, fruits and vegetables."},
	{"10-animals", "जानवर, पक्षी और कीड़े – Animals, Birds & Insects", "Animals, birds, insects and animal sounds."},
	{"11-home", "घर का सामान – Home, Kitchen & Daily Items", "Household, kitchen and school bag items."},
	{"12-body-health", "शरीर के अंग और बीमारियाँ – Body & Health", "Body parts, common illnesses and medicine words."},
	{"13-places-india", "दिशाएँ, स्थान और भारत – Directions, Places & India", "Directions, famous places and Indian states with capitals."},
	{"14-cases", "व्याकरण: कारक – Noun Cases", "The 8 Hindi cases with राम, लड़का and किताब examples."},
	{"15-verbs", "व्याकरण: क्रिया और काल – Verbs & Tenses", "Pronouns, tenses and common verb forms."},
	{"16-sentences", "रोज़मर्रा के वाक्य – Everyday Sentences", "Useful Hindi sentences with Tamil sound and meaning."},
	{"17-practice", "अभ्यास – Practice Exercises", "Fill in the blanks, match and make sentences."},
	{"18-proverbs", "பழமொழிகள் – Hindi Proverbs", "Common Hindi proverbs with Tamil meaning."},
	{"19-stories-gandhi", "சிறுகதைகள் மற்றும் காந்தி – Stories & Gandhi", "Short stories, moral lessons and Mahatma Gandhi facts."},
}

func seedBookCourse(ctx context.Context, tx pgx.Tx, tutorID string, now time.Time) {
	var courseID string
	err := tx.QueryRow(ctx,
		`INSERT INTO courses (title, description, thumbnail, language, difficulty, price, duration, plan, tutor_id, created_at, updated_at)
		 VALUES ($1, $2, $3, 'Hindi', 'Beginner', 0, 'Self paced', 'Free', $4, $5, $5) RETURNING id::text`,
		"Hindi Through Tamil – Interactive Book Course",
		"Based on the book Hindi Through Tamil. Learn letters, matras, words, vocabulary, grammar and daily sentences in short interactive sections with Tamil meanings and quick quizzes.",
		"/courses/quick-start.jpg", tutorID, now).Scan(&courseID)
	if err != nil {
		log.Fatalf("insert book course: %v", err)
	}
	for i, bs := range bookSections {
		content, _ := json.Marshal(map[string]string{"key": bs.Key})
		if _, err := tx.Exec(ctx,
			`INSERT INTO lessons (course_id, title, description, youtube_url, thumbnail_url, is_premium, "order", book_content, created_at, updated_at)
			 VALUES ($1, $2, $3, '', $4, FALSE, $5, $6, $7, $7)`,
			courseID, bs.Title, bs.Desc, fmt.Sprintf("https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg"), i+1, content, now); err != nil {
			log.Fatalf("insert book lesson %s: %v", bs.Key, err)
		}
	}
}
