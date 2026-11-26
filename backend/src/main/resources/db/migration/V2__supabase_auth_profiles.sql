ALTER TABLE public.users
    ALTER COLUMN password DROP NOT NULL;

ALTER TABLE public.users
    ADD COLUMN IF NOT EXISTS auth_user_id VARCHAR(36);

CREATE UNIQUE INDEX IF NOT EXISTS ux_users_auth_user_id
    ON public.users (auth_user_id);
