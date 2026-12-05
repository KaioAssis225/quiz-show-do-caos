export class AIQuestionService {
  static async generateQuestion({
    apiKey,
    theme,
    round = 1,
    isBoss = false,
    previousQuestions = []
  }) {
    if (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length < 10) {
      return null;
    }

    const difficulty = isBoss
      ? 'difícil e épica (nível pergunta de chefe final)'
      : round <= 2
        ? 'fácil a média, divertida e acessível'
        : 'média a desafiadora, inteligente e envolvente';

    const recentList = previousQuestions.slice(-8).join(' | ');
    const prompt = `Você é o redator oficial de um game show brasileiro caótico estilo Show do Milhão.
Crie 1 pergunta inédita de múltipla escolha em Português do Brasil sobre o tema "${theme}".
Dificuldade: ${difficulty}.
Não repita nenhuma destas perguntas já feitas: [${recentList}].
Retorne APENAS um JSON válido com esta estrutura exata:
{
  "theme": "${theme}",
  "question": "Texto claro da pergunta?",
  "options": ["Opção 1", "Opção 2", "Opção 3", "Opção 4"],
  "correctIndex": 0
}
Regras: exatamente 4 opções curtas e distintas, correctIndex entre 0 e 3, sem texto fora do JSON.`;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);

      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.9,
            responseMimeType: 'application/json'
          }
        })
      });

      clearTimeout(timeout);
      if (!res.ok) return null;

      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) return null;

      const parsed = JSON.parse(rawText);
      if (
        typeof parsed.question === 'string' &&
        Array.isArray(parsed.options) &&
        parsed.options.length === 4 &&
        typeof parsed.correctIndex === 'number' &&
        parsed.correctIndex >= 0 &&
        parsed.correctIndex <= 3
      ) {
        return {
          theme: parsed.theme || theme,
          question: parsed.question.trim(),
          options: parsed.options.map(o => String(o).trim()),
          correctIndex: parsed.correctIndex,
          source: 'ai'
        };
      }
      return null;
    } catch {
      return null;
    }
  }
}
