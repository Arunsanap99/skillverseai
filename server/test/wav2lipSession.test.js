import test from 'node:test';
import assert from 'node:assert/strict';

function parseLiveTalkingOfferResponse(resData) {
  const payload = resData?.data || resData;
  const sdp = typeof payload?.sdp === 'string' ? payload.sdp : '';
  const type = payload?.type || 'answer';
  const sessionid = payload?.sessionid !== undefined && payload?.sessionid !== null ? String(payload.sessionid).trim() : '';
  if (!sdp || type !== 'answer' || !sessionid) {
    throw new Error(payload?.msg || resData?.error?.message || 'Invalid LiveTalking WebRTC answer');
  }
  return { sdp, type, sessionid };
}

test('Wav2Lip WebRTC answer preserves UUID sessionid string', () => {
  const uuid = '0b25243e-a4f6-47e0-a4d7-093e46d5f235';
  const wrapped = parseLiveTalkingOfferResponse({
    success: true,
    data: { sdp: 'v=0\r\n...', type: 'answer', sessionid: uuid },
  });
  assert.equal(wrapped.sessionid, uuid);
  assert.equal(wrapped.type, 'answer');

  const direct = parseLiveTalkingOfferResponse({
    sdp: 'v=0\r\n...',
    type: 'answer',
    sessionid: uuid,
  });
  assert.equal(direct.sessionid, uuid);
});

test('Wav2Lip WebRTC answer rejects error payload with actual message', () => {
  assert.throws(
    () => parseLiveTalkingOfferResponse({ code: -1, msg: 'Maximum session limit reached (2/2)' }),
    /Maximum session limit reached/
  );
});
