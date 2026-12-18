package main

import (
	"context"
	"fmt"
	"log"
	"time"

	"github.com/jackc/pgx/v5"
)

type noteSeed struct {
	Title            string
	Description      string
	Category         string
	Difficulty       string
	HindiText        string
	EnglishMeaning   string
	TamilMeaning     string
	Pronunciation    string
	Explanation      string
	ExampleSentence  string
	PracticeQuestion string
	QuizQuestion     string
	QuizOptions      []string
	QuizAnswer       string
}

type aiSeed struct {
	Title          string
	HindiText      string
	TamilMeaning   string
	EnglishMeaning string
	Pronunciation  string
	Category       string
	Explanation    string
	Examples       []string
	Tags           []string
}

type gameSeed struct {
	Level          int
	QuestionText   string
	Options        []string
	CorrectAnswer  string
	HindiChar      string
	EnglishMeaning string
}

type videoSeed struct {
	Title       string
	Description string
	VideoURL    string
	Category    string
}

func seedLearning(ctx context.Context, tx pgx.Tx, now time.Time) {
	notes := []noteSeed{
		{
			Title: "नमस्ते — Hello and Greetings", Description: "The most common Hindi greeting. Use it to say hello and goodbye with anyone.",
			Category: "Daily Words", Difficulty: "Beginner",
			HindiText: "नमस्ते (Namaste)", EnglishMeaning: "Hello / I bow to you", TamilMeaning: "வணக்கம்", Pronunciation: "நமஸ்தே",
			Explanation:      "नमस्ते is a polite greeting for any person and any time of day. It works for both hello and goodbye. Join your palms and say it with a smile.",
			ExampleSentence:  "नमस्ते, आप कैसे हैं? (Namaste, aap kaise hain?) — Hello, how are you?",
			PracticeQuestion: "Say नमस्ते to a friend and ask आप कैसे हैं?",
			QuizQuestion:     "What does 'नमस्ते' mean?", QuizOptions: []string{"Hello", "Thank you", "Sorry", "Good night"}, QuizAnswer: "Hello",
		},
		{
			Title: "स्वर — Hindi Vowels (अ आ इ ई उ ऊ)", Description: "Start reading Hindi with the first six vowels and their sounds.",
			Category: "Hindi Basics", Difficulty: "Beginner",
			HindiText: "अ आ इ ई उ ऊ", EnglishMeaning: "Vowels: a, aa, i, ee, u, oo", TamilMeaning: "இந்தி உயிரெழுத்துகள்: அ, ஆ, இ, ஈ, உ, ஊ", Pronunciation: "அ, ஆ, இ, ஈ, உ, ஊ",
			Explanation:      "Hindi has 11 vowels. Learn these six first. अ sounds like a in 'about', आ like a in 'father', इ like i in 'sit', ई like ee in 'see', उ like u in 'put', and ऊ like oo in 'moon'.",
			ExampleSentence:  "आम (aam) = mango, ईख (eekh) = sugarcane",
			PracticeQuestion: "Write the six vowels and say each sound aloud three times.",
			QuizQuestion:     "Which vowel sounds like 'ee' in 'see'?", QuizOptions: []string{"अ", "इ", "ई", "उ"}, QuizAnswer: "ई",
		},
		{
			Title: "व्यंजन — First Consonants (क ख ग घ)", Description: "Learn the first four Hindi consonants of the क वर्ग (k group).",
			Category: "Hindi Basics", Difficulty: "Beginner",
			HindiText: "क ख ग घ", EnglishMeaning: "Consonants: ka, kha, ga, gha", TamilMeaning: "இந்தி மெய்யெழுத்துகள்: க, க, க, க (குரல் வேறுபாடு)", Pronunciation: "க, க்ஹ, க, க்ஹ",
			Explanation:      "क is a soft ka. ख is kha with a puff of air. ग is ga as in 'go'. घ is gha with a puff of air. पढ़ते समय हाथ को मुँह के सामने रखें (hold your palm in front of your mouth) to feel the air in ख and घ.",
			ExampleSentence:  "कमल (kamal) = lotus, घर (ghar) = house",
			PracticeQuestion: "Read aloud: क, ख, ग, घ and then read the words कमल and घर.",
			QuizQuestion:     "Which consonant sounds like 'ga' in 'go'?", QuizOptions: []string{"क", "ख", "ग", "घ"}, QuizAnswer: "ग",
		},
		{
			Title: "परिवार — Family Members", Description: "Name your family members in Hindi with simple sentences.",
			Category: "Daily Words", Difficulty: "Beginner",
			HindiText: "माँ, पिता, भाई, बहन", EnglishMeaning: "Mother, Father, Brother, Sister", TamilMeaning: "அம்மா, அப்பா, சகோதரன், சகோதரி", Pronunciation: "மா, பிதா, பாய், பஹன்",
			Explanation:      "माँ (maa) is mother and पिता (pita) is father. भाई (bhai) is brother and बहन (bahan) is sister. In Hindi you often say मेरे पिता (my father) and मेरी माँ (my mother).",
			ExampleSentence:  "यह मेरा भाई है। (Yah mera bhai hai.) — This is my brother.",
			PracticeQuestion: "Introduce two family members in Hindi using यह मेरा/मेरी ... है।",
			QuizQuestion:     "What does 'बहन' mean?", QuizOptions: []string{"Sister", "Brother", "Mother", "Father"}, QuizAnswer: "Sister",
		},
		{
			Title: "संख्याएँ — Numbers 1 to 10", Description: "Count from one to ten in Hindi.",
			Category: "Daily Words", Difficulty: "Beginner",
			HindiText: "एक, दो, तीन, चार, पाँच, छह, सात, आठ, नौ, दस", EnglishMeaning: "One, Two, Three, Four, Five, Six, Seven, Eight, Nine, Ten", TamilMeaning: "ஒன்று, இரண்டு, மூன்று, நான்கு, ஐந்து, ஆறு, ஏழு, எட்டு, ஒன்பது, பத்து", Pronunciation: "ஏக், தோ, தீன், சார், பாஞ்ச், சே, சாத், ஆத், நௌ, தஸ்",
			Explanation:      "Count aloud every day. छह (six) is pronounced 'chhe' and दस (ten) sounds like 'das'. Number words do not change with gender.",
			ExampleSentence:  "मेरे पास दो किताबें हैं। (Mere paas do kitaben hain.) — I have two books.",
			PracticeQuestion: "Count the objects on your table in Hindi from एक to दस.",
			QuizQuestion:     "What is 'five' in Hindi?", QuizOptions: []string{"पाँच", "चार", "छह", "सात"}, QuizAnswer: "पाँच",
		},
		{
			Title: "रंग — Colours in Hindi", Description: "Describe colours around you in Hindi.",
			Category: "Daily Words", Difficulty: "Beginner",
			HindiText: "लाल, नीला, हरा, पीला, काला, सफ़ेद, गुलाबी", EnglishMeaning: "Red, Blue, Green, Yellow, Black, White, Pink", TamilMeaning: "சிவப்பு, நீலம், பச்சை, மஞ்சள், கருப்பு, வெள்ளை, இளஞ்சிவப்பு", Pronunciation: "லால், நீலா, ஹரா, பீலா, காலா, சஃபேத், குலாபி",
			Explanation:      "Colour words in Hindi are adjectives and they change with the noun: लाल फूल (red flower, masculine), लाल किताब (red book, feminine).",
			ExampleSentence:  "आकाश नीला है। (Aakash neela hai.) — The sky is blue.",
			PracticeQuestion: "Name the colour of your shirt, bag and shoes in Hindi.",
			QuizQuestion:     "What is the Hindi word for green?", QuizOptions: []string{"हरा", "लाल", "पीला", "काला"}, QuizAnswer: "हरा",
		},
		{
			Title: "शिष्टाचार — Polite Words", Description: "Speak politely with कृपया, धन्यवाद and क्षमा करें.",
			Category: "Speaking Practice", Difficulty: "Beginner",
			HindiText: "कृपया, धन्यवाद, क्षमा करें", EnglishMeaning: "Please, Thank you, Sorry / Excuse me", TamilMeaning: "தயவுசெய்து, நன்றி, மன்னிக்கவும்", Pronunciation: "கிருபயா, தன்யவாத், க்ஷமா கரேம்",
			Explanation:      "कृपया (kripya) means please. धन्यवाद (dhanyavad) means thank you. क्षमा करें (kshama karen) means sorry or excuse me. Use them to sound respectful.",
			ExampleSentence:  "कृपया एक गिलास पानी दीजिए। धन्यवाद। (Kripya ek glass paani dijiye. Dhanyavad.) — Please give me a glass of water. Thank you.",
			PracticeQuestion: "Ask for water with कृपया and say धन्यवाद after you get it.",
			QuizQuestion:     "Which word means 'Thank you'?", QuizOptions: []string{"धन्यवाद", "कृपया", "क्षमा करें", "नमस्ते"}, QuizAnswer: "धन्यवाद",
		},
		{
			Title: "सप्ताह के दिन — Days of the Week", Description: "Learn all seven days in Hindi.",
			Category: "Daily Words", Difficulty: "Beginner",
			HindiText: "सोमवार, मंगलवार, बुधवार, गुरुवार, शुक्रवार, शनिवार, रविवार", EnglishMeaning: "Monday to Sunday", TamilMeaning: "திங்கள், செவ்வாய், புதன், வியாழன், வெள்ளி, சனி, ஞாயிறு", Pronunciation: "சோம்வார், மங்கள்வார், புத்வார், குருவார், சுக்ரவார், சனிவார், ரவிவார்",
			Explanation:      "Each day name ends with वार (vaar). सोम (Som) is the moon, मंगल (Mangal) is Mars, बुध (Budh) is Mercury, गुरु (Guru) is Jupiter, शुक्र (Shukra) is Venus, शनि (Shani) is Saturn and रवि (Ravi) is the Sun.",
			ExampleSentence:  "आज सोमवार है। (Aaj Somvaar hai.) — Today is Monday.",
			PracticeQuestion: "Say today's day in Hindi and then the next three days.",
			QuizQuestion:     "What is 'Sunday' in Hindi?", QuizOptions: []string{"रविवार", "सोमवार", "शनिवार", "गुरुवार"}, QuizAnswer: "रविवार",
		},
		{
			Title: "सरल वाक्य — Simple Sentences", Description: "Build your first full Hindi sentences.",
			Category: "Common Sentences", Difficulty: "Beginner",
			HindiText: "मैं ठीक हूँ। मेरा नाम आरव है। मैं हिंदी सीखता हूँ। यह किताब है।", EnglishMeaning: "I am fine. My name is Aarav. I learn Hindi. This is a book.", TamilMeaning: "நான் நலமாக இருக்கிறேன். என் பெயர் ஆரவ். நான் இந்தி கற்கிறேன். இது ஒரு புத்தகம்.", Pronunciation: "மைன் தீக் ஹூன். மேரா நாம் ஆரவ் ஹை. மைன் ஹிந்தி சீக்தா ஹூன். யஹ் கிதாப் ஹை.",
			Explanation:      "Hindi sentences usually follow Subject - Object - Verb order. मैं (I) + हिंदी (Hindi) + सीखता हूँ (learn). A girl says सीखती हूँ, a boy says सीखता हूँ.",
			ExampleSentence:  "मैं रोज़ हिंदी पढ़ता हूँ। (Main roz Hindi padhta hoon.) — I read Hindi every day.",
			PracticeQuestion: "Say two sentences about yourself in Hindi.",
			QuizQuestion:     "How do you say 'I am fine' in Hindi?", QuizOptions: []string{"मैं ठीक हूँ", "मैं भूखा हूँ", "मैं जा रहा हूँ", "मैं सो रहा हूँ"}, QuizAnswer: "मैं ठीक हूँ",
		},
		{
			Title: "बाज़ार में — At the Shop", Description: "Ask prices and buy things in simple Hindi.",
			Category: "Speaking Practice", Difficulty: "Intermediate",
			HindiText: "यह कितने का है? बहुत महंगा है। थोड़ा कम कीजिए।", EnglishMeaning: "How much is this? It is very expensive. Please reduce it a little.", TamilMeaning: "இது எவ்வளவு? மிகவும் விலை அதிகம். கொஞ்சம் குறைக்கவும்.", Pronunciation: "யஹ் கித்னே கா ஹை? பஹுத் மஹங்கா ஹை. தோடா கம் கீஜியே.",
			Explanation:      "Use कितने का (kitne ka) for masculine things and कितने की (kitne ki) for feminine things. थोड़ा कम कीजिए is a polite way to ask for a lower price.",
			ExampleSentence:  "भाई साहब, यह सेब कितने का है? (Bhai sahab, yah seb kitne ka hai?) — Sir, how much is this apple?",
			PracticeQuestion: "Role-play buying two apples in Hindi with a partner.",
			QuizQuestion:     "What does 'बहुत महंगा है' mean?", QuizOptions: []string{"It is very expensive", "It is very cheap", "It is very good", "It is very small"}, QuizAnswer: "It is very expensive",
		},
		{
			Title: "मेरा परिचय — Introducing Yourself", Description: "A short, ready-to-use Hindi introduction.",
			Category: "Speaking Practice", Difficulty: "Intermediate",
			HindiText: "मेरा नाम आरव है। मैं भारत से हूँ। मैं छात्र हूँ। आपसे मिलकर खुशी हुई।", EnglishMeaning: "My name is Aarav. I am from India. I am a student. Nice to meet you.", TamilMeaning: "என் பெயர் ஆரவ். நான் இந்தியாவைச் சேர்ந்தவன். நான் மாணவன். உங்களைச் சந்தித்ததில் மகிழ்ச்சி.", Pronunciation: "மேரா நாம் ஆரவ் ஹை. மைன் பாரத் ஸே ஹூன். மைன் சாத்ர ஹூன். ஆப்ஸே மில்கர் குஷி ஹுயீ.",
			Explanation:      "Replace the name and city to make it yours. Use मैं ... से हूँ for your place and आपसे मिलकर खुशी हुई to close politely.",
			ExampleSentence:  "मेरा नाम प्रिया है। मैं चेन्नई से हूँ। (Mera naam Priya hai. Main Chennai se hoon.) — My name is Priya. I am from Chennai.",
			PracticeQuestion: "Record a 30-second self-introduction in Hindi.",
			QuizQuestion:     "How do you say 'Nice to meet you' in Hindi?", QuizOptions: []string{"आपसे मिलकर खुशी हुई", "आप कैसे हैं", "मैं ठीक हूँ", "फिर मिलेंगे"}, QuizAnswer: "आपसे मिलकर खुशी हुई",
		},
		{
			Title: "क्रिया — Common Verbs", Description: "Six verbs you will use every day in Hindi.",
			Category: "Grammar Basics", Difficulty: "Beginner",
			HindiText: "करना, जाना, आना, खाना, पीना, पढ़ना", EnglishMeaning: "to do, to go, to come, to eat, to drink, to read", TamilMeaning: "செய்ய, போக, வர, சாப்பிட, குடிக்க, படிக்க", Pronunciation: "கர்னா, ஜானா, ஆனா, கானா, பீனா, பட்னா",
			Explanation:      "Verb roots stay the same, and the ending changes with the subject: मैं करता हूँ (I do), तुम करते हो (you do), वह करता है (he does). Infinitive forms end in ना.",
			ExampleSentence:  "मैं रोज़ सुबह पानी पीता हूँ। (Main roz subah paani peeta hoon.) — I drink water every morning.",
			PracticeQuestion: "Make one sentence with खाना and one with पढ़ना.",
			QuizQuestion:     "What does 'पीना' mean?", QuizOptions: []string{"to drink", "to eat", "to read", "to go"}, QuizAnswer: "to drink",
		},
	}

	for i, n := range notes {
		if _, err := tx.Exec(ctx,
			`INSERT INTO notes (title, description, category, difficulty, created_by, visible_to_all,
			 hindi_text, tamil_meaning, english_meaning, pronunciation_tamil, explanation, example_sentence,
			 practice_question, quiz_question, quiz_options, quiz_answer, likes_count, bookmarks_count, created_at, updated_at)
			 VALUES ($1,$2,$3,$4,'Quick Hindi Academy',TRUE,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$17)`,
			n.Title, n.Description, n.Category, n.Difficulty, n.HindiText, n.TamilMeaning, n.EnglishMeaning,
			n.Pronunciation, n.Explanation, n.ExampleSentence, n.PracticeQuestion, n.QuizQuestion, n.QuizOptions,
			n.QuizAnswer, 4+i, 2+i, now.Add(-time.Duration(len(notes)-i)*time.Hour)); err != nil {
			log.Fatalf("insert note %s: %v", n.Title, err)
		}
	}

	questions := []gameSeed{
		{1, "अ = ?", []string{"a", "aa", "i", "u"}, "a", "अ", "a"},
		{1, "आ = ?", []string{"aa", "a", "ee", "o"}, "aa", "आ", "aa"},
		{1, "इ = ?", []string{"i", "ee", "u", "oo"}, "i", "इ", "i"},
		{1, "ई = ?", []string{"ee", "i", "ai", "o"}, "ee", "ई", "ee"},
		{1, "उ = ?", []string{"u", "oo", "a", "e"}, "u", "उ", "u"},
		{2, "क = ?", []string{"ka", "kha", "ga", "gha"}, "ka", "क", "ka"},
		{2, "ख = ?", []string{"kha", "ka", "ga", "gha"}, "kha", "ख", "kha"},
		{2, "ग = ?", []string{"ga", "ka", "kha", "gha"}, "ga", "ग", "ga"},
		{2, "घ = ?", []string{"gha", "ga", "ka", "cha"}, "gha", "घ", "gha"},
		{2, "च = ?", []string{"cha", "chha", "ja", "ta"}, "cha", "च", "cha"},
		{3, "एक (Ek) = ?", []string{"One", "Two", "Three", "Four"}, "One", "एक", "One"},
		{3, "दो (Do) = ?", []string{"Two", "One", "Five", "Ten"}, "Two", "दो", "Two"},
		{3, "तीन (Teen) = ?", []string{"Three", "Two", "Four", "Six"}, "Three", "तीन", "Three"},
		{3, "पाँच (Paanch) = ?", []string{"Five", "Four", "Three", "Seven"}, "Five", "पाँच", "Five"},
		{3, "दस (Das) = ?", []string{"Ten", "Nine", "Two", "Five"}, "Ten", "दस", "Ten"},
		{4, "पानी (Paani) means?", []string{"Water", "Food", "House", "Book"}, "Water", "पानी", "Water"},
		{4, "घर (Ghar) means?", []string{"House", "Water", "Tree", "Road"}, "House", "घर", "House"},
		{4, "किताब (Kitaab) means?", []string{"Book", "Pen", "Bag", "Chair"}, "Book", "किताब", "Book"},
		{4, "सेब (Seb) means?", []string{"Apple", "Mango", "Banana", "Orange"}, "Apple", "सेब", "Apple"},
		{4, "दूध (Doodh) means?", []string{"Milk", "Tea", "Water", "Juice"}, "Milk", "दूध", "Milk"},
		{5, "मैं ठीक हूँ — What does it mean?", []string{"I am fine", "I am hungry", "I am busy", "I am going"}, "I am fine", "मैं ठीक हूँ", "I am fine"},
		{5, "आपका नाम क्या है? — What does it mean?", []string{"What is your name?", "Where do you live?", "How are you?", "How old are you?"}, "What is your name?", "आपका नाम क्या है?", "What is your name?"},
		{5, "मैं हिंदी सीखता हूँ — What does it mean?", []string{"I learn Hindi", "I speak Tamil", "I teach Hindi", "I like Hindi songs"}, "I learn Hindi", "मैं हिंदी सीखता हूँ", "I learn Hindi"},
		{5, "यह किताब है — What does it mean?", []string{"This is a book", "That is a pen", "This is water", "That is a house"}, "This is a book", "यह किताब है", "This is a book"},
		{5, "धन्यवाद — What does it mean?", []string{"Thank you", "Sorry", "Please", "Welcome"}, "Thank you", "धन्यवाद", "Thank you"},
	}
	for i, q := range questions {
		if _, err := tx.Exec(ctx,
			`INSERT INTO game_questions (level, question_text, options, correct_answer, hindi_char, english_meaning, is_active, "order", points, created_at, updated_at)
			 VALUES ($1,$2,$3,$4,$5,$6,TRUE,$7,10,$8,$8)`,
			q.Level, q.QuestionText, q.Options, q.CorrectAnswer, q.HindiChar, q.EnglishMeaning, i+1, now); err != nil {
			log.Fatalf("insert game question: %v", err)
		}
	}

	kItems := []aiSeed{
		{"Greeting: नमस्ते (Namaste)", "नमस्ते", "வணக்கம்", "Hello / I bow to you", "நமஸ்தே", "Greetings", "नमस्ते is a polite greeting used for hello and goodbye at any time of day.", []string{"नमस्ते, आप कैसे हैं?", "नमस्ते, मेरा नाम आरव है।"}, []string{"namaste", "hello", "hi", "greeting", "greetings"}},
		{"Thank you: धन्यवाद (Dhanyavad)", "धन्यवाद", "நன்றி", "Thank you", "தன்யவாத்", "Greetings", "Use धन्यवाद to thank someone politely. It works in formal and informal speech.", []string{"मदद के लिए धन्यवाद।", "खाने के लिए धन्यवाद।"}, []string{"thank", "thanks", "dhanyavad", "gratitude"}},
		{"Please: कृपया (Kripya)", "कृपया", "தயவுசெய்து", "Please", "கிருபயா", "Greetings", "कृपया means please. Put it before a request to sound polite.", []string{"कृपया पानी दीजिए।", "कृपया यहाँ बैठिए।"}, []string{"please", "kripya", "request"}},
		{"Water: पानी (Paani)", "पानी", "தண்ணீர்", "Water", "பானி", "Daily words", "पानी is a masculine noun. Say एक गिलास पानी (a glass of water).", []string{"मुझे पानी चाहिए।", "ठंडा पानी दीजिए।"}, []string{"water", "paani", "pani", "drink"}},
		{"Grammar: Gender agreement", "लड़का अच्छा है / लड़की अच्छी है", "பையன் நல்லவன் / பெண் நல்லவள்", "The boy is good / The girl is good", "லட்கா அச்சா ஹை", "Grammar", "Hindi adjectives change with the gender of the noun. Masculine adjectives often end in -ा (अच्छा) and feminine adjectives in -ी (अच्छी).", []string{"लड़का अच्छा है।", "लड़की अच्छी है।"}, []string{"grammar", "gender", "adjective", "agreement", "achha", "acchi"}},
		{"Speaking tip: Slow and clear", "धीरे बोलिए।", "மெதுவாக பேசுங்கள்.", "Please speak slowly.", "தீரே போலியே", "Speaking tips", "If you do not understand, say 'धीरे बोलिए' (dheere boliye) to ask the speaker to talk slowly. Say 'फिर से बोलिए' (phir se boliye) for 'please say it again'.", []string{"कृपया धीरे बोलिए।", "कृपया फिर से बोलिए।"}, []string{"slow", "speak", "speaking", "repeat", "understand", "dheere"}},
	}
	for _, k := range kItems {
		if _, err := tx.Exec(ctx,
			`INSERT INTO ai_knowledge (title, hindi_text, tamil_meaning, english_meaning, pronunciation_tamil, category, explanation, examples, tags, status, created_by, created_at, updated_at)
			 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'active','Quick Hindi Academy',$10,$10)`,
			k.Title, k.HindiText, k.TamilMeaning, k.EnglishMeaning, k.Pronunciation, k.Category, k.Explanation,
			k.Examples, k.Tags, now); err != nil {
			log.Fatalf("insert ai knowledge: %v", err)
		}
	}

	videos := []videoSeed{
		{"Hindi Alphabet: Vowels and Consonants", "Learn स्वर (vowels) and व्यंजन (consonants) with clear sounds and examples.", "https://www.youtube.com/watch?v=Zv55AD9yZKc", "Syllables"},
		{"Family Words in Hindi", "Name family members in Hindi and use them in simple sentences.", "https://www.youtube.com/watch?v=8qSCse2HBRs", "Daily Words"},
		{"Polite Words: Please and Thank You", "Use कृपया and धन्यवाद to speak politely every day.", "https://www.youtube.com/watch?v=2dppgrUYOVk", "Speaking Practice"},
		{"Greetings: How Are You?", "Ask and answer आप कैसे हैं? in a natural conversation.", "https://www.youtube.com/watch?v=CYNSBSSnQo8", "Greetings"},
		{"Introduce Yourself in Hindi", "Say your name, where you live and what you do with confidence.", "https://www.youtube.com/watch?v=WkgdcOSsbCc", "Speaking Practice"},
		{"Hindi Manners and Polite Phrases", "Use polite words that native speakers use every day.", "https://www.youtube.com/watch?v=5cBchfv42Z0", "Speaking Practice"},
		{"49 Basic Hindi Phrases for Every Situation", "Master useful phrases for travel, work and daily life.", "https://www.youtube.com/watch?v=1DHoLOKDouI", "Daily Words"},
		{"Greetings and Social Hindi", "Greet people correctly in formal and informal situations.", "https://www.youtube.com/watch?v=zQlQWjr8VxA", "Greetings"},
	}
	for i, v := range videos {
		embed, platform, thumb := "https://www.youtube.com/embed/"+youtubeID(v.VideoURL), "YouTube", ""
		if yt := youtubeID(v.VideoURL); yt != "" {
			thumb = fmt.Sprintf("https://img.youtube.com/vi/%s/0.jpg", yt)
		}
		if _, err := tx.Exec(ctx,
			`INSERT INTO content_videos (title, description, platform, video_url, embed_url, thumbnail_url, category, is_premium, status, created_by, created_at, updated_at)
			 VALUES ($1,$2,$3,$4,$5,NULLIF($6,''),$7,$8,'Active','Quick Hindi Academy',$9,$9)`,
			v.Title, v.Description, platform, v.VideoURL, embed, thumb, v.Category, i >= 4, now); err != nil {
			log.Fatalf("insert content video: %v", err)
		}
	}
}
