export interface QuizQuestion {
  id?: string;
  question: string;
  options: string[];
  correct_answer: string;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  section?: string;
  order_index?: number;
}

export interface KeyEntities {
  people: string[];
  organizations: string[];
  locations: string[];
}

export interface QuizData {
  id: string;
  url: string;
  title: string;
  summary: string;
  key_entities: KeyEntities;
  sections: string[];
  quiz: QuizQuestion[];
  related_topics: string[];
  cached?: boolean;
  created_at?: string;
}

export interface ArticleListItem {
  id: string;
  url: string;
  title: string;
  summary: string;
  created_at: string;
}
