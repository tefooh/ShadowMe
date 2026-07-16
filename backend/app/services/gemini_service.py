import os
import google.generativeai as genai
import json
import re

def _get_model():
    api_key = os.getenv('GEMINI_API_KEY')
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY missing")
    genai.configure(api_key=api_key)
    model_name = os.getenv('GEMINI_MODEL', 'gemini-1.5-flash')
    return genai.GenerativeModel(model_name)

def clean_transcript(text: str) -> str:
    try:
        model = _get_model()
        prompt = (
            "You clean and improve a transcript for language learners. "
            "You clean and improve a transcript for language learners. "
            "Rules: remove fillers, fix obvious typos, FIX PUNCTUATION (add missing periods, commas, question marks), keep meaning, keep sentence boundaries, "
            "do NOT add content that wasn't said. Return only the improved transcript text.\n\n"
            f"Transcript:\n{text}"
        )
        resp = model.generate_content(prompt)
        return resp.text.strip() if hasattr(resp, 'text') else text
    except Exception as e:
        print(f"[ERROR] Gemini clean failed: {e}")
        return text

def extract_features(word: str, sentence: str = None, language: str = "en") -> dict:
    try:
        model = _get_model()
        prompt = (
            "You are a language assistant for learners. For the target WORD, generate a compact JSON object with keys: "
            "definition (string), example (string), synonyms (array of strings), pos (one of noun/verb/adj/adv/etc), "
            "difficulty (CEFR like A1/A2/B1/B2/C1/C2), mnemonic (string), translation (object with 'ar' Arabic translation only), notes (string).\n"
            "Keep it concise and practical. If SENTENCE is provided, adapt example to that context. Return ONLY JSON.\n\n"
            f"WORD: {word}\n"
            f"SENTENCE: {sentence or ''}\n"
            f"UI_LANGUAGE: {language}\n"
        )
        resp = model.generate_content(prompt)
        txt = resp.text if hasattr(resp, 'text') else ""
        
        # Parse JSON
        m = re.search(r"\{[\s\S]*\}", txt)
        if m:
            return json.loads(m.group(0))
        return {"definition": txt} # Fallback
    except Exception as e:
        print(f"[ERROR] Gemini features failed: {e}")
        raise e

def generate_coaching(target_text: str, user_text: str, diff_summary: str) -> str:
    try:
        model = _get_model()
        prompt = (
            "You are a friendly English pronunciation coach. "
            "The user tried to say a sentence, but made some mistakes.\n"
            f"Target Sentence: \"{target_text}\"\n"
            f"User Said: \"{user_text}\"\n"
            f"Differences: {diff_summary}\n\n"
            "Give a short, encouraging, and specific tip on how to improve. "
            "Focus on the most important mistake. Keep it under 2 sentences."
        )
        resp = model.generate_content(prompt)
        return resp.text.strip() if hasattr(resp, 'text') else "Keep practicing!"
    except Exception:
        return "Keep practicing!"

def generate_flashcards(topic: str, count: int = 6, level: str = "A2") -> list:
    """
    Generate flashcards for a given topic, count, and CEFR level using Gemini.
    Returns a list of flashcard dictionaries.
    """
    try:
        model = _get_model()
        prompt = (
            f"You are a language learning assistant. Generate exactly {count} flashcards "
            f"for the topic: '{topic}' at CEFR level {level}.\n\n"
            "For each flashcard, provide:\n"
            "- word: a key vocabulary word or phrase\n"
            "- definition: clear, simple definition\n"
            "- example: practical example sentence\n"
            "- synonyms: array of 2-3 synonyms\n"
            "- pos: part of speech (noun/verb/adj/adv/etc)\n"
            "- difficulty: CEFR level (A1/A2/B1/B2/C1/C2)\n"
            "- translation: object with 'ar' key for Arabic translation\n\n"
            "Return ONLY a valid JSON array of flashcard objects. No additional text.\n"
            "Example format: [{\"word\": \"example\", \"definition\": \"...\", ...}]"
        )
        
        resp = model.generate_content(prompt)
        txt = resp.text if hasattr(resp, 'text') else "[]"
        
        # Extract JSON from response
        m = re.search(r"\[[\s\S]*\]", txt)
        if m:
            flashcards = json.loads(m.group(0))
            # Add unique IDs to each flashcard
            import uuid
            for card in flashcards:
                card['id'] = str(uuid.uuid4())
            return flashcards
        
        # Fallback: return empty array
        return []
    except Exception as e:
        print(f"[ERROR] Gemini flashcard generation failed: {e}")
        raise e


