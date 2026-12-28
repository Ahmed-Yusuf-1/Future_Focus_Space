import { createServer } from 'node:http';

/**
 * Stand-ins for the two services the backend calls: Gemini and Expo's push
 * service. They answer like the real ones and remember what they were asked.
 *
 * Tests run in other processes, so they read and change this over HTTP:
 * GET /seen lists the requests, POST /next sets the next answers.
 */
export const OUTSIDE_PORT = 9797;
export const OUTSIDE_URL = `http://127.0.0.1:${OUTSIDE_PORT}`;

const SAMPLE = {
  summary:
    'Photosynthesis is how plants turn light, water and carbon dioxide into sugar and oxygen.',
  scores: {
    quizscore: 7,
    clarity: 8,
    keywords: 6,
    detail: 5,
    weaknesses: ['chlorophyll', 'stroma'],
    toImprove: 'Say where in the cell each step happens.',
  },
  steps: [
    'Kickoff: open the book and write one line about the goal',
    '25 min: read chapter two',
    '5 min break',
    '25 min: answer the exercises',
  ],
};

/** Answers in the shape that the request's own schema asks for. */
function geminiAnswer(body) {
  const schema = body.generationConfig?.responseJsonSchema;
  const wanted = Object.keys(schema?.properties ?? {});
  if (wanted.includes('questions')) {
    const count = schema.properties.questions.maxItems ?? 10;
    return {
      summary: SAMPLE.summary,
      questions: Array.from({ length: count }, (_, i) => ({
        question: `Test question ${i + 1}: what do plants need to make sugar?`,
        answer:
          'They need light, water and carbon dioxide. Oxygen is what is left over.',
        points: ['light', 'water and carbon dioxide', 'oxygen is left over'],
        concept: i % 2 ? 'chlorophyll' : 'photosynthesis',
      })),
    };
  }
  if (wanted.includes('quizscore')) return SAMPLE.scores;
  if (wanted.includes('steps')) return { steps: SAMPLE.steps };
  return {};
}

const geminiReply = (text) => ({
  candidates: [
    { content: { role: 'model', parts: [{ text }] }, finishReason: 'STOP' },
  ],
});

export function startOutside() {
  let seen = [];
  let next = {};

  const answer = (path, body, headers) => {
    if (path.endsWith(':generateContent')) {
      if (!headers['x-goog-api-key'])
        return [403, { error: { code: 403, message: 'No key' } }];
      const planned = next.gemini;
      delete next.gemini;
      if (planned?.status) return [planned.status, { error: planned }];
      if (planned?.raw) return [200, planned.raw];
      return [
        200,
        geminiReply(planned?.text ?? JSON.stringify(geminiAnswer(body))),
      ];
    }
    if (path === '/--/api/v2/push/send') {
      const messages = Array.isArray(body) ? body : [body];
      const tickets = messages.map(
        (_, i) =>
          next.tickets?.[i] ?? {
            status: 'ok',
            id: `receipt-${Date.now()}-${i}`,
          },
      );
      delete next.tickets;
      return [200, { data: tickets }];
    }
    if (path === '/--/api/v2/push/getReceipts')
      return [200, { data: next.receipts ?? {} }];
    return [404, { error: { message: `No stand-in for ${path}` } }];
  };

  const server = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const raw = Buffer.concat(chunks);
    const send = (status, value) => {
      response.writeHead(status, { 'content-type': 'application/json' });
      response.end(JSON.stringify(value));
    };
    const path = new URL(request.url, OUTSIDE_URL).pathname;
    if (path === '/seen') return send(200, seen);
    if (path === '/next') {
      next = JSON.parse(raw.toString() || '{}');
      seen = [];
      return send(200, {});
    }
    let body;
    try {
      const { gunzipSync } = await import('node:zlib');
      const text =
        request.headers['content-encoding'] === 'gzip' ? gunzipSync(raw) : raw;
      body = JSON.parse(text.toString());
    } catch {
      body = null;
    }
    seen.push({ path, body });
    send(...answer(path, body, request.headers));
  });

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(OUTSIDE_PORT, '127.0.0.1', () =>
      resolve({ url: OUTSIDE_URL, stop: () => server.close() }),
    );
  });
}
