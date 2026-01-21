const express = require('express');
const router = express.Router();
const db = require('../database');



/**
 * @swagger
 * components:
 *   schemas:
 *     Job:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           description: The auto-generated id of the job
 *         company_name:
 *           type: string
 *           description: Name of the company
 *         title:
 *           type: string
 *           description: Job title
 *         location:
 *           type: string
 *           description: Job location
 *         experience:
 *           type: string
 *           description: Required experience (if available)
 *         apply_url:
 *           type: string
 *           description: URL to apply for the job
 *         source_url:
 *           type: string
 *           description: Source URL where the job was found
 *         first_seen:
 *           type: string
 *           format: date-time
 *         last_seen:
 *           type: string
 *           format: date-time
 */

/**
 * @swagger
 * /api/jobs:
 *   get:
 *     summary: Returns the list of all indexed jobs
 *     tags: [Jobs]
 *     parameters:
 *       - in: query
 *         name: company
 *         schema:
 *           type: string
 *         description: Filter by company name
 *       - in: query
 *         name: location
 *         schema:
 *           type: string
 *         description: Filter by location
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Number of jobs to return
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: Offset for pagination
 *     responses:
 *       200:
 *         description: The list of jobs
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Job'
 */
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

/**
 * @swagger
 * /api/jobs/{id}:
 *   get:
 *     summary: Get a job by ID
 *     tags: [Jobs]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The job ID
 *     responses:
 *       200:
 *         description: The job description
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Job'
 *       404:
 *         description: Job not found
 */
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
