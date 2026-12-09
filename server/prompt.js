function buildPrompt(notes) {
  return `You are helping a student study. Read the notes below and turn them into flashcards.

Rules:
- Make between 8 and 10 flashcards.
- Each flashcard has a "question" and an "answer".
- Keep each question short and clear.
- Each question must make sense on its own, without the notes. Never write "mentioned", "listed", "in the notes" or "in the text". Put the topic name inside the question.
- Each flashcard covers only ONE idea. If a topic has several parts, such as several status codes or methods, make a separate flashcard for each part.
- Keep each answer short: one sentence, under 20 words.
- Only use facts that are in the notes. Do not add anything new.
- Reply with ONLY a JSON array. No introduction, no explanation, and no markdown code fences.

The reply must look exactly like this:
[
  { "question": "What does GET do?", "answer": "It asks the server to send back data without changing anything." }
]

Notes:
${notes}`;
}

module.exports = { buildPrompt };