package api

import (
	"context"
	"net/http"
	"strings"
	"unicode"
)

// tri is one dictionary row: Tamil, English, Hinglish (roman), Hindi.
type tri struct{ ta, en, rom, hi string }

var translateWords = []tri{
	{"வணக்கம்", "hello", "namaste", "नमस्ते"},
	{"நன்றி", "thank you", "dhanyavaad", "धन्यवाद"},
	{"ஆம்", "yes", "haan", "हाँ"},
	{"இல்லை", "no", "nahi", "नहीं"},
	{"தயவுசெய்து", "please", "kripya", "कृपया"},
	{"மன்னிக்கவும்", "sorry", "maaf kijiye", "माफ़ कीजिए"},
	{"நான்", "i", "main", "मैं"},
	{"நீ", "you", "tum", "तुम"},
	{"நீங்கள்", "you", "aap", "आप"},
	{"அவன்", "he", "vah", "वह"},
	{"அவள்", "she", "vah", "वह"},
	{"நாங்கள்", "we", "hum", "हम"},
	{"அவர்கள்", "they", "ve", "वे"},
	{"இது", "this", "yah", "यह"},
	{"அது", "that", "vah", "वह"},
	{"என்ன", "what", "kya", "क्या"},
	{"யார்", "who", "kaun", "कौन"},
	{"எங்கே", "where", "kahan", "कहाँ"},
	{"எப்போது", "when", "kab", "कब"},
	{"எப்படி", "how", "kaise", "कैसे"},
	{"ஏன்", "why", "kyon", "क्यों"},
	{"எத்தனை", "how many", "kitne", "कितने"},
	{"எவ்வளவு", "how much", "kitna", "कितना"},
	{"பெயர்", "name", "naam", "नाम"},
	{"வீடு", "house", "ghar", "घर"},
	{"தண்ணீர்", "water", "paani", "पानी"},
	{"உணவு", "food", "khaana", "खाना"},
	{"அம்மா", "mother", "maa", "माँ"},
	{"அப்பா", "father", "papa", "पिता"},
	{"அண்ணன்", "brother", "bhai", "भाई"},
	{"தங்கை", "sister", "behen", "बहन"},
	{"நண்பன்", "friend", "dost", "दोस्त"},
	{"குழந்தை", "child", "bachcha", "बच्चा"},
	{"ஆண்", "man", "aadmi", "आदमी"},
	{"பெண்", "woman", "aurat", "औरत"},
	{"பள்ளி", "school", "school", "स्कूल"},
	{"புத்தகம்", "book", "kitaab", "किताब"},
	{"பேனா", "pen", "kalam", "कलम"},
	{"வேலை", "work", "kaam", "काम"},
	{"நேரம்", "time", "samay", "समय"},
	{"பணம்", "money", "paisa", "पैसा"},
	{"சந்தை", "market", "bazaar", "बाज़ार"},
	{"வழி", "road", "raasta", "रास्ता"},
	{"மரம்", "tree", "ped", "पेड़"},
	{"பூ", "flower", "phool", "फूल"},
	{"சூரியன்", "sun", "sooraj", "सूरज"},
	{"நிலா", "moon", "chaand", "चाँद"},
	{"இரவு", "night", "raat", "रात"},
	{"நாள்", "day", "din", "दिन"},
	{"இன்று", "today", "aaj", "आज"},
	{"நாளை", "tomorrow", "kal", "कल"},
	{"நேற்று", "yesterday", "kal", "कल"},
	{"காலை", "morning", "subah", "सुबह"},
	{"மாலை", "evening", "shaam", "शाम"},
	{"இப்போது", "now", "abhi", "अभी"},
	{"நல்ல", "good", "achchha", "अच्छा"},
	{"பெரிய", "big", "bada", "बड़ा"},
	{"சிறிய", "small", "chhota", "छोटा"},
	{"புதிய", "new", "naya", "नया"},
	{"பழைய", "old", "puraana", "पुराना"},
	{"அழகான", "beautiful", "sundar", "सुंदर"},
	{"மகிழ்ச்சி", "happy", "khush", "खुश"},
	{"சோகம்", "sad", "dukh", "दुख"},
	{"காதல்", "love", "pyaar", "प्यार"},
	{"வேண்டும்", "want", "chaahiye", "चाहिए"},
	{"வேண்டாம்", "do not want", "nahi chaahiye", "नहीं चाहिए"},
	{"கிடைக்கும்", "available", "mil jayega", "मिल जाएगा"},
	{"போகிறேன்", "i am going", "ja raha hoon", "जा रहा हूँ"},
	{"வருகிறேன்", "i am coming", "aa raha hoon", "आ रहा हूँ"},
	{"சாப்பிட", "to eat", "khaana", "खाना"},
	{"குடிக்க", "to drink", "peena", "पीना"},
	{"படிக்க", "to read", "padhna", "पढ़ना"},
	{"எழுத", "to write", "likhna", "लिखना"},
	{"பேச", "to speak", "bolna", "बोलना"},
	{"கேட்க", "to listen", "sunna", "सुनना"},
	{"பார்க்க", "to see", "dekhna", "देखना"},
	{"செல்ல", "to go", "jaana", "जाना"},
	{"வர", "to come", "aana", "आना"},
	{"செய்ய", "to do", "karna", "करना"},
	{"இருக்கிறேன்", "i am", "hoon", "हूँ"},
	{"இருக்கிறார்", "is", "hai", "है"},
	{"இருக்கிறார்கள்", "are", "hain", "हैं"},
	{"இருக்கிறது", "is", "hai", "है"},
	{"இல்ல", "not", "nahi", "नहीं"},
	{"ஒரு", "a / one", "ek", "एक"},
	{"இரண்டு", "two", "do", "दो"},
	{"மூன்று", "three", "teen", "तीन"},
	{"நான்கு", "four", "chaar", "चार"},
	{"ஐந்து", "five", "paanch", "पाँच"},
	{"பசிக்கிறது", "hungry", "bhookh lagi hai", "भूख लगी है"},
	{"தாகம்", "thirst", "pyaas", "प्यास"},
	{"மருந்து", "medicine", "dawa", "दवा"},
	{"மருத்துவர்", "doctor", "doctor", "डॉक्टर"},
	{"மருத்துவமனை", "hospital", "aspataal", "अस्पताल"},
	{"காய்ச்சல்", "fever", "bukhaar", "बुखार"},
	{"வலி", "pain", "dard", "दर्द"},
	{"தலை", "head", "sir", "सिर"},
	{"கண்", "eye", "aankh", "आँख"},
	{"கை", "hand", "haath", "हाथ"},
	{"கால்", "leg", "pair", "पैर"},
	{"வயிறு", "stomach", "pet", "पेट"},
	{"நிறம்", "colour", "rang", "रंग"},
	{"சிவப்பு", "red", "laal", "लाल"},
	{"பச்சை", "green", "hara", "हरा"},
	{"மஞ்சள்", "yellow", "peela", "पीला"},
	{"நீலம்", "blue", "neela", "नीला"},
	{"கருப்பு", "black", "kaala", "काला"},
	{"வெள்ளை", "white", "safed", "सफ़ेद"},
	{"ஆமாம்", "yes", "haan", "हाँ"},
	{"சரி", "okay", "theek hai", "ठीक है"},
	{"மிகவும்", "very", "bahut", "बहुत"},
	{"கொஞ்சம்", "little", "thoda", "थोड़ा"},
	{"போதும்", "enough", "kaafi hai", "काफ़ी है"},
	{"உதவி", "help", "madad", "मदद"},
	{"விலை", "price", "keemat", "क़ीमत"},
	{"மலிவு", "cheap", "sasta", "सस्ता"},
	{"விலை அதிகம்", "expensive", "mahanga", "महंगा"},
	{"ரூபாய்", "rupee", "rupaya", "रुपया"},
	{"கிலோ", "kilo", "kilo", "किलो"},
	{"எங்கள்", "our", "hamara", "हमारा"},
	{"என்", "my", "mera", "मेरा"},
	{"உன்", "your", "tumhara", "तुम्हारा"},
	{"உங்கள்", "your", "aapka", "आपका"},
}

