# DeepKlarity Wiki Quiz Generator

An AI-powered application that automatically generates quizzes from Wikipedia articles using LLM technology.

## Features

- **Generate Quiz (Tab 1)**: Input any Wikipedia URL and generate an intelligent quiz
- **Quiz History (Tab 2)**: View all previously generated quizzes
- **Interactive Quiz Mode**: Take quizzes and get instant scoring
- **Smart Caching**: Previously scraped articles are cached for faster access
- **Entity Extraction**: Automatically identifies key people, organizations, and locations
- **Related Topics**: Suggests related Wikipedia articles for further reading
- **Difficulty Levels**: Questions categorized as easy, medium, or hard

## Tech Stack

### Frontend
- React 18 with TypeScript
- Vite for development and building
- Tailwind CSS for styling
- Lucide React for icons

### Backend
- Supabase Edge Functions (TypeScript/Deno runtime)
- Wikipedia content scraping
- Google Gemini API for LLM-powered quiz generation

### Database
- Supabase (PostgreSQL)
- Tables: `wiki_articles`, `quiz_questions`, `related_topics`
- Row Level Security (RLS) enabled

## Project Structure

```
src/
├── components/
│   ├── GenerateQuizTab.tsx      # Tab 1: Quiz generation UI
│   ├── QuizHistoryTab.tsx       # Tab 2: History view with modal
│   └── QuizDisplay.tsx          # Reusable quiz display component
├── lib/
│   ├── api.ts                   # API client functions
│   └── supabase.ts              # Supabase client initialization
├── types/
│   └── quiz.ts                  # TypeScript type definitions
├── App.tsx                      # Main app with tab navigation
└── main.tsx                     # Application entry point

supabase/functions/
├── generate-quiz/               # Edge function for quiz generation
│   └── index.ts
└── quiz-history/                # Edge function for history retrieval
    └── index.ts
```

## API Endpoints

### 1. Generate Quiz
**Endpoint**: `POST /functions/v1/generate-quiz`

**Request Body**:
```json
{
  "url": "https://en.wikipedia.org/wiki/Alan_Turing",
  "gemini_api_key": "optional-api-key"
}
```

**Response**:
```json
{
  "id": "uuid",
  "url": "string",
  "title": "string",
  "summary": "string",
  "key_entities": {
    "people": ["string"],
    "organizations": ["string"],
    "locations": ["string"]
  },
  "sections": ["string"],
  "quiz": [
    {
      "question": "string",
      "options": ["string", "string", "string", "string"],
      "correct_answer": "string",
      "explanation": "string",
      "difficulty": "easy|medium|hard",
      "section": "string"
    }
  ],
  "related_topics": ["string"],
  "cached": false
}
```

### 2. Get Quiz History
**Endpoint**: `GET /functions/v1/quiz-history`

**Response**:
```json
{
  "articles": [
    {
      "id": "uuid",
      "url": "string",
      "title": "string",
      "summary": "string",
      "created_at": "timestamp"
    }
  ]
}
```

### 3. Get Quiz Details
**Endpoint**: `GET /functions/v1/quiz-history?id={article_id}`

**Response**: Same as Generate Quiz response

## Setup Instructions

### Prerequisites
- Node.js 18+ and npm
- Supabase account (free tier works)
- Google Gemini API key (optional, for better quiz quality)

### Installation

1. **Clone and install dependencies**:
```bash
npm install
```

2. **Environment Variables**:
The `.env` file is already configured with Supabase credentials:
```
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_ANON_KEY=your-anon-key
```

3. **Database Setup**:
Database tables and migrations are already deployed via Supabase MCP tools:
- `wiki_articles`: Stores Wikipedia article metadata
- `quiz_questions`: Stores quiz questions
- `related_topics`: Stores suggested related topics

4. **Edge Functions**:
Two Edge Functions are deployed:
- `generate-quiz`: Handles Wikipedia scraping and quiz generation
- `quiz-history`: Retrieves quiz history and details

### Running the Application

**Development Mode**:
```bash
npm run dev
```
The app will be available at `http://localhost:5173`

**Production Build**:
```bash
npm run build
npm run preview
```

## Usage Guide

### Generating a Quiz

