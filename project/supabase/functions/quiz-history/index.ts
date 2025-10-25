import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const url = new URL(req.url);
    const articleId = url.searchParams.get('id');

    if (articleId) {
      // Fetch specific article with questions and topics
      const { data: article, error: articleError } = await supabase
        .from('wiki_articles')
        .select('*')
        .eq('id', articleId)
        .single();

      if (articleError || !article) {
        return new Response(
          JSON.stringify({ error: 'Article not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data: questions } = await supabase
        .from('quiz_questions')
        .select('*')
        .eq('article_id', articleId)
        .order('order_index');

      const { data: topics } = await supabase
        .from('related_topics')
        .select('*')
        .eq('article_id', articleId);

      return new Response(
        JSON.stringify({
          id: article.id,
          url: article.url,
          title: article.title,
          summary: article.summary,
          key_entities: article.key_entities,
          sections: article.sections,
          quiz: questions || [],
          related_topics: topics?.map(t => t.topic) || [],
          created_at: article.created_at
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch all articles (history list)
    const { data: articles, error } = await supabase
      .from('wiki_articles')
      .select('id, url, title, summary, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    return new Response(
      JSON.stringify({ articles: articles || [] }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error fetching quiz history:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Failed to fetch quiz history',
        details: error instanceof Error ? error.message : 'Unknown error'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});