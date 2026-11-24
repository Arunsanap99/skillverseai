import { interviewIngestionService } from '../services/interviewIngestion.service.js';

console.log('====================================================');
console.log('   SKILLVERSE AI — UNIVERSAL INGESTION PIPELINE     ');
console.log('====================================================');

async function run() {
  const result = await interviewIngestionService.runFullIngestionPipeline();
  console.log('\nPipeline Execution Summary:');
  console.log('---------------------------');
  console.log('Total Questions Ingested:', result.metrics.totalRecordsIngested);
  console.log('Unique Questions:', result.metrics.uniqueQuestionsCount);
  console.log('Duplicates Filtered:', result.metrics.duplicateQuestionsFiltered);
  console.log('Rejected Questions:', result.metrics.rejectedQuestionsCount);
  console.log('\nDistribution across 16 Engineering Roles:');
  console.table(result.metrics.rolesDistribution);
  console.log('\nDifficulty Distribution:');
  console.table(result.metrics.difficultyDistribution);
  console.log('\nSources Distribution:');
  console.table(result.metrics.sourcesDistribution);
  console.log('\nSample Ingested Record (26-field schema):');
  console.log(JSON.stringify(result.sampleQuestions[0], null, 2));

  const firestoreBatchPlan = interviewIngestionService.generateFirestoreBatches(400);
  console.log(`\nFirestore Safe Batch Plan: ${firestoreBatchPlan.totalBatches} batches of <= 400 operations ready for Cloud Firestore.`);
}

run().catch((err) => {
  console.error('Ingestion failed:', err);
  process.exit(1);
});
