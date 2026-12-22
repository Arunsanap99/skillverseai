export function quizItems(questions, answers = '') {
  const split = text => text.trim().replace(/\*\*/g, '').split(/^(?:Q\s*)?(\d+)[.)]\s+/gmi);
  const key = split(answers);
  const parts = split(questions);
  if (parts.length < 3 || parts[0].trim()) return [];
  const items = [];
  for (let i = 1; i < parts.length; i += 2) {
    const number = parts[i];
    const lines = parts[i + 1].trim().split(/^\s*([A-H])[.)]\s+/gm);
    const options = [];
    for (let j = 1; j < lines.length; j += 2) {
      options.push({ letter: lines[j], text: lines[j + 1].trim() });
    }
    const answerIndex = key.findIndex((n, idx) => idx % 2 && n === number);
    const answer = answerIndex < 0 ? '' : key[answerIndex + 1].trim();
    const letters = answer.match(/^([A-H](?:\s*,\s*[A-H])*)(?=$|[\s.):\-–—])/i)?.[1];
    const correct = letters?.toUpperCase().split(/\s*,\s*/) || [];
    const multiple = /\[multiple\]|select all that apply/i.test(lines[0]) || correct.length > 1;
    items.push({
      number, label: lines[0].replace(/\[multiple\]/i, '').trim(), options, multiple, answer,
      correct: correct.every(k => options.some(o => o.letter === k)) ? correct : [],
    });
  }
  return items;
}