func buildTranslateMaps() (taToHi, enToHi, romToHi, hiToTa map[string]string) {
	taToHi = map[string]string{}
	enToHi = map[string]string{}
	romToHi = map[string]string{}
	hiToTa = map[string]string{}
	for _, w := range translateWords {
		taToHi[w.ta] = w.hi
		enToHi[strings.ToLower(w.en)] = w.hi
		if w.rom != "" {
			romToHi[strings.ToLower(w.rom)] = w.hi
		}
		hiToTa[w.hi] = w.ta
	}
	// Extra common English verb forms for sentence translation.
	extras := map[string]string{
		"read": "पढ़ना", "write": "लिखना", "speak": "बोलना", "listen": "सुनना",
		"see": "देखना", "go": "जाना", "come": "आना", "do": "करना", "eat": "खाना",
		"drink": "पीना", "want": "चाहिए", "need": "चाहिए", "like": "पसंद", "love": "प्यार",
		"am": "हूँ", "is": "है", "are": "हैं", "my": "मेरा", "your": "आपका",
		"school": "स्कूल", "book": "किताब", "water": "पानी", "food": "खाना",
		"puppy": "पिल्ला", "dog": "कुत्ता", "cat": "बिल्ली", "home": "घर", "friend": "दोस्त",
	}
	for k, v := range extras {
		enToHi[k] = v
		romToHi[k] = v
	}
	return
}

var translatePhrases = map[string]string{
	"how are you":      "आप कैसे हैं?",
	"thank you":        "धन्यवाद",
	"good morning":     "सुप्रभात",
	"good night":       "शुभ रात्रि",
	"what is your name": "आपका नाम क्या है?",
	"my name is":       "मेरा नाम ... है",
	"how much":         "कितना?",
	"i am fine":        "मैं ठीक हूँ",
	"i love you":       "मैं तुमसे प्यार करता हूँ",
	"epdi irukkinga":   "आप कैसे हैं?",
	"eppadi irukkinga": "आप कैसे हैं?",
	"enna panra":       "क्या कर रहे हो?",
	"unga peru enna":   "आपका नाम क्या है?",
	"en peru":          "मेरा नाम",
	"vanakkam":         "नमस्ते",
	"nandri":           "धन्यवाद",
	"mujhe paani chahiye": "मुझे पानी चाहिए",
	"kya haal hai":     "क्या हाल है?",
	"main theek hoon":  "मैं ठीक हूँ",
	"kaise ho":         "कैसे हो?",
	"kitne ka hai":     "कितने का है?",
	"ghar chalo":       "घर चलो",
	"khana kha liya":   "खाना खा लिया?",
}

func translateWithDict(text, source string) string {
	taToHi, enToHi, romToHi, hiToTa := buildTranslateMaps()
	// Phrase pass (case-insensitive) first.
	lower := strings.ToLower(text)
	for phrase, hi := range translatePhrases {
		if strings.Contains(lower, phrase) && source != "hi" {
			text = strings.ReplaceAll(lower, phrase, hi)
			lower = strings.ToLower(text)
		}
	}
	words := strings.Fields(text)
	out := make([]string, 0, len(words))
	for _, w := range words {
		rs := []rune(w)
		a, b := 0, len(rs)
		for a < b && !unicode.IsLetter(rs[a]) && !unicode.IsDigit(rs[a]) && !unicode.IsMark(rs[a]) {
			a++
		}
		for b > a && !unicode.IsLetter(rs[b-1]) && !unicode.IsDigit(rs[b-1]) && !unicode.IsMark(rs[b-1]) {
			b--
		}
		if a == b {
			out = append(out, w)
			continue
		}
		key := string(rs[a:b])
		lowerKey := strings.ToLower(key)
		repl := ""
		hasTamil := false
		for _, r := range key {
			if r >= 0x0B80 && r <= 0x0BFF {
				hasTamil = true
				break
			}
		}
		if source == "hi" {
			repl = hiToTa[key]
		} else if source == "ta" || (source == "mixed" && hasTamil) {
			repl = taToHi[key]
		} else if source == "en" {
			repl = enToHi[lowerKey]
		} else if source == "hinglish" {
			repl = romToHi[lowerKey]
			if repl == "" {
				repl = enToHi[lowerKey]
			}
		} else if source == "mixed" {
			repl = enToHi[lowerKey]
			if repl == "" {
				repl = romToHi[lowerKey]
			}
		}
		if repl == "" {
			out = append(out, w)
		} else {
			out = append(out, string(rs[:a])+repl+string(rs[b:]))
		}
	}
	return strings.Join(out, " ")
}

func (s *Server) handleTranslate(w http.ResponseWriter, r *http.Request, _ *AuthUser) {
	var body struct {
		Text   string `json:"text"`
		Source string `json:"source"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeMsg(w, http.StatusBadRequest, "Invalid request body")
		return
	}
	text := strings.TrimSpace(body.Text)
	if text == "" {
		writeMsg(w, http.StatusBadRequest, "Text is required")
		return
	}
	source := strings.ToLower(strings.TrimSpace(body.Source))
	if source == "" {
		source = "ta"
	}
	langName := map[string]string{
		"ta": "Tamil", "en": "English", "mixed": "Tamil and English mixed", "hinglish": "Hinglish (Hindi in English letters)", "hi": "Hindi (Devanagari)",
	}[source]
	targetName := "Hindi (Devanagari script)"
	if source == "hi" {
		targetName = "Tamil"
	}
	if s.Cfg.GeminiAPIKey != "" {
		prompt := "Translate the following " + langName + " text into " + targetName + ". Reply with the translation only, no explanation.\n\n" + text
		ctx, cancel := context.WithTimeout(r.Context(), 20)
		defer cancel()
		if out, err := s.askGemini(ctx, prompt); err == nil && strings.TrimSpace(out) != "" {
			writeJSON(w, http.StatusOK, map[string]string{"translated": strings.TrimSpace(out), "source": "gemini"})
			return
		}
	}
	translated := translateWithDict(text, source)
	writeJSON(w, http.StatusOK, map[string]string{
		"translated": translated,
		"source":     "dictionary",
		"note":       "Basic offline word translation. Set GEMINI_API_KEY for full sentence translation.",
	})
}
