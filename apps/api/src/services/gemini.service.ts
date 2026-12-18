import { AiKnowledge } from '../models/AiKnowledge';

export class GeminiService {
  private static get apiKey() {
    return process.env.GEMINI_API_KEY;
  }

  static async generateHindiHelper(prompt: string): Promise<string> {
    // 1. First search trained AI knowledge from database
    try {
      const searchWords = prompt.toLowerCase().split(/\s+/).filter(w => w.length > 2);
      if (searchWords.length > 0) {
        const match = await AiKnowledge.findOne({
          status: 'active',
          $or: [
            { tags: { $in: searchWords } },
            { title: { $regex: searchWords.join('|'), $options: 'i' } },
            { hindiText: { $regex: searchWords.join('|'), $options: 'i' } },
            { englishMeaning: { $regex: searchWords.join('|'), $options: 'i' } }
          ]
        });

        if (match) {
          return `### 💡 Trained AI Assistant Response: **${match.title}**

* **Hindi:** ${match.hindiText}
* **Tamil Meaning:** ${match.tamilMeaning}
* **English Meaning:** ${match.englishMeaning}
* **Tamil Pronunciation:** ${match.pronunciationTamil}

**Grammar / Explanation:**
${match.explanation}

**Examples:**
${match.examples.map(ex => `* ${ex}`).join('\n')}

**Category:** ${match.category} | **Tags:** ${match.tags.join(', ')}`;
        }
      }
    } catch (dbErr) {
      console.warn('[GeminiService] Error querying AiKnowledge database:', dbErr);
    }

    if (!this.apiKey || this.apiKey === 'mock_gemini_key') {
      console.log('[GeminiService] API key not found or mock. Returning rich mock response.');
      const lower = prompt.toLowerCase();
      
      // Tamil/English to Hindi explanation
      if (lower.includes('tamil') || lower.includes('தமிழ்') || lower.includes('tam')) {
        return `### 🌟 English/Tamil to Hindi Explanation

* **English:** "How are you?"
* **Tamil:** "எப்படி இருக்கிறீர்கள்?" (Eppadi irukkireergak?)
* **Hindi:** "आप कैसे हैं?" (Aap kaise hain? - Masculine/Formal) / "आप कैसी हैं?" (Aap kaisi hain? - Feminine/Formal)
* **Pronunciation in Tamil:** "ஆப் கைஸே ஹேய்ன்?" / "ஆப் கைஸீ ஹேய்ன்?"

**Grammatical Insight:**
In Hindi, verbs change based on the gender of the person you are addressing. "कहाँ" (Kahaan) means "where" (எங்கே), which you can combine like "आप कहाँ हैं?" (Where are you? / நீங்கள் எங்கே இருக்கிறீர்கள்?).`;
      }

      // Daily Word Suggestion
      if (lower.includes('word') || lower.includes('suggest') || lower.includes('daily')) {
        return `### 📅 Daily Word Suggestion: **मित्र (Mitra)**

* **Category:** Friendship / Relations
* **Hindi Word:** मित्र (Mitra) / दोस्त (Dost)
* **English Meaning:** Friend
* **Tamil Meaning:** நண்பன் (Nanban) / தோழன் (Thozhan)
* **Pronunciation:** Mi-tra / Dost
* **Example Sentence:** 
  * *Hindi:* वह मेरा पक्का दोस्त है। (Vah mera pakka dost hai.)
  * *Translation:* He is my best friend. / அவன் என் நெருங்கிய நண்பன்.
* **Practice Question:** Try translating: "Who is your friend?" -> "आपका दोस्त कौन है?" (Aapka dost kaun hai?)`;
      }

      // Speaking Practice
      if (lower.includes('speak') || lower.includes('speaking') || lower.includes('pronounce')) {
        return `### 🗣️ Conversational Speaking Practice

Here is a common dialogue template:
* **Speaker A:** नमस्ते! आपका नाम क्या है? (Namaste! Aapka naam kya hai? - Hello! What is your name?)
* **Speaker B:** नमस्ते! मेरा नाम Aarav है। (Namaste! Mera naam Aarav hai. - Hello! My name is Aarav.)
* **Speaker A:** आप कहाँ से हैं? (Aap kahaan se hain? - Where are you from?)
* **Speaker B:** मैं चेन्नई से हूँ। (Main Chennai se hoon. - I am from Chennai / நான் சென்னையிலிருந்து வருகிறேன்.)

**Speaking Tip:** Pronounce the 'h' in 'hain' softly, and keep vowels long. practice saying this aloud!`;
      }

      // Grammar Help
      if (lower.includes('grammar') || lower.includes('rule') || lower.includes('verb') || lower.includes('noun')) {
        return `### 📝 Grammar Guide: Present Continuous Tense

To construct a continuous action ("I am learning..."):
* **Masculine Singular:** [Verb Base] + रहा हूँ (raha hoon)
  * *Example:* मैं सीख रहा हूँ (Main seekh raha hoon - I am learning)
* **Feminine Singular:** [Verb Base] + रही हूँ (rahee hoon)
  * *Example:* मैं सीख रही हूँ (Main seekh rahee hoon)
* **Plural / Formal:** [Verb Base] + रहे हैं (rahe hain)
  * *Example:* हम सीख रहे हैं (Ham seekh rahe hain - We are learning)

Practice creating your own sentence using "लिखना" (likhna - to write).`;
      }

      // Default doubt solver response
      return `### 💡 Quick Hindi AI Doubt Solver
Here is a helpful tip for your query: "${prompt}".

**Key Concept:** Hindi words belong to either masculine (पुल्लिंग - Pulling) or feminine (स्त्रीलिंग - Streeling) genders. For example, "पानी" (Water) is masculine, while "चाय" (Tea) is feminine. This alters verb endings!

*How would you like me to clarify this? Feel free to ask about:*
1. "Explain in Tamil"
2. "Give daily words"
3. "Grammar rules for present tense"`;
    }

    try {
      // Real API integration (minimal fetch call to avoid heavy SDK dependencies if not loaded)
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${this.apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `You are an expert Hindi language tutor. Answer the student's request: ${prompt}` }] }]
        })
      });
      const data = await response.json();
      return data?.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated.';
    } catch (e) {
      console.error('[GeminiService] Error calling Gemini API:', e);
      return 'Sorry, could not process request due to API connection error.';
    }
  }

  static async generateQuiz(topic: string): Promise<any[]> {
    // Generate mock quiz data
    return [
      {
        id: 'q1',
        questionText: `What is the Hindi word for "Hello"?`,
        options: ['नमस्ते (Namaste)', 'अलविदा (Alvida)', 'धन्यवाद (Dhanyavad)', 'कृपया (Kripya)'],
        correctOptionIndex: 0
      },
      {
        id: 'q2',
        questionText: `Which of these is the correct script for Hindi?`,
        options: ['Latin', 'Devanagari', 'Cyrillic', 'Arabic'],
        correctOptionIndex: 1
      }
    ];
  }
}
