const Groq = require('groq-sdk');
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const AI_MODEL = 'openai/gpt-oss-120b';

async function generateContentWithRetry(systemPrompt, userPrompt, maxRetries = 3) {
    let lastError;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            const chatCompletion = await groq.chat.completions.create({
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt }
                ],
                model: AI_MODEL,
                temperature: 0.7,
                max_tokens: 2500
            });
            return chatCompletion.choices[0]?.message?.content?.trim() || "AI yanıt veremedi.";
        } catch (error) {
            lastError = error;
            if (attempt < maxRetries) {
                const delay = Math.min(1000 * Math.pow(2, attempt), 10000);
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
    }
    throw lastError;
}

module.exports = { generateContentWithRetry };