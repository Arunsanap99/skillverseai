// Short conversational turns should not be scored as attempted answers.
export function interviewIntent(text) {
  const value = text.toLowerCase().replace(/[.,!?।]+$/u, '').replace(/’/g, "'").trim();
  if (/^(?:please )?(?:skip(?: this(?: question)?)?|pass|next(?: question)?|aage badho|अगला सवाल)(?: please)?$/.test(value)) return 'skip';
  if (/^(?:please )?(?:(?:can|could) you )?(?:repeat(?: the question| that| it)?|say that again|dobara bolo|फिर से बोलिए)(?: please)?$/.test(value)) return 'repeat';
  if (/^(?:sorry[, ]+)?(?:i(?:'m| am)? |mujhe |mujko |mujhko |mujhe iska |मुझे )?(?:don'?t know(?: the answer)?|do not know|not sure|no idea|can'?t recall|don'?t remember|forgot|blank|pata nahi|pata nhi|nahi pata|nhi pata|nahi aata|nhi aata|yaad nahi|नहीं पता|पता नहीं|नहीं आता|माहित नाही)(?: hai| है| sir| ma'am)?$/u.test(value)) return 'unsure';
  return 'answer';
}

export function recoveryPrompt(question, language = 'English') {
  if (/hindi|hinglish/i.test(language)) return 'कोई बात नहीं। थोड़ा समय लीजिए। आप शुरुआत कैसे करेंगे? चाहें तो हम अगला सवाल ले सकते हैं।';
  if (/marathi/i.test(language)) return 'हरकत नाही. थोडा वेळ घ्या. तुम्ही सुरुवात कशी कराल? हवे असल्यास पुढचा प्रश्न घेऊया.';
  if (/tell me about|describe a time|experience|project/i.test(question)) return 'Take a moment. Can you think of a smaller example from your work or studies? We can also move on.';
  if (/algorithm|complexity|array|implement|write a function/i.test(question)) return 'Take your time. What would you try first on a small input, even if it isn’t optimal? We can also move on.';
  return 'That’s okay. What part of the question feels familiar? You can talk through your first thought or we can move on.';
}
