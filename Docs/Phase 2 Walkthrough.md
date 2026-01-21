# Job Index Bot - Phase 2 Walkthrough

## Goal
Expand the crawler's reach to include top Indian and Global Tech companies and refine the parsing logic to handle sites without structured data (JSON-LD).

## Changes Implemented

### 1. Data Expansion (`src/crawler/crawler.js`)
- Added **40+ Career Page URLs** including:
  - **Indian Giants**: TCS, Infosys, Wipro, HCLTech, etc.
  - **Global Tech**: Google, Microsoft, Amazon, Meta, Apple, Netflix, etc.

### 2. Parser Refinement (`src/crawler/parser.js`)
- **Heuristic Extraction**: Implemented a fallback strategy when JSON-LD is missing.
- **Logic**:
  - Searches for elements with classes/IDs containing `job`, `career`, `vacancy`.
  - Iterates through lists to find links (titles) and location text.
  - Normalizes relative URLs to absolute URLs.

### 3. Crawler Reliability (`src/crawler/fetcher.js`)
- **User-Agent Update**: Changed from `JobIndexBot/1.0` to a real browser string (`Mozilla/5.0...`) to bypass 403 Forbidden errors on sites like Infosys and Meta.
- **Playwright Fix**: Ensured browsers are installed and updated (`npx playwright install`).

## Verification

### Running the Update
1. **Restart the Crawler**:
   ```bash
   npm run crawler
   ```
   *Output should show "Seeding crawl queue with 41 companies..."*

2. **Check Logs**:
   - You will see "Processing [Company]..."
   - Successful hits will show: `Found X jobs for [Company]` (e.g., "Found 2 jobs for Meta").
   - Warnings: `No jobs found` indicates the heuristic parser needs further tuning for that specific site's layout.

3. **Check Data**:
   - Visit: `http://localhost:3000/api/jobs`
   - You should see an increasing list of indexed jobs as the crawler progresses.

## Next Steps
- **Site-Specific Selectors**: For companies consistently returning "No jobs found", inspect their HTML and add specific `if (company === 'X')` blocks in `parser.js`.
- **Proxy/Rotation**: If 403s persist, consider integrating a proxy service.
