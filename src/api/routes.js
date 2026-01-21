const express = require('express');
const router = express.Router();
const db = require('../database');

// GET /api/jobs
router.get('/jobs', async (req, res) => {
  try {
    const { company, location, source, limit = 50, offset = 0 } = req.query;

    let queryText = 'SELECT * FROM indexed_jobs WHERE is_active = TRUE';
    const params = [];
    let paramCount = 1;

    if (company) {
      queryText += ` AND company_name ILIKE $${paramCount}`;
      params.push(`%${company}%`);
      paramCount++;
    }

    if (location) {
      queryText += ` AND location ILIKE $${paramCount}`;
      params.push(`%${location}%`);
      paramCount++;
    }

    // Note: 'source' in spec seems to refer to 'source_url' or a concept not fully in schema besides source_url
    // Use source_url for filtering if provided
    if (source) {
      queryText += ` AND source_url ILIKE $${paramCount}`;
      params.push(`%${source}%`);
      paramCount++;
    }

    queryText += ` ORDER BY last_seen DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await db.query(queryText, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// GET /api/jobs/:id
router.get('/jobs/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('SELECT * FROM indexed_jobs WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Format for response as per spec (optional wrapper or direct)
    // Spec shows just the object.
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

module.exports = router;
