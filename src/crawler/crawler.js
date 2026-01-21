const { Queue, Worker } = require('bullmq');
const cron = require('node-cron');
const processJob = require('./processor');
require('dotenv').config();

// Redis connection
const connection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379
};

const crawlQueue = new Queue('crawl-queue', { connection });

const worker = new Worker('crawl-queue', async job => {
  await processJob(job);
}, { connection });

worker.on('completed', job => {
  console.log(`Job ${job.id} completed!`);
});

worker.on('failed', (job, err) => {
  console.log(`Job ${job.id} failed with ${err.message}`);
});

// Seed function
const companies = [
  // Indian IT Companies
  { name: 'TCS', url: 'https://www.tcs.com/careers' },
  { name: 'Infosys', url: 'https://careers.infosys.com/home' },
  { name: 'Wipro', url: 'https://careers.wipro.com/' },
  { name: 'HCLTech', url: 'https://www.hcltech.com/careers' },
  { name: 'Tech Mahindra', url: 'https://careers.techmahindra.com/' },
  { name: 'LTIMindtree', url: 'https://www.ltimindtree.com/careers/' },
  { name: 'Cognizant', url: 'https://careers.cognizant.com/global-en/' },
  { name: 'Capgemini India', url: 'https://www.capgemini.com/careers/' },
  { name: 'Persistent Systems', url: 'https://www.persistentsystems.com/careers-center/' },
  { name: 'Mphasis', url: 'https://www.mphasis.com/careers.html' },
  { name: 'Hexaware', url: 'https://hexaware.com/careers/' },
  { name: 'Coforge', url: 'https://www.coforge.com/careers' },
  { name: 'L&T Technology Services', url: 'https://www.ltts.com/careers' },
  { name: 'Oracle Financial Services', url: 'https://www.oracle.com/careers/' },
  { name: 'Zensar', url: 'https://www.zensar.com/careers' },
  { name: 'Cyient', url: 'https://www.cyient.com/careers' },
  { name: 'Birlasoft', url: 'https://www.birlasoft.com/careers' },
  { name: 'ITC Infotech', url: 'https://www.itcinfotech.com/careers/' },
  { name: 'Quess Corp', url: 'https://www.quesscorp.com/careers/' },
  { name: 'Accenture India', url: 'https://www.accenture.com/in-en/careers' },
  { name: 'Genpact', url: 'https://www.genpact.com/careers' },

  // Global Top Tech Companies
  { name: 'Google', url: 'https://careers.google.com' },
  { name: 'Microsoft', url: 'https://careers.microsoft.com' },
  { name: 'Amazon', url: 'https://www.amazon.jobs/' },
  { name: 'Meta', url: 'https://www.metacareers.com/' },
  { name: 'Apple', url: 'https://jobs.apple.com' },
  { name: 'Netflix', url: 'https://jobs.netflix.com' },
  { name: 'Tesla', url: 'https://www.tesla.com/careers' },
  { name: 'IBM', url: 'https://www.ibm.com/careers/' },
  { name: 'Oracle', url: 'https://www.oracle.com/careers/' },
  { name: 'SAP', url: 'https://www.sap.com/careers.html' },
  { name: 'Salesforce', url: 'https://www.salesforce.com/company/careers/' },
  { name: 'Adobe', url: 'https://www.adobe.com/careers.html' },
  { name: 'Intel', url: 'https://www.intel.com/content/www/us/en/jobs/careers.html' },
  { name: 'Cisco', url: 'https://jobs.cisco.com' },
  { name: 'NVIDIA', url: 'https://www.nvidia.com/en-us/about-nvidia/careers/' },
  { name: 'AMD', url: 'https://www.amd.com/en/corporate/careers.html' },
  { name: 'Uber', url: 'https://www.uber.com/us/en/careers/' },
  { name: 'Airbnb', url: 'https://careers.airbnb.com' },
  { name: 'Lyft', url: 'https://www.lyft.com/careers' },
  { name: 'LinkedIn', url: 'https://careers.linkedin.com/' }
];

async function seedQueue() {
  console.log(`Seeding crawl queue with ${companies.length} companies...`);
  for (const company of companies) {
    await crawlQueue.add('crawl-job', {
      companyName: company.name,
      url: company.url
    });
  }
}

// Schedule: Run every 6 hours
cron.schedule('0 */6 * * *', () => {
  console.log('Running scheduled crawl...');
  seedQueue();
});

// Run strictly on startup for dev/testing
console.log('Crawler service started. Running initial seed...');
seedQueue();

// Keep process alive
process.on('SIGINT', async () => {
  await worker.close();
  await crawlQueue.close();
  process.exit(0);
});
