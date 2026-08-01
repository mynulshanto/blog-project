// Calls the OpenAI API to generate a short summary of a blog post.
// Kept in its own service file, called only from the backend, so the API
// key never has to be exposed to the browser.

// --- Prompt engineering lives here. Tweak this to change summary style. ---
const SYSTEM_PROMPT = `You are a summarizer for a blog platform. Given a blog post's title and content, write a concise, neutral summary that helps a reader decide whether the full post is worth reading.

Rules:
- 2 to 3 sentences maximum.
- Plain prose, no bullet points, no markdown, no headers.
- Do not start with phrases like "This post is about" or "This article discusses" - just state the substance directly.
- Do not add opinions, praise, or criticism of the post - stay neutral and factual.
- Do not invent facts that aren't in the content.
- Write in the same language as the post.`;

function buildUserPrompt(title, plainText) {
  return `Title: ${title}\n\nContent:\n${plainText}`;
}

async function generateSummary(title, content) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not set in .env');
  }

  // Strip basic HTML tags in case the editor stores rich text, and cap
  // length so long posts don't blow up token usage/cost.
  const plainText = content.replace(/<[^>]+>/g, ' ').slice(0, 8000);

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini', // fast + cheap, good enough for short summaries
      temperature: 0.3, // low temperature - we want consistent, factual summaries, not creative ones
      max_tokens: 150,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: buildUserPrompt(title, plainText) },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`AI summary request failed: ${errText}`);
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;
  return text ? text.trim() : '';
}

module.exports = { generateSummary };
