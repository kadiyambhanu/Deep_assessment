import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface WikiContent {
  title: string;
  summary: string;
  sections: string[];
  key_entities: {
    people: string[];
    organizations: string[];
    locations: string[];
  };
  content: string;
}

interface QuizQuestion {
  question: string;
  options: string[];
  correct_answer: string;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  section?: string;
}

interface GenerateQuizRequest {
  url: string;
  gemini_api_key?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { url, gemini_api_key } = await req.json() as GenerateQuizRequest;

    if (!url) {
      return new Response(
        JSON.stringify({ error: 'Wikipedia URL is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate Wikipedia URL
    if (!url.includes('wikipedia.org/wiki/')) {
      return new Response(
        JSON.stringify({ error: 'Invalid Wikipedia URL. Must be a wikipedia.org/wiki/ URL' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Check if article already exists
    const { data: existingArticle } = await supabase
      .from('wiki_articles')
      .select('*')
      .eq('url', url)
      .maybeSingle();

    if (existingArticle) {
      // Return existing quiz
      const { data: questions } = await supabase
        .from('quiz_questions')
        .select('*')
        .eq('article_id', existingArticle.id)
        .order('order_index');

      const { data: topics } = await supabase
        .from('related_topics')
        .select('*')
        .eq('article_id', existingArticle.id);

      return new Response(
        JSON.stringify({
          id: existingArticle.id,
          url: existingArticle.url,
          title: existingArticle.title,
          summary: existingArticle.summary,
          key_entities: existingArticle.key_entities,
          sections: existingArticle.sections,
          quiz: questions,
          related_topics: topics?.map(t => t.topic) || [],
          cached: true
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Scrape Wikipedia content
    const wikiContent = await scrapeWikipedia(url);

    if (!wikiContent) {
      return new Response(
        JSON.stringify({ error: 'Failed to scrape Wikipedia article' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate quiz using LLM
    const quizData = await generateQuizWithLLM(wikiContent, gemini_api_key);

    // Store in database
    const { data: article, error: articleError } = await supabase
      .from('wiki_articles')
      .insert({
        url: url,
        title: wikiContent.title,
        summary: wikiContent.summary,
        sections: wikiContent.sections,
        key_entities: wikiContent.key_entities,
        raw_content: wikiContent.content.substring(0, 50000) // Limit size
      })
      .select()
      .single();

    if (articleError) {
      throw articleError;
    }

    // Insert quiz questions
    const questionsToInsert = quizData.questions.map((q, idx) => ({
      article_id: article.id,
      question: q.question,
      options: q.options,
      correct_answer: q.correct_answer,
      explanation: q.explanation,
      difficulty: q.difficulty,
      section: q.section,
      order_index: idx
    }));

    const { data: questions } = await supabase
      .from('quiz_questions')
      .insert(questionsToInsert)
      .select();

    // Insert related topics
    const topicsToInsert = quizData.related_topics.map(topic => ({
      article_id: article.id,
      topic: topic
    }));

    await supabase
      .from('related_topics')
      .insert(topicsToInsert);

    const { data: topics } = await supabase
      .from('related_topics')
      .select('*')
      .eq('article_id', article.id);

    return new Response(
      JSON.stringify({
        id: article.id,
        url: article.url,
        title: article.title,
        summary: article.summary,
        key_entities: article.key_entities,
        sections: article.sections,
        quiz: questions,
        related_topics: topics?.map(t => t.topic) || [],
        cached: false
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error generating quiz:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Failed to generate quiz', 
        details: error instanceof Error ? error.message : 'Unknown error'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function scrapeWikipedia(url: string): Promise<WikiContent | null> {
  try {
    const response = await fetch(url);
    const html = await response.text();

    // Extract title
    const titleMatch = html.match(/<title>(.+?) - Wikipedia<\/title>/);
    const title = titleMatch ? titleMatch[1] : 'Unknown';

    // Extract first paragraph as summary
    const summaryMatch = html.match(/<p[^>]*>([^<]+(?:<[^>]+>[^<]*<\/[^>]+>[^<]*)*?)<\/p>/);
    let summary = summaryMatch ? summaryMatch[1].replace(/<[^>]+>/g, '').trim() : '';
    summary = summary.substring(0, 500);

    // Extract sections
    const sectionMatches = html.matchAll(/<span class="mw-headline"[^>]*>([^<]+)<\/span>/g);
    const sections: string[] = [];
    for (const match of sectionMatches) {
      sections.push(match[1]);
    }

    // Extract main content
    const contentMatch = html.match(/<div id="mw-content-text"[^>]*>([\s\S]*?)<div id="catlinks"/i);
    let content = contentMatch ? contentMatch[1] : '';
    
    // Clean HTML tags but keep text
    content = content.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
    content = content.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
    content = content.replace(/<[^>]+>/g, ' ');
    content = content.replace(/\s+/g, ' ').trim();
    content = content.substring(0, 10000); // Limit for LLM processing

    // Simple entity extraction (basic pattern matching)
    const peopleMatches = content.matchAll(/\b([A-Z][a-z]+ [A-Z][a-z]+)\b/g);
    const people = Array.from(new Set(Array.from(peopleMatches).map(m => m[1]))).slice(0, 10);

    return {
      title,
      summary,
      sections: sections.slice(0, 15),
      key_entities: {
        people: people,
        organizations: [],
        locations: []
      },
      content
    };
  } catch (error) {
    console.error('Error scraping Wikipedia:', error);
    return null;
  }
}

async function generateQuizWithLLM(
  wikiContent: WikiContent,
  apiKey?: string
): Promise<{ questions: QuizQuestion[]; related_topics: string[] }> {
  // If no API key provided, return mock data
  if (!apiKey) {
    return generateMockQuiz(wikiContent);
  }

  try {
    const prompt = `Based on the following Wikipedia article about "${wikiContent.title}", generate a quiz with 7 diverse questions.

Article Summary: ${wikiContent.summary}

Article Sections: ${wikiContent.sections.join(', ')}

Article Content: ${wikiContent.content}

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
  "questions": [
    {
      "question": "...",
      "options": ["...", "...", "...", "..."],
      "correct_answer": "...",
      "explanation": "...",
      "difficulty": "easy",
      "section": "..."
    }
  ],
  "related_topics": ["...", "...", "...", "...", "..."]
}`;

    const response = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=' + apiKey,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 2048,
          }
        })
      }
    );

    const data = await response.json();
    
    if (!data.candidates || !data.candidates[0]?.content?.parts?.[0]?.text) {
      console.error('Invalid Gemini API response:', data);
      return generateMockQuiz(wikiContent);
    }

    const text = data.candidates[0].content.parts[0].text;
    
    // Extract JSON from response (may be wrapped in markdown code blocks)
    const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/\{[\s\S]*\}/);
    const jsonText = jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : text;
    
    const result = JSON.parse(jsonText);
    return result;

  } catch (error) {
    console.error('Error calling Gemini API:', error);
    return generateMockQuiz(wikiContent);
  }
}

function generateMockQuiz(wikiContent: WikiContent): { questions: QuizQuestion[]; related_topics: string[] } {
  // Generate mock quiz based on article content
  const questions: QuizQuestion[] = [
    {
      question: `What is the main topic of the article about ${wikiContent.title}?`,
      options: [
        wikiContent.title,
        'Alternative topic A',
        'Alternative topic B',
        'Alternative topic C'
      ],
      correct_answer: wikiContent.title,
      explanation: 'This is the main subject of the Wikipedia article.',
      difficulty: 'easy',
      section: wikiContent.sections[0]
    },
    {
      question: `Which section is covered in the ${wikiContent.title} article?`,
      options: [
        wikiContent.sections[0] || 'Introduction',
        'Fictional section A',
        'Fictional section B',
        'Fictional section C'
      ],
      correct_answer: wikiContent.sections[0] || 'Introduction',
      explanation: 'This section is explicitly mentioned in the article structure.',
      difficulty: 'medium',
      section: wikiContent.sections[0]
    }
  ];

  // Generate additional questions if we have more sections
  for (let i = 1; i < Math.min(6, wikiContent.sections.length); i++) {
    questions.push({
      question: `The article discusses ${wikiContent.sections[i]}. True or False?`,
      options: ['True', 'False', 'Not mentioned', 'Unclear'],
      correct_answer: 'True',
      explanation: `The article includes a section on "${wikiContent.sections[i]}".`,
      difficulty: i < 3 ? 'easy' : 'medium',
      section: wikiContent.sections[i]
    });
  }

  const related_topics = [
    ...wikiContent.sections.slice(0, 3),
    'Related Topic 1',
    'Related Topic 2'
  ];

  return { questions, related_topics };
}