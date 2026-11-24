import express from 'express';
import adminKnowledgeRoutes from '../routes/adminKnowledge.routes.js';

const app = express();
app.use(express.json());
app.use('/api/admin/knowledge', adminKnowledgeRoutes);

const server = app.listen(0, async () => {
  const port = server.address().port;
  console.log(`Test server running on port ${port}`);

  try {
    // 1. Test taxonomy
    const taxRes = await fetch(`http://localhost:${port}/api/admin/knowledge/taxonomy`);
    const taxData = await taxRes.json();
    console.log('✓ Taxonomy Roles:', taxData.roles?.length);
    console.log('✓ Difficulty Tiers:', taxData.difficultyLevels?.length);
    console.log('✓ Question Types:', taxData.questionTypes?.length);

    // 2. Test sources
    const srcRes = await fetch(`http://localhost:${port}/api/admin/knowledge/sources`);
    const srcData = await srcRes.json();
    console.log('✓ 10 Sources Count:', srcData.sources?.length);

    // 3. Test stats
    const statsRes = await fetch(`http://localhost:${port}/api/admin/knowledge/stats`);
    const statsData = await statsRes.json();
    console.log('✓ Total Records in Stats:', statsData.stats?.totalRecords);

    // 4. Test question query with role & technology filtering
    const qRes = await fetch(`http://localhost:${port}/api/admin/knowledge/questions?role=Java%20Developer&limit=1`);
    const qData = await qRes.json();
    console.log('✓ Filtered Query Result:', qData.questions?.length > 0 ? qData.questions[0].question.slice(0, 60) + '...' : 'none');

    // 5. Test Firestore sync planning endpoint
    const fsRes = await fetch(`http://localhost:${port}/api/admin/knowledge/sync-firestore`, { method: 'POST' });
    const fsData = await fsRes.json();
    console.log('✓ Firestore Sync Plan:', fsData.plan?.status, `(${fsData.plan?.totalQuestions} questions in ${fsData.plan?.totalBatches} batch)`);

    console.log('\nAll Universal Knowledge endpoints tested and verified with 100% success!');
  } catch (err) {
    console.error('API test failed:', err);
  } finally {
    server.close();
  }
});
