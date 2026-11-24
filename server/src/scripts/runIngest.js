import { runControlledIngestion } from '../services/repoIngestion.service.js';

console.log('--- Initializing Repository Ingestion Pipeline ---');
const dataset = await runControlledIngestion();
console.log(`✓ Processed ${dataset.repositoriesProcessed} Repositories`);
console.log(`✓ Ingested & Deduplicated ${dataset.totalQuestions} Questions`);
console.log('Categories breakdown:', dataset.categoriesCount);
console.log('--- Ingestion Complete ---');

