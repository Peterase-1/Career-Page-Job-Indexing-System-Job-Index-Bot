CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS indexed_jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_name TEXT NOT NULL,
    title TEXT NOT NULL,
    location TEXT,
    experience TEXT,
    apply_url TEXT NOT NULL,
    source_url TEXT NOT NULL,
    job_hash TEXT UNIQUE NOT NULL,
    first_seen TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_seen TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE INDEX IF NOT EXISTS idx_indexed_jobs_company_name ON indexed_jobs(company_name);
CREATE INDEX IF NOT EXISTS idx_indexed_jobs_location ON indexed_jobs(location);
