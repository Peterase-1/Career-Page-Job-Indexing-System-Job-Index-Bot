const fetcher = require('./fetcher');
const parser = require('./parser');
const db = require('../database');

async function processJob(job) {
  const { url, companyName } = job.data;
  console.log(`Processing ${companyName} at ${url}`);

  try {
    // Step 1: Fetch
    // Try static first
    let result = await fetcher.fetchStatic(url);

    // If static failed or no useful data found (we could implement a better check here), try dynamic
    // For now, let's assume if static returns null, we try dynamic.
    if (!result) {
      console.log(`Static fetch failed for ${url}, trying dynamic...`);
      result = await fetcher.fetchDynamic(url);
    }

    if (!result || !result.html) {
      console.error(`Failed to fetch ${url}`);
      return;
    }

    // Step 2: Parse
    const jobs = parser.parse(result.html, result.url || url, companyName);
    if (jobs.length === 0) {
      console.warn(`No jobs found for ${companyName}. Content length: ${result.html.length}`);
    } else {
      console.log(`Found ${jobs.length} jobs for ${companyName}`);
    }

    // Step 3: Save to DB
    for (const jobData of jobs) {
      try {
        // Check if exists
        const existing = await db.query('SELECT id FROM indexed_jobs WHERE job_hash = $1', [jobData.job_hash]);

        if (existing.rows.length > 0) {
          // Update last_seen
          await db.query('UPDATE indexed_jobs SET last_seen = NOW(), is_active = TRUE WHERE job_hash = $1', [jobData.job_hash]);
        } else {
          // Insert
          await db.query(
            `INSERT INTO indexed_jobs 
                        (company_name, title, location, experience, apply_url, source_url, job_hash) 
                        VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [jobData.company_name, jobData.title, jobData.location, jobData.experience, jobData.apply_url, jobData.source_url, jobData.job_hash]
          );
        }
      } catch (err) {
        console.error(`Error saving job ${jobData.title}:`, err.message);
      }
    }

  } catch (error) {
    console.error(`Error processing ${companyName}:`, error);
    throw error;
  }
}

module.exports = processJob;
