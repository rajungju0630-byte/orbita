-- 002: priority_recommendations에 context_summary 추가

ALTER TABLE public.priority_recommendations
ADD COLUMN IF NOT EXISTS context_summary TEXT;

