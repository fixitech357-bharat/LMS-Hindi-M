package plans

type Plan struct {
	ID       string   `json:"id"`
	Name     string   `json:"name"`
	Price    int      `json:"price"`
	Tagline  string   `json:"tagline"`
	Popular  bool     `json:"popular"`
	Features []string `json:"features"`
}

// All mirrors packages/shared PLANS. Prices are in INR.
var All = []Plan{
	{
		ID:       "quick-start",
		Name:     "Quick Start",
		Price:    399,
		Tagline:  "For beginners.",
		Popular:  false,
		Features: []string{"Hindi basics", "Vocabulary", "Learning materials", "Daily tasks", "Practice activities", "Quick tests"},
	},
	{
		ID:       "kids-hindi",
		Name:     "Kids Hindi",
		Price:    599,
		Tagline:  "For children.",
		Popular:  false,
		Features: []string{"Kids Hindi basics", "Vocabulary", "Interactive activities", "Daily tasks", "Kids quizzes", "Simple speaking practice", "Learning materials"},
	},
	{
		ID:       "speak-practice",
		Name:     "Speak & Practice",
		Price:    799,
		Tagline:  "For learners who want guided speaking practice.",
		Popular:  true,
		Features: []string{"Everything in Quick Start", "Live sessions", "Speaking practice", "Conversation activities", "Phone Hindi", "Daily tasks", "Quick tests", "Doubt clarification"},
	},
	{
		ID:       "personal-guidance",
		Name:     "Personal Guidance",
		Price:    1499,
		Tagline:  "For learners seeking personalized support.",
		Popular:  false,
		Features: []string{"Everything in Speak & Practice", "One-to-one guidance", "Personalized practice", "Speaking correction", "Individual tasks", "Flexible session coordination", "Personalized learning support", "Additional assessments"},
	},
}

func Find(name string) *Plan {
	for i := range All {
		if All[i].Name == name {
			return &All[i]
		}
	}
	return nil
}

func Rank(name string) int {
	for i := range All {
		if All[i].Name == name {
			return i
		}
	}
	return -1
}

func PaidNames() []string {
	names := make([]string, 0, len(All))
	for _, p := range All {
		names = append(names, p.Name)
	}
	return names
}

// Features returns the feature list for a plan name, including Free.
func Features(name string) []string {
	if name == "Free" {
		return []string{"Beginner lessons", "Public vocabulary notes"}
	}
	if p := Find(name); p != nil {
		return append([]string{}, p.Features...)
	}
	return []string{}
}

// ValidPaidPlan reports whether name is one of the 4 catalog plans.
func ValidPaidPlan(name string) bool {
	return Find(name) != nil
}

// ValidSubscription accepts catalog plans, Free and the legacy tier names.
func ValidSubscription(name string) bool {
	if name == "Free" || Find(name) != nil {
		return true
	}
	switch name {
	case "Basic", "Premium", "Enterprise", "Silver", "Gold", "Platinum":
		return true
	}
	return false
}