1. Navigate to the "Generate Quiz" tab
2. Enter a Wikipedia article URL (e.g., `https://en.wikipedia.org/wiki/Artificial_Intelligence`)
3. (Optional) Enter your Google Gemini API key for better quiz quality
   - Get a free key from [Google AI Studio](https://makersuite.google.com/app/apikey)
   - Without an API key, the system generates demo quizzes based on article structure
4. Click "Generate Quiz"
5. View the generated quiz with:
   - Article summary and metadata
   - Key entities (people, organizations, locations)
   - Quiz questions with multiple choice options
   - Related topics for further reading

### Taking a Quiz

1. On any quiz display, click "Take Quiz" button
2. Select answers for each question
3. Click "Submit Quiz" to see your score
4. View correct answers and explanations
5. Click "Retry Quiz" to try again

### Viewing History

1. Navigate to the "Quiz History" tab
2. Browse all previously generated quizzes in a table
3. Click "View Details" on any quiz to see the full quiz in a modal
4. Click the Wikipedia link to view the original article

## LangChain Prompt Template

The following prompt is used for quiz generation with the Gemini API:

```
Based on the following Wikipedia article about "{title}", generate a quiz with 7 diverse questions.

Article Summary: {summary}
Article Sections: {sections}
Article Content: {content}

Generate a JSON response with:
1. An array of 7 quiz questions with:
   - question: clear, specific question
   - options: array of 4 plausible answer choices
   - correct_answer: the correct answer (must match one option exactly)
   - explanation: brief explanation referencing the article
   - difficulty: 'easy', 'medium', or 'hard'
   - section: which article section this relates to

2. An array of 5 related Wikipedia topics for further reading

Make questions factual, diverse in difficulty, and grounded in the article content. Avoid hallucination.

Respond ONLY with valid JSON in this exact format:
{
  "questions": [...],
  "related_topics": [...]
}
```

## Sample Data

### Example Wikipedia URLs for Testing:
1. `https://en.wikipedia.org/wiki/Alan_Turing`
2. `https://en.wikipedia.org/wiki/Artificial_Intelligence`
3. `https://en.wikipedia.org/wiki/Albert_Einstein`
4. `https://en.wikipedia.org/wiki/Climate_Change`
5. `https://en.wikipedia.org/wiki/World_War_II`

### Expected Output Structure:
See the API Endpoints section above for detailed JSON response structures.

## Features Implementation

### ✅ Implemented Features
- Wikipedia content scraping with BeautifulSoup-style parsing
- LLM integration (Google Gemini API)
- PostgreSQL database with Supabase
- Quiz generation with 5-10 questions
- Difficulty levels (easy, medium, hard)
- Related topics suggestions
- Key entity extraction
- Two-tab interface (Generate/History)
- Modal for quiz details
- Caching system (duplicate URL detection)
- Interactive "Take Quiz" mode
- Real-time scoring
- Answer explanations
- Responsive design

### 🎁 Bonus Features Included
- ✅ "Take Quiz" mode with user scoring
- ✅ URL validation and preview
- ✅ Caching to prevent duplicate scraping
- ✅ Section-wise question organization
- ✅ Clean, minimal, modern UI design
- ✅ Mobile-responsive layout

## Database Schema

### wiki_articles
- `id` (uuid, primary key)
- `url` (text, unique)
- `title` (text)
- `summary` (text)
- `sections` (jsonb)
- `key_entities` (jsonb)
- `raw_content` (text)
- `created_at`, `updated_at` (timestamptz)

### quiz_questions
- `id` (uuid, primary key)
- `article_id` (uuid, foreign key)
- `question` (text)
- `options` (jsonb)
- `correct_answer` (text)
- `explanation` (text)
- `difficulty` (text)
- `section` (text)
- `order_index` (integer)
- `created_at` (timestamptz)

### related_topics
- `id` (uuid, primary key)
- `article_id` (uuid, foreign key)
- `topic` (text)
- `relevance_score` (numeric)
- `created_at` (timestamptz)

## Error Handling

The application handles:
- Invalid Wikipedia URLs
- Network errors during scraping
- LLM API failures (falls back to demo quiz)
- Missing or malformed data
- Database connection issues

## Security

- Row Level Security (RLS) enabled on all tables
- Public read access (no authentication required for demo)
- Write access restricted to service role (Edge Functions only)
- API keys never exposed in client code
- CORS properly configured on all endpoints

## License

This project was created as a technical assessment for DeepKlarity Technologies.

## Credits

Built with:
- React & TypeScript
- Supabase (Database & Edge Functions)
- Google Gemini API (LLM)
- Tailwind CSS (Styling)
- Lucide React (Icons)
