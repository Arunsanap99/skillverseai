const LIMIT = 10;
const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' });
const memoryUsage = new Map(); // fallback daily cap when Firestore is slow/quota-exhausted
const TX_TIMEOUT_MS = 3000;

const withTimeout = (promise, ms) =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('FIRESTORE_QUOTA_TX_TIMEOUT')), ms)),
  ]);

const memChange = (key, delta) => {
  const used = memoryUsage.get(key) || 0;
  if (delta > 0 && used >= LIMIT) {
    throw Object.assign(new Error('Daily image quota exhausted (10/10). Try again after midnight IST.'), { statusCode: 429 });
  }
  const next = Math.max(0, used + delta);
  memoryUsage.set(key, next);
  return LIMIT - next;
};

export async function withImageQuota({ db, uid, admin, now = new Date() }, generate) {
  if (!uid) throw Object.assign(new Error('Sign in to generate images.'), { statusCode: 401 });
  if (admin) return { image: await generate(), quota: null };

  const dateKey = day.format(now);
  const memKey = `${uid}::${dateKey}`;
  const ref = db ? db.collection('researchImageUsage').doc(uid).collection('days').doc(dateKey) : null;
  let usedFirestore = false;

  const change = async (delta) => {
    if (!ref) return memChange(memKey, delta);
    try {
      const remaining = await withTimeout(
        db.runTransaction(async (tx) => {
          const used = (await tx.get(ref)).data()?.used ?? 0;
          if (delta > 0 && used >= LIMIT) {
            throw Object.assign(new Error('Daily image quota exhausted (10/10). Try again after midnight IST.'), { statusCode: 429 });
          }
          tx.set(ref, { used: Math.max(0, used + delta) });
          return LIMIT - Math.max(0, used + delta);
        }),
        TX_TIMEOUT_MS
      );
      usedFirestore = true;
      return remaining;
    } catch (err) {
      if (err?.statusCode === 429) throw err;
      // Never block image generation for 45s if Firestore is slow or quota-exhausted
      return memChange(memKey, delta);
    }
  };

  // Reserve before calling the provider so concurrent requests cannot exceed the cap.
  const remaining = await change(1);
  try {
    const image = await generate();
    if (!image) throw Object.assign(new Error('No image returned.'), { statusCode: 502 });
    return { image, quota: { limit: LIMIT, remaining } };
  } catch (error) {
    if (usedFirestore && ref) {
      await withTimeout(
        db.runTransaction(async (tx) => {
          const used = (await tx.get(ref)).data()?.used ?? 0;
          tx.set(ref, { used: Math.max(0, used - 1) });
        }),
        TX_TIMEOUT_MS
      ).catch(() => {});
    } else {
      memChange(memKey, -1);
    }
    throw error;
  }
}
