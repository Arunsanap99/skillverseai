import test from 'node:test';
import assert from 'node:assert/strict';
import { imageSubject, existingDocumentRequest, studyIntent } from '../../client/src/components/study/studyIntent.js';

import { quizItems } from '../../client/src/components/study/quizItems.js';
import { formatStudyReply, resolveContextualWebQuery, needsWebResearch } from '../src/services/deepResearchEngine.service.js';

const examples = [
  ["chat","how to create a pdf in python"],
  ["chat","quiz mat banao"],
  ["chat","show image processing code"],
  ["research","create a pdf about quiz design"],
  ["image_generation","img genrate kro cat ki"],
  ["image_generation","ek billi ki image banao"],
  ["image_generation","एक बिल्ली की तस्वीर बनाओ"],
  ["image_generation","Generate a realistic image of a garden"],
  ["image_generation","generate image of a mountain"],
  ["image_search","mujhe cat ki photo dikhao"],
  ["image_search","show me photos of Goa"],
  ["chat","image generate mat karo"],
  ["chat","image generate karo mat"],
  ["chat","How to generate an image?"],
  ["chat","what is electric current?"],
  ["chat","Explain open source software"],
  ["chat","What is research methodology?"],
  ["chat","what is a PDF?"],
  ["chat","quiz kya hai?"],
  ["chat","प्रॉम्प्ट क्या है?"],
  ["chat","Explain prompt engineering"],
  ["chat","write Python code for a quiz app"],
  ["chat","Solve 3x + 5 = 20"],
  ["chat","hi kaise ho"],
  ["chat","translate this sentence into Hindi"],
  ["quiz","HTML ke 5 MCQ banao"],
  ["quiz","गणित का क्विज बनाओ"],
  ["quiz","Generate a quiz on photosynthesis"],
  ["quiz","test me on algebra"],
  ["prompt","image ke liye prompt do"],
  ["prompt","Generate a prompt for a quiz"],
  ["prompt","Write a prompt for research"],
  ["research","Who is the current president of France?"],
  ["research","latest AI news"],
  ["research","आज की खबरें"],
  ["research","Find reliable sources about climate change"],
  ["research","make an Excel sheet of country populations"],
  ["research","Open https://example.com"],
  ["research","aaj ka weather batao"],
  ["chat","image generate kaise karu"],
  ["chat","Generate image classification code"],
  ["chat","तस्वीर मत बनाओ"],
  ["chat","what is a quiz?"],
  ["chat","Explain source code"],
  ["image_generation","Can you please generate a photo of a tree?"],
  ["prompt","image generate mat karo sirf prompt do"],
  ["research","latest open source releases"],
  ["research","go to browser and reaserch top urnign platform"],
  ["research","give me best 5 github repo"],
  ["research","recommend open source tools for note taking"],
  ["chat","How do I create a GitHub repository?"],
  ["quiz","give me 3 MCQs without answers"],
  ["chat","What is a prompt?"]
];
for (const [expected, text] of examples) {
  test(text, () => assert.equal(studyIntent(text), expected));
}

test('Prompt blocks contain the prompt only', () => {
  assert.equal(formatStudyReply('Prompt:\n```text\nDesign a garden\n```', 'prompt'), 'Design a garden');
});
test('Quiz answer headings are normalized or omitted as requested', () => {
  const answer = 'Q1\n## Answer key\n1. A';
  assert.equal(formatStudyReply(answer, 'quiz', 'MCQ'), 'Q1\n---ANSWERS---\n1. A');
  assert.equal(formatStudyReply(answer, 'quiz', 'quiz without answers'), 'Q1');
  assert.equal(formatStudyReply(answer, 'quiz', 'answer mat dena'), 'Q1');
});
test('Empty responses cannot become assistant messages', () => {
  assert.throws(() => formatStudyReply('  ', 'chat'), { statusCode: 503 });
});
test('Image selection cannot override an explicit prompt or negative request', () => {
  assert.equal(studyIntent('cat image ke liye prompt do', 'image_generation'), 'prompt');
  assert.equal(studyIntent('image mat banao', 'image_generation'), 'chat');
});

