# Job Index Bot - Phase 1 Walkthrough

## Completed Implementation
I have implemented the Job Index Indexing System as per the technical specification.

### 1. Architecture
- **Database**: PostgreSQL with `indexed_jobs` table.
- **Crawler**:
  - **Fetcher**: Handles static (Axios) and dynamic (Playwright) fetching.
  - **Parser**: Extracts JSON-LD or falls back to basic heuristics.
  - **Queue**: BullMQ with Redis for job management.
  - **Scheduler**: Node-cron for periodic crawling.
- **API**: Express.js server exposing `GET /api/jobs` and `GET /api/jobs/:id`.

### 2. Setup & Execution

#### Prerequisites
- Node.js
- Docker & Docker Compose

#### Steps
1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Start Infrastructure (Postgres & Redis)**:
   ```bash
   docker-compose up -d
   ```

3. **Initialize Database**:
   ```bash
   node src/scripts/init-db.js
   ```
   > **Note**: If you have a local PostgreSQL running, you may need to check `.env` and ensure `DB_PORT` is set to `5433` (or another free port) to avoid conflicts.


4. **Start the Crawler**:
   ```bash
   npm run crawler
   ```

5. **Start the API Server**:
   ```bash
   npm start
   ```

### 3. Verification

#### Check API
- Visit `http://localhost:3000/api/health` -> Should return `{"status":"ok"}`.
- Visit `http://localhost:3000/api/jobs` -> Should return list of jobs (empty initially).

#### Check Crawler
- The crawler logs will show "Seeding crawl queue..." and "Processing ...".
- If it finds jobs (e.g. from the seed URLs), they will be saved to the DB.

## Next Steps
- Add real company URLs to `src/crawler/crawler.js`.
- Refine `src/crawler/parser.js` with specific selectors for target sites if JSON-LD is missing.
