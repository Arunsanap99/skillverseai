const LIMIT = 10;
const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' });

export async function withImageQuota({ db, uid, admin, now = new Date() }, generate) {
  if (!uid) throw Object.assign(new Error('Sign in to generate images.'), { statusCode: 401 });
  if (admin) return { image: await generate(), quota: null };
  if (!db) throw Object.assign(new Error('Image quota service unavailable.'), { statusCode: 503 });

  const ref = db.collection('researchImageUsage').doc(uid).collection('days').doc(day.format(now));
  const change = delta => db.runTransaction(async tx => {
    const used = (await tx.get(ref)).data()?.used ?? 0;
    if (delta > 0 && used >= LIMIT) {
      throw Object.assign(new Error('Daily image quota exhausted (10/10). Try again after midnight IST.'), { statusCode: 429 });
    }
    tx.set(ref, { used: used + delta });
    return LIMIT - used - delta;
  });

  // Reserve before calling the provider so concurrent requests cannot exceed the cap.
  const remaining = await change(1);
  try {
    const image = await generate();
    if (!image) throw Object.assign(new Error('No image returned.'), { statusCode: 502 });
    return { image, quota: { limit: LIMIT, remaining } };
  } catch (error) {
    await change(-1);
    throw error;
  }
}