test('MCQs and written questions keep separate options and answers', () => {
  const items = quizItems('1. Pick one\nA) Red\nB) Blue\n2. [multiple] Select two\nA. Sun\nB. Mars\nC. Moon\n3. Explain',
    '1. B - Blue\n2. A,C - Explanation\n3. Sample answer');
  assert.equal(items.length, 3);
  assert.deepEqual(items[0].correct, ['B']);
  assert.equal(items[0].multiple, false);
  assert.deepEqual(items[1].correct, ['A', 'C']);
  assert.equal(items[1].multiple, true);
  assert.deepEqual(items[2].options, []);
  assert.equal(items[2].answer, 'Sample answer');
});

test('Missing and invalid keys do not create automatic scores', () => {
  const question = '1. Choose\nA) One\nB) Two';
  assert.deepEqual(quizItems(question)[0].correct, []);
  assert.deepEqual(quizItems(question, '1. C')[0].correct, []);
  assert.deepEqual(quizItems('Free-form quiz'), []);
});

test('Convert existing answers only for direct export commands', () => {
  assert.equal(existingDocumentRequest('Iska PDF banao'), 'pdf');
  assert.equal(existingDocumentRequest('इसे पीपीटी में बनाओ'), 'pptx');
  assert.equal(existingDocumentRequest('Convert this to PowerPoint'), 'pptx');
  assert.equal(existingDocumentRequest('Create a PPT about photosynthesis'), '');
  assert.equal(existingDocumentRequest('What is a PDF?'), '');
});

test('An explicit new website replaces the previous target', () => {
  const history = [{ role: 'user', content: 'Read https://example.org/old' }];
  assert.deepEqual(resolveContextualWebQuery('Check https://example.com/new', history).targetUrls, ['https://example.com/new']);
  assert.deepEqual(resolveContextualWebQuery('Check this page', history).targetUrls, ['https://example.org/old']);
});

test('Programming terminology does not trigger unnecessary web searches', () => {
  assert.equal(needsWebResearch('Explain binary search'), false);
  assert.equal(needsWebResearch('What is electric current?'), false);
  assert.equal(needsWebResearch('Search the web for latest AI news'), true);
});

test('Ranked requests search the web and a bare GitHub follow-up keeps the topic', () => {
  const first = 'go to browser and reaserch top urnign platform';
  const second = 'give me best 5 github repo';
  assert.equal(needsWebResearch(first), true);
  assert.equal(needsWebResearch(second), true);
  assert.equal(needsWebResearch('How do I create a GitHub repository?'), false);
  const history = [{ role: 'user', content: first }, { role: 'assistant', content: '[Site](https://example.org)' }];
  const follow = resolveContextualWebQuery(second, history);
  assert.match(follow.resolvedQuery, /earning platform/i);
  assert.match(follow.resolvedQuery, /site:github\.com/);
  assert.deepEqual(follow.targetUrls, []);
  const unrelated = resolveContextualWebQuery('best github repos for learning Python', history);
  assert.match(unrelated.resolvedQuery, /Python/);
  assert.doesNotMatch(unrelated.resolvedQuery, /earning platform/i);
});

test('Ten explicit websites stay in order and repeated links are read once', () => {
  const urls = Array.from({ length: 10 }, (_, i) => 'https://site' + i + '.example.org/');
  assert.deepEqual(resolveContextualWebQuery([urls[0], ...urls].join(' ')).targetUrls, urls);
});

test('A misspelled image follow-up uses the user topic and skips assistant code', () => {
  const conversation = [{ role: 'user', content: 'portfolio builder' }, { role: 'assistant', content: '<html>' }];
  assert.equal(studyIntent('genrate img'), 'image_generation');
  assert.equal(imageSubject('genrate img', { conversation }), 'portfolio builder');
  assert.equal(imageSubject('genrate img', null), '');
  assert.equal(imageSubject('generate image of a boat', { conversation }), 'generate image of a boat');
  assert.equal(studyIntent('genrate img prompt'), 'prompt');
  assert.equal(studyIntent('genrate img using python code'), 'chat');
});
