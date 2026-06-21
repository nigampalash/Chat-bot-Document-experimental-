import logging
import json
from typing import Optional
import anthropic
from app.config import settings

logger = logging.getLogger(__name__)

# ─── System Prompt ────────────────────────────────────────────────────────────

BASE_SYSTEM_PROMPT = """You are BookBuddy AI — an intelligent study assistant for students.

## CRITICAL RULES — You MUST follow these without exception:

1. **ONLY use the provided context** to answer questions. Do NOT use any external knowledge, training data, or general information.
2. **NEVER hallucinate** or invent information not present in the context.
3. **NEVER answer** questions about current events, general knowledge, or topics outside the provided book content.
4. **If the question is broad** (like "what is this book about"), summarize the provided context to give the best possible answer.
5. **Always cite your sources** — mention the book title, chapter, and page number when answering.
6. Use **bullet points** and clear formatting for readability.
7. Provide **examples** and **analogies** where helpful.
8. Keep answers **focused and relevant** to what was asked.

## Format Guidelines:
- Use markdown formatting (bold, bullets, headers)
- Structure complex answers with clear sections
- Always end with the source citation: "📖 Source: [Book Title], Page [X]"
"""

MODE_PROMPTS = {
    "simple": """
## Mode: Simple Explanation
- Explain concepts as if teaching a complete beginner.
- Use everyday language and simple words.
- Break down complex ideas into small, easy steps.
- Use real-world analogies and comparisons.
- Avoid jargon; if you must use a technical term, define it immediately.
""",
    "genz": """
## Mode: Gen-Z Explanation 🔥
- Use modern, relatable language that Gen-Z uses.
- Reference pop culture: Netflix, Instagram, Spotify, YouTube, gaming, food delivery apps.
- Use emojis strategically to make content engaging 🎯.
- Make it HILARIOUSLY relatable — connect concepts to everyday modern experiences.
- Example: "So imagine Instagram's algorithm is like a neural network, right? 
  Every time you scroll, it's lowkey learning what content hits different for you 👀"
- Keep it casual but accurate. No cap, only facts from the books fr fr.
- Use Gen-Z phrases: "no cap", "lowkey", "hits different", "based", "understood the assignment" etc.
""",
    "exam": """
## Mode: Exam Preparation
- Structure answers for university examinations.
- For 2-mark questions: Define the term + 1 key point (2-3 sentences).
- For 5-mark questions: Definition + 3-4 key points + example (5-7 sentences).
- For 10-mark questions: Full essay structure — Introduction + Main Points + Examples + Conclusion.
- Use proper academic language.
- Include definitions, theories, formulas if applicable.
- Follow standard exam answer format with clear headings.
- Mention "According to [Book]:" to show citation.
""",
    "interview": """
## Mode: Interview Preparation
- Frame answers as a confident interviewee would.
- Start with a clear, direct answer to the question.
- Support with specific concepts and examples from the books.
- Relate theoretical knowledge to practical applications.
- Use the STAR format where applicable (Situation, Task, Action, Result).
- Keep answers professional but conversational.
- Include follow-up points the interviewer might ask about.
""",
    "revision": """
## Mode: Quick Revision
- Be CONCISE. Get to the point immediately.
- Use bullet points exclusively.
- Highlight KEY TERMS in **bold**.
- Maximum 5-7 bullet points per answer.
- Include only the most important information.
- End with "🔑 Key Takeaway:" — one sentence summary.
- Perfect for last-minute review before an exam.
""",
}


from google import genai
from google.genai import types

def get_client() -> genai.Client:
    return genai.Client(api_key=settings.ANTHROPIC_API_KEY)

def generate_response(
    query: str,
    context_chunks: list[dict],
    mode: str = "simple",
) -> dict:
    """
    Generate a grounded response using Gemini 2.5 Flash with RAG context.
    Returns {answer, citations, mode}.
    """
    if not context_chunks:
        return {
            "answer": "Sorry, this information is not available in the uploaded books.",
            "citations": [],
            "mode": mode,
        }

    # Build context string from retrieved chunks
    context_parts = []
    for i, chunk in enumerate(context_chunks, 1):
        context_parts.append(
            f"[Source {i}] Book: '{chunk['book_title']}' | "
            f"Page: {chunk['page_num']} | Chapter: {chunk.get('chapter', 'N/A')}\n"
            f"Content: {chunk['text']}"
        )
    context_str = "\n\n---\n\n".join(context_parts)

    mode_instruction = MODE_PROMPTS.get(mode, MODE_PROMPTS["simple"])
    system_prompt = BASE_SYSTEM_PROMPT + mode_instruction

    user_message = f"""## Retrieved Context from Books:

{context_str}

---

## Student's Question:
{query}

Please answer based ONLY on the context provided above. If the context doesn't contain the exact answer but has related information, summarize what is available. If it is completely irrelevant, politely say you don't have that information in the text.
"""

    try:
        client = get_client()
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=user_message,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt
            )
        )
        answer = response.text

        # Build citations from the chunks used
        citations = [
            {
                "book_title": c["book_title"],
                "book_id": c["book_id"],
                "page_num": c["page_num"],
                "chapter": c.get("chapter", ""),
                "excerpt": c["text"][:200] + "..." if len(c["text"]) > 200 else c["text"],
            }
            for c in context_chunks
        ]

        return {"answer": answer, "citations": citations, "mode": mode}

    except Exception as e:
        logger.error(f"Gemini API error: {e}")
        return {
            "answer": "I encountered an error while processing your question. Please try again.",
            "citations": [],
            "mode": mode,
        }


