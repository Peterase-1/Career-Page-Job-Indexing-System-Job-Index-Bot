const cheerio = require('cheerio');
const crypto = require('crypto');

class Parser {

  parse(html, url, companyName) {
    // Try Tier 1: JSON-LD first
    const jsonLdData = this.extractJsonLd(html);
    if (jsonLdData.length > 0) {
      return jsonLdData.map(job => this.normalizeJob(job, url, companyName));
    }

    // Fallback to Tier 2: HTML extraction
    return this.extractFromHtml(html, url, companyName);
  }

  extractJsonLd(html) {
    const $ = cheerio.load(html);
    const jobs = [];
    const scripts = $('script[type="application/ld+json"]');
    if (scripts.length > 0) console.log(`Found ${scripts.length} JSON-LD scripts`);

    scripts.each((_, el) => {
      try {
        const content = $(el).html();
        const data = JSON.parse(content);

        if (Array.isArray(data)) {
          data.forEach(item => {
            if (item['@type'] === 'JobPosting') jobs.push(item);
          });
        } else if (data['@type'] === 'JobPosting') {
          jobs.push(data);
        } else if (data['@graph'] && Array.isArray(data['@graph'])) {
          // Sometimes inside @graph
          data['@graph'].forEach(item => {
            if (item['@type'] === 'JobPosting') jobs.push(item);
          })
        }
      } catch (e) {
        // Ignore parse errors
      }
    });
    return jobs;
  }

  extractFromHtml(html, url, companyName) {
    const $ = cheerio.load(html);
    const jobs = [];

    // Common selectors for job lists - this is a heuristic approach
    // 1. Look for lists with 'job', 'career', 'vacancy' in class or id
    const potentialLists = $('ul, div, tr').filter((i, el) => {
      const cls = $(el).attr('class') || '';
      const id = $(el).attr('id') || '';
      return /job|career|vacancy|position|opening/i.test(cls + id);
    });

    if (potentialLists.length > 0) {
      // Try to iterate children
      potentialLists.each((i, list) => {
        // Limit to avoid massive spam if we picked a huge container
        if (i > 5) return;

        $(list).find('li, tr, div').each((j, item) => {
          // Try to find a link (title) and location
          const link = $(item).find('a').first();
          const titleToCheck = link.text().trim() || $(item).find('h1, h2, h3, h4, .title').text().trim();
          const location = $(item).find('.location, .loc, [class*="location"]').text().trim() || 'Remote/Unknown';

          if (titleToCheck && link.attr('href')) {
            let fullUrl = link.attr('href');
            if (!fullUrl.startsWith('http')) {
              try {
                fullUrl = new URL(fullUrl, url).toString();
              } catch (e) { }
            }

            // Heuristic: If title is short enough to be a job title, not a paragraph
            if (titleToCheck.length > 5 && titleToCheck.length < 100) {
              // Deduplicate within this run
              if (!jobs.find(j => j.apply_url === fullUrl)) {
                jobs.push(this.normalizeJob({
                  title: titleToCheck,
                  jobLocation: { name: location },
                  url: fullUrl
                }, url, companyName));
              }
            }
          }
        });
      });
    }

    // If generic heuristics fail, we can add site-specific blocks here
    // if (companyName === 'Infosys') { ... }

    return jobs;
  }

  normalizeJob(rawJob, sourceUrl, companyName) {
    // Map JSON-LD fields to our schema
    const title = rawJob.title;
    const location = rawJob.jobLocation?.address?.addressLocality || rawJob.jobLocation?.name || JSON.stringify(rawJob.jobLocation);
    const applyUrl = rawJob.url || sourceUrl; // Fallback to source URL if specific job URL missing

    // Generate hash
    const hash = crypto.createHash('sha256')
      .update(`${companyName}${title}${location}${applyUrl}`)
      .digest('hex');

    return {
      company_name: companyName,
      title: title,
      location: location,
      experience: null, // Hard to extract reliably from generic JSON-LD without text parsing
      apply_url: applyUrl,
      source_url: sourceUrl,
      job_hash: hash
    };
  }
}

module.exports = new Parser();
