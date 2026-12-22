import { researchTopicWeb } from './smartNotesResearch.service.js';

// Build recall exercises only from the chosen material or a matched topic.
export async function recallExercises(ctx, topic, count, research = '') {
  let text = ctx.contextText;
  if (!text && topic) {
    const snapshotsDisabled = String(process.env.DISABLE_LOCAL_SNAPSHOTS || '').toLowerCase() === 'true';
    if (!snapshotsDisabled) {
      const { geminiRAGService } = await import('./geminiRAG.service.js');
      const term = topic.trim().toLowerCase();
      const matches = geminiRAGService.questions.filter(q =>
        q.expectedAnswer && q.question?.toLowerCase().includes(term)
      );
      text = matches.slice(0, count).map(q => q.expectedAnswer).join('\n');
    }
    if (!text) {
      const refs = research || (await researchTopicWeb(topic).catch(() => null))?.context;
      text = (refs || '').replace(/^.*https?:\/\/.*$/gm, '');
    }
  }

  const sentences = text.replace(/^\[Source \d+ .*?\]:/gm, '').split(/(?<=[.!?])\s+|\n+/)
    .map(s => s.trim()).filter(s => s.length >= 20 && s.length <= 320);
  const words = s => s.match(/[\p{L}][\p{L}\p{M}0-9-]{3,}/gu) || [];
  const vocabulary = [...new Set(sentences.flatMap(words))];
  const seen = new Set();
  const items = [];
  for (const sentence of sentences) {
    const answer = words(sentence).sort((a, b) => b.length - a.length)
      .find(word => !seen.has(word.toLowerCase()));
    if (!answer) continue;
    seen.add(answer.toLowerCase());
    const options = vocabulary.filter(w => !sentence.toLowerCase().includes(w.toLowerCase())).slice(0, 3);
    const correctIndex = Math.floor(Math.random() * (options.length + 1));
    options.splice(correctIndex, 0, answer);
    const question = sentence.replaceAll(answer, '_____');
    items.push({ front: question, back: answer, question, options, correctIndex, explanation: sentence });
    if (items.length >= count) break;
  }
  return items;
}