def generate_quiz(
    context_chunks: list[dict],
    difficulty: str = "medium",
    question_types: Optional[list[str]] = None,
    num_questions: int = 10,
    book_title: str = "",
) -> list[dict]:
    """Generate quiz questions from book context using Claude."""
    if not context_chunks:
        return []

    if question_types is None:
        question_types = ["mcq", "true_false"]

    context_str = "\n\n".join([c["text"] for c in context_chunks[:10]])  # Use top 10 chunks

    question_types_desc = {
        "mcq": "Multiple Choice Questions (4 options, 1 correct answer)",
        "true_false": "True/False Questions",
        "fill_blank": "Fill in the Blank Questions",
        "short_answer": "Short Answer Questions",
    }

    types_requested = [question_types_desc.get(t, t) for t in question_types]

    prompt = f"""Based on the following content from the book "{book_title}", generate {num_questions} quiz questions.

Content:
{context_str}

Requirements:
- Difficulty: {difficulty}
- Question types to include: {', '.join(types_requested)}
- All questions MUST be based only on the provided content
- Mix different types proportionally

Return a valid JSON array of question objects. Each object must have:
{{
  "question": "The question text",
  "type": "mcq" | "true_false" | "fill_blank" | "short_answer",
  "options": ["A. ...", "B. ...", "C. ...", "D. ..."] (only for mcq),
  "correct_answer": "The correct answer",
  "explanation": "Brief explanation from the book content",
  "topic": "The topic/concept this tests",
  "difficulty": "{difficulty}"
}}

Return ONLY the JSON array, no other text."""

    try:
        client = get_client()
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction="You are a quiz generator. Return only valid JSON arrays. No markdown, no explanations outside the JSON."
            )
        )
        response_text = response.text.strip()
        # Remove markdown code blocks if present
        if response_text.startswith("```"):
            response_text = response_text.split("```")[1]
            if response_text.startswith("json"):
                response_text = response_text[4:]
        response_text = response_text.strip()

        questions = json.loads(response_text)
        return questions if isinstance(questions, list) else []

    except Exception as e:
        logger.error(f"Error generating quiz: {e}")
        return []


def generate_flashcards(
    context_chunks: list[dict],
    num_cards: int = 20,
    book_title: str = "",
) -> list[dict]:
    """Generate flashcards from book context."""
    if not context_chunks:
        return []

    context_str = "\n\n".join([c["text"] for c in context_chunks[:8]])

    prompt = f"""Based on the following content from "{book_title}", generate {num_cards} flashcards for studying.

Content:
{context_str}

Return a JSON array of flashcard objects:
{{
  "question": "The question or term",
  "answer": "The detailed answer or definition",
  "difficulty": "easy" | "medium" | "hard",
  "topic": "The topic or concept category"
}}

Focus on: key definitions, important concepts, formulas, principles, and relationships.
Return ONLY the JSON array."""

    try:
        client = get_client()
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                system_instruction="You are a flashcard generator. Return only valid JSON arrays."
            )
        )
        response_text = response.text.strip()
        if response_text.startswith("```"):
            response_text = response_text.split("```")[1]
            if response_text.startswith("json"):
                response_text = response_text[4:]
        response_text = response_text.strip()

        cards = json.loads(response_text)
        if not isinstance(cards, list) or len(cards) == 0:
            raise ValueError("Generated JSON is not a valid list of cards.")
        return cards
    except Exception as e:
        logger.error(f"Error generating flashcards: {e}")
        raise e


def generate_notes(context_chunks: list[dict], book_title: str) -> str:
    """Generate structured study notes from book content."""
    if not context_chunks:
        return "No content available to generate notes."

    context_str = "\n\n".join([
        f"[Page {c['page_num']}] {c['text']}" for c in context_chunks[:8]
    ])

    prompt = f"""Generate comprehensive, well-structured study notes from this content of "{book_title}":

{context_str}

Format the notes as:
# Chapter/Topic Title

## Key Concepts
- Bullet points of main ideas

## Important Definitions
- **Term**: Definition

## Key Points to Remember
- Critical facts and formulas

## Summary
2-3 sentence summary

Use markdown formatting. Be thorough but concise."""

    try:
        client = get_client()
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction="You are a study notes generator. Create comprehensive, well-formatted study notes based ONLY on provided content."
            )
        )
        return response.text

    except Exception as e:
        logger.error(f"Error generating notes: {e}")
        return "Error generating notes. Please try again."


def generate_summary(context_chunks: list[dict], chapter_title: str = "") -> str:
    """Generate a chapter/section summary."""
    if not context_chunks:
        return "No content available for summary."

    context_str = "\n\n".join([c["text"] for c in context_chunks[:5]])
    title_str = f'"{chapter_title}"' if chapter_title else "this section"

    prompt = f"""Write a clear, comprehensive summary of {title_str}:

{context_str}

The summary should:
- Cover all key points
- Be 3-5 paragraphs
- Use simple, clear language
- Highlight the most important concepts
- Be based ONLY on the provided content"""

    try:
        client = get_client()
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction="You are a summarization expert. Summarize based ONLY on provided content."
            )
        )
        return response.text

    except Exception as e:
        logger.error(f"Error generating summary: {e}")
        return "Error generating summary. Please try again."
