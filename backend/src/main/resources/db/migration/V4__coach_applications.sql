CREATE TABLE public.solicitudes_entrenador (
    id VARCHAR(36) PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
    reviewed_by_user_id BIGINT REFERENCES public.users(id) ON DELETE SET NULL,
    specialty VARCHAR(120) NOT NULL,
    experience_years INTEGER NOT NULL CHECK (experience_years BETWEEN 0 AND 60),
    disciplines VARCHAR(500) NOT NULL,
    bio VARCHAR(2000),
    evidence_path VARCHAR(80) NOT NULL,
    evidence_file_name VARCHAR(255) NOT NULL,
    evidence_content_type VARCHAR(80) NOT NULL CHECK (evidence_content_type IN ('image/jpeg', 'image/png', 'application/pdf')),
    status VARCHAR(16) NOT NULL CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    review_note VARCHAR(1000),
    submitted_at TIMESTAMP NOT NULL,
    reviewed_at TIMESTAMP
);

CREATE INDEX idx_solicitudes_entrenador_status_submitted
    ON public.solicitudes_entrenador (status, submitted_at);
