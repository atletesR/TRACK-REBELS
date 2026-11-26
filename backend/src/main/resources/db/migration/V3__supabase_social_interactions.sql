CREATE TABLE public.content_interactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_type TEXT NOT NULL CHECK (content_type IN ('POST', 'EVENT', 'CHALLENGE', 'COMMUNITY')),
    content_id TEXT NOT NULL CHECK (char_length(btrim(content_id)) BETWEEN 1 AND 160),
    action TEXT NOT NULL CHECK (action IN ('LIKE', 'SAVE', 'JOIN', 'ACCEPT')),
    user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_content_interaction_action
        CHECK (
            (content_type = 'POST' AND action IN ('LIKE', 'SAVE'))
            OR (content_type = 'EVENT' AND action = 'JOIN')
            OR (content_type = 'CHALLENGE' AND action = 'ACCEPT')
            OR (content_type = 'COMMUNITY' AND action = 'JOIN')
        ),
    CONSTRAINT uk_content_interaction_user
        UNIQUE (content_type, content_id, action, user_id)
);

CREATE INDEX idx_content_interactions_lookup
    ON public.content_interactions (content_type, content_id, action);

ALTER TABLE public.content_interactions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.content_interactions FROM PUBLIC, anon, authenticated, service_role;

CREATE POLICY content_interactions_select_own
    ON public.content_interactions
    FOR SELECT
    TO authenticated
    USING ((SELECT auth.uid()) = user_id);

CREATE POLICY content_interactions_insert_own
    ON public.content_interactions
    FOR INSERT
    TO authenticated
    WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY content_interactions_delete_own
    ON public.content_interactions
    FOR DELETE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id);

GRANT SELECT, INSERT, DELETE ON TABLE public.content_interactions TO authenticated;

CREATE TABLE public.post_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id TEXT NOT NULL CHECK (char_length(btrim(post_id)) BETWEEN 1 AND 160),
    user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    author_name TEXT NOT NULL CHECK (char_length(btrim(author_name)) BETWEEN 1 AND 80),
    body TEXT NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_post_comments_post_created
    ON public.post_comments (post_id, created_at);

ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.post_comments FROM PUBLIC, anon, authenticated, service_role;

CREATE POLICY post_comments_read
    ON public.post_comments
    FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY post_comments_insert_own
    ON public.post_comments
    FOR INSERT
    TO authenticated
    WITH CHECK ((SELECT auth.uid()) = user_id);

GRANT SELECT (id, post_id, author_name, body, created_at)
    ON TABLE public.post_comments TO anon, authenticated;
GRANT INSERT (post_id, author_name, body)
    ON TABLE public.post_comments TO authenticated;
