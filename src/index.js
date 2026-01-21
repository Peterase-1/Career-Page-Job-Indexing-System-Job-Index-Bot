// This file is the main entry point if we want to run both or choose mode.
// For now, it defaults to running the API server.
// The crawler is best run as a separate process (npm run crawler),
// but we could spawn it here if desired.

const args = process.argv.slice(2);

if (args.includes('--crawler')) {
  require('./crawler/crawler');
} else {
  require('./api/server');
}
