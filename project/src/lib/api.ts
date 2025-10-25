import { QuizData, ArticleListItem } from '../types/quiz';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export async function generateQuiz(url: string, geminiApiKey?: string): Promise<QuizData> {
  const apiUrl = `${SUPABASE_URL}/functions/v1/generate-quiz`;

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ url, gemini_api_key: geminiApiKey })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to generate quiz');
  }

  return response.json();
}

export async function fetchQuizHistory(): Promise<ArticleListItem[]> {
  const apiUrl = `${SUPABASE_URL}/functions/v1/quiz-history`;

  const response = await fetch(apiUrl, {
    headers: {
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
    }
  });

  if (!response.ok) {
    throw new Error('Failed to fetch quiz history');
  }

  const data = await response.json();
  return data.articles;
}

export async function fetchQuizById(id: string): Promise<QuizData> {
  const apiUrl = `${SUPABASE_URL}/functions/v1/quiz-history?id=${id}`;

  const response = await fetch(apiUrl, {
    headers: {
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
    }
  });

  if (!response.ok) {
    throw new Error('Failed to fetch quiz details');
  }

  return response.json();
}
