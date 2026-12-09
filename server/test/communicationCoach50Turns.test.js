import test from 'node:test';
import assert from 'node:assert/strict';
import { CommunicationCoachService } from '../src/services/communicationCoach.service.js';

const CONVERSATIONS = [
  // 1. Exact prompt expected flow (4 turns)
  {
    name: 'Morning routine & poha flow',
    topic: 'Daily Conversation',
    turns: [
      { user: "Let's talk about daily conversation.", expectMistake: false, expectReplyRegex: /(how was your (day|morning)|what did you do this morning)/i },
      { user: 'Today I wake up at 8.', expectMistake: true, expectCorrRegex: /woke up/i },
      { user: 'Yes, I eat poha.', expectMistake: true, expectCorrRegex: /ate poha/i },
      { user: 'No, my mother make it.', expectMistake: true, expectCorrRegex: /made it/i },
    ],
  },
  // 2. College & lunch (4 turns)
  {
    name: 'College & lunch',
    topic: 'Daily Conversation',
    turns: [
      { user: 'I went to college at 9 AM today.', expectMistake: false },
      { user: 'Today in class we discussed about DBMS.', expectMistake: true, expectCorrRegex: /discussed DBMS/i },
      { user: 'Then I had lunch with one of my friend.', expectMistake: true, expectCorrRegex: /one of my friends/i },
      { user: 'Yes, we ate rajma chawal at the canteen.', expectMistake: false },
    ],
  },
  // 3. Gym & fitness (4 turns)
  {
    name: 'Gym & workout',
    topic: 'Morning Routine',
    turns: [
      { user: 'I went to the gym today morning.', expectMistake: true, expectCorrRegex: /this morning/i },
      { user: 'I worked out for 45 minutes.', expectMistake: false },
      { user: 'After that I am feeling very tired.', expectMistake: false },
      { user: 'Yes, I drank water and rested.', expectMistake: false },
    ],
  },
  // 4. Friends & shopping (4 turns)
  {
    name: 'Friends & shopping',
    topic: 'Weekend Plans',
    turns: [
      { user: 'Yesterday I go to the mall with my cousin brother.', expectMistake: true, expectCorrRegex: /went.*cousin/i },
      { user: 'We did some shopping for a wedding.', expectMistake: false },
      { user: 'I bought a new shirt and shoes.', expectMistake: false },
      { user: 'My friends liked the blue shirt.', expectMistake: false },
    ],
  },
  // 5. Job interview & workplace (5 turns)
  {
    name: 'Interview & workplace English',
    topic: 'Job Interview Prep',
    turns: [
      { user: 'Myself Rohan from Pune.', expectMistake: true, expectCorrRegex: /My name is Rohan/i },
      { user: 'I have an interview at TCS tomorrow.', expectMistake: false },
      { user: 'I will revert back to HR by evening.', expectMistake: true, expectCorrRegex: /reply/i },
      { user: 'Can you explain me how to answer strengths?', expectMistake: true, expectCorrRegex: /explain to me/i },
      { user: 'I am practicing my self-introduction daily.', expectMistake: false },
    ],
  },
  // 6. Emotions: sad, tired, excited, confused (4 turns)
  {
    name: 'Emotional awareness',
    topic: 'Daily Conversation',
    turns: [
      { user: 'I feel a bit sad about my test score.', expectMistake: false, expectEmotion: 'sad' },
      { user: 'I am also super tired from studying.', expectMistake: false, expectEmotion: 'tired' },
      { user: 'Wait, I just got selected for the hackathon!', expectMistake: false, expectEmotion: 'excited' },
      { user: "I'm confused about what to build first.", expectMistake: false, expectEmotion: 'confused' },
    ],
  },
  // 7. Short answers & food/dinner (5 turns)
  {
    name: 'Short answers & dinner',
    topic: 'Daily Conversation',
    turns: [
      { user: 'Good evening!', expectMistake: false },
      { user: "I didn't ate lunch properly.", expectMistake: true, expectCorrRegex: /didn't eat/i },
      { user: 'At 2 PM.', expectMistake: false },
      { user: 'For dinner I had dosa and chutney.', expectMistake: false },
      { user: 'It was much better than yesterday.', expectMistake: false },
    ],
  },
  // 8. Common grammar traps (5 turns)
  {
    name: 'Common grammar traps',
    topic: 'Daily Conversation',
    turns: [
      { user: 'I didn’t went to class yesterday.', expectMistake: true, expectCorrRegex: /didn't go|didn’t go/i },
      { user: 'She go to the library every evening.', expectMistake: true, expectCorrRegex: /she goes/i },
      { user: 'He go for a walk at 6 AM.', expectMistake: true, expectCorrRegex: /he goes/i },
      { user: 'I ate a apple before leaving.', expectMistake: true, expectCorrRegex: /an apple/i },
      { user: 'My sister is a engineer in Bengaluru.', expectMistake: true, expectCorrRegex: /an engineer/i },
    ],
  },
  // 9. More Indian-English phrasing fixes (5 turns)
  {
    name: 'Indian-English phrasing',
    topic: 'Daily Conversation',
    turns: [
      { user: 'I very like playing cricket on Sundays.', expectMistake: true, expectCorrRegex: /really like/i },
      { user: 'This practice is more better than reading rules.', expectMistake: true, expectCorrRegex: /much better/i },
      { user: 'Yesterday night I watched a movie.', expectMistake: true, expectCorrRegex: /last night/i },
      { user: 'I am trying to cope up with tight deadlines.', expectMistake: true, expectCorrRegex: /cope with/i },
      { user: 'I am enjoying speaking English every day.', expectMistake: false },
    ],
  },
  // 10. Weekend, Hindi-on-request & detailed exception (5 turns)
  {
    name: 'Weekend, Hindi & detailed request',
    topic: 'Weekend Plans',
    turns: [
      { user: 'What are good weekend plans?', expectMistake: false },
      { user: 'I plan to meet my friends on Saturday.', expectMistake: false },
      { user: 'We might watch a cricket match.', expectMistake: false },
      { user: 'Please explain in Hindi how to use woke up.', expectMistake: false, isDetailed: true },
      { user: 'Explain in detail why past tense matters here.', expectMistake: false, isDetailed: true },
    ],
  },
  // 11. Extra daily continuity (5 turns -> total 50 turns!)
  {
    name: 'Evening wind-down',
    topic: 'Daily Conversation',
    turns: [
      { user: 'I finished all my work on time today.', expectMistake: false },
      { user: 'I had cutting chai with my roommate.', expectMistake: false },
      { user: 'Then we walked near the metro station.', expectMistake: false },
      { user: 'Now I am planning to read a book.', expectMistake: false },
      { user: 'Good night and talk tomorrow!', expectMistake: false },
    ],
  },
];

test('50 realistic multi-turn conversations obey grammar, length, single-question, and continuity rules', async () => {
  let totalTurns = 0;
  const baseUid = `comm_50turn_${Date.now()}`;

  for (let cIdx = 0; cIdx < CONVERSATIONS.length; cIdx++) {
    const conv = CONVERSATIONS[cIdx];
    const uid = `${baseUid}_${cIdx}`;
    let sessionId;
    const history = [];

    for (const turn of conv.turns) {
      totalTurns++;
      const res = await CommunicationCoachService.processChatTurn(uid, {
        sessionId,
        message: turn.user,
        topic: conv.topic,
        history,
      });
      sessionId = res.sessionId;

      assert.equal(
        res.userMessage.grammar.hasMistakes,
        turn.expectMistake,
        `[${conv.name}] "${turn.user}" expected hasMistakes=${turn.expectMistake}, got ${res.userMessage.grammar.hasMistakes} (${res.userMessage.grammar.correctedText})`
      );

      if (turn.expectCorrRegex) {
        assert.match(
          res.userMessage.grammar.correctedText,
          turn.expectCorrRegex,
          `[${conv.name}] correctedText "${res.userMessage.grammar.correctedText}" did not match ${turn.expectCorrRegex}`
        );
      }

      const reply = res.assistantMessage.content;
      assert.ok(reply.length > 0, `[${conv.name}] empty reply`);
      assert.ok(!/thanks for sharing that/i.test(reply), `[${conv.name}] cliché reply: "${reply}"`);
      assert.ok(!/what's one detail.*find interesting/i.test(reply), `[${conv.name}] robotic reply: "${reply}"`);

      if (turn.expectReplyRegex) {
        assert.match(reply, turn.expectReplyRegex, `[${conv.name}] reply "${reply}" did not match ${turn.expectReplyRegex}`);
      }

      if (turn.expectEmotion) {
        assert.equal(res.assistantMessage.emotion, turn.expectEmotion);
      }

      if (!turn.isDetailed) {
        const qCount = (reply.match(/\?/g) || []).length;
        assert.ok(qCount <= 1, `[${conv.name}] expected <=1 question, got ${qCount} in "${reply}"`);
        const wordCount = reply.trim().split(/\s+/).length;
        assert.ok(wordCount <= 28, `[${conv.name}] expected <=28 words, got ${wordCount} in "${reply}"`);
      }

      history.push({ role: 'user', content: turn.user });
      history.push({ role: 'assistant', content: reply });
    }
  }

  assert.equal(totalTurns, 50, `Expected 50 turns, ran ${totalTurns}`);
});
