/*
  # Wiki Quiz Generator Database Schema

  ## Overview
  Creates the database structure for storing Wikipedia article quizzes, including article metadata, 
  quiz questions, and related topics for the AI Wiki Quiz Generator application.

  ## New Tables
  
  ### 1. `wiki_articles`
  Stores information about processed Wikipedia articles
  - `id` (uuid, primary key) - Unique identifier
  - `url` (text, unique, not null) - Wikipedia article URL
  - `title` (text, not null) - Article title
  - `summary` (text) - Brief article summary
  - `sections` (jsonb) - Array of section titles from article
  - `key_entities` (jsonb) - Extracted entities (people, organizations, locations)
  - `raw_content` (text) - Scraped HTML/text content
  - `created_at` (timestamptz) - When the article was processed
  - `updated_at` (timestamptz) - Last update timestamp

  ### 2. `quiz_questions`
  Stores individual quiz questions generated for each article
  - `id` (uuid, primary key) - Unique identifier
  - `article_id` (uuid, foreign key) - References wiki_articles
  - `question` (text, not null) - Question text
  - `options` (jsonb, not null) - Array of 4 answer options
  - `correct_answer` (text, not null) - The correct answer
  - `explanation` (text) - Explanation of the answer
  - `difficulty` (text) - Difficulty level: easy, medium, hard
  - `section` (text) - Article section this question relates to
  - `order_index` (integer) - Display order within quiz
  - `created_at` (timestamptz) - When question was generated

  ### 3. `related_topics`
  Stores suggested related Wikipedia topics for further reading
  - `id` (uuid, primary key) - Unique identifier
  - `article_id` (uuid, foreign key) - References wiki_articles
  - `topic` (text, not null) - Related topic name
  - `relevance_score` (numeric) - Optional relevance score
  - `created_at` (timestamptz) - When topic was suggested

  ## Security
  - Enable Row Level Security (RLS) on all tables
  - Public read access for all quiz data (no authentication required for this demo)
  - No write access through RLS (writes only via Edge Functions with service role)

  ## Indexes
  - Index on wiki_articles.url for fast lookup of existing articles
  - Index on quiz_questions.article_id for efficient question retrieval
  - Index on related_topics.article_id for efficient topic retrieval

  ## Important Notes
  - Using JSONB for flexible storage of sections, entities, and options
  - Timestamps default to now() for automatic tracking
  - Cascade deletes ensure data integrity when articles are removed
*/

-- Create wiki_articles table
CREATE TABLE IF NOT EXISTS wiki_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  url text UNIQUE NOT NULL,
  title text NOT NULL,
  summary text,
  sections jsonb DEFAULT '[]'::jsonb,
  key_entities jsonb DEFAULT '{}'::jsonb,
  raw_content text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create quiz_questions table
CREATE TABLE IF NOT EXISTS quiz_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id uuid NOT NULL REFERENCES wiki_articles(id) ON DELETE CASCADE,
  question text NOT NULL,
  options jsonb NOT NULL,
  correct_answer text NOT NULL,
  explanation text,
  difficulty text CHECK (difficulty IN ('easy', 'medium', 'hard')) DEFAULT 'medium',
  section text,
  order_index integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create related_topics table
CREATE TABLE IF NOT EXISTS related_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id uuid NOT NULL REFERENCES wiki_articles(id) ON DELETE CASCADE,
  topic text NOT NULL,
  relevance_score numeric,
  created_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_wiki_articles_url ON wiki_articles(url);
CREATE INDEX IF NOT EXISTS idx_quiz_questions_article_id ON quiz_questions(article_id);
CREATE INDEX IF NOT EXISTS idx_related_topics_article_id ON related_topics(article_id);

-- Enable Row Level Security
ALTER TABLE wiki_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE related_topics ENABLE ROW LEVEL SECURITY;

-- Create policies for public read access (no authentication required for demo)
CREATE POLICY "Public read access to wiki_articles"
  ON wiki_articles
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Public read access to quiz_questions"
  ON quiz_questions
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Public read access to related_topics"
  ON related_topics
  FOR SELECT
  TO anon
  USING (true);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for wiki_articles updated_at
CREATE TRIGGER update_wiki_articles_updated_at
  BEFORE UPDATE ON wiki_articles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();