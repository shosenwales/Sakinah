"""
greeting.py — casual message detection.

Catches greetings, small talk, and vague messages that don't express a real
concern. Returns a friendly conversational reply instead of forcing retrieval.
"""

import random
import re

GREETING_PATTERNS = [
    r"^(hi|hey|hello|hiya|yo)\b",
    r"^(assalamu?\s*alaikum|salam|salaam|as\s*salamu)",
    r"^(good\s*(morning|afternoon|evening|night))",
    r"^(how\s*are\s*you|how\s*do\s*you\s*do)",
    r"^(what'?s\s*up|sup|whats\s*up)",
    r"^(thank\s*you|thanks|jazak|shukran|barakallah)",
    r"^(ok|okay|alright|sure|cool|nice|great|good)\s*$",
    r"^(bye|goodbye|see\s*you|take\s*care)\b",
    r"^(wa\s*alaikum|wa\s*alaykum)",
    r"^(nothing|nm|nvm|never\s*mind)\s*$",
    r"^(fine|i'?m\s*(fine|good|okay|ok|alright))\s*$",
    r"^(hmm+|huh|ah|oh)\s*$",
    r"^(lol|haha|hehe)\s*$",
    r"^(yes|no|yeah|yep|nah|nope)\s*$",
    r"^(who\s*are\s*you|what\s*are\s*you|what\s*is\s*this|what\s*do\s*you\s*do)",
    r"^(test|testing|just\s*testing)\s*$",
]

GREETING_RESPONSES = [
    "Wa alaikum assalam! I'm here whenever you're ready to talk. What's on your mind?",
    "Peace be upon you! Take your time -- whenever you'd like to share what's on your heart, I'm listening.",
    "Wa alaikum assalam! How are you feeling today? I'm here to listen.",
]

THANKS_RESPONSES = [
    "You're welcome. I'm glad I could help. If anything else is on your mind, I'm here.",
    "Alhamdulillah, I'm glad that was helpful. Feel free to come back anytime.",
    "Wa iyyak. Remember, seeking comfort is a strength, not a weakness.",
]

HELLO_RESPONSES = [
    "Hello! I'm Sakinah, here to offer comfort through authentic Islamic guidance. What's weighing on your heart today?",
    "Hi there! I'm here to listen and share words of comfort from the Qur'an and Sunnah. What would you like to talk about?",
    "Hey! Whenever you're ready, tell me what's on your mind. I'm here for you.",
]

BYE_RESPONSES = [
    "May Allah grant you peace and ease. Take care of yourself!",
    "Go in peace. Remember, you can always come back whenever you need comfort.",
    "Fi amanillah. May your heart find the ease it seeks.",
]

ABOUT_RESPONSES = [
    "I'm Sakinah, an Islamic counseling companion. I share authentic verses from the Qur'an, Hadith, and Duas to offer comfort on themes like patience, gratitude, hope, loss, and forgiveness. I'm not a scholar or therapist -- just a gentle starting point. What's on your mind?",
]

VAGUE_RESPONSES = [
    "I'm here with you. Could you tell me a little more about what you're going through?",
    "Take your time. When you're ready, share what's on your heart and I'll do my best to find words of comfort.",
    "I'm listening. What's been troubling you lately?",
]

DISCLAIMER = (
    "Sakinah is not a substitute for a qualified scholar, imam, or licensed "
    "mental health professional. For serious concerns, please consult a qualified person."
)


def check(query: str) -> dict | None:
    q = query.strip().lower()
    q = re.sub(r"[.!?,;:]+$", "", q).strip()

    if len(q) < 2:
        return _reply(VAGUE_RESPONSES)

    for pattern in GREETING_PATTERNS:
        if re.search(pattern, q):
            return _categorize(q, pattern)

    if len(q.split()) <= 3 and not _has_emotional_signal(q):
        return _reply(VAGUE_RESPONSES)

    return None


def _categorize(q: str, matched_pattern: str) -> dict:
    if any(kw in matched_pattern for kw in ["salam", "alaikum"]):
        return _reply(GREETING_RESPONSES)
    if "thank" in matched_pattern or "jazak" in matched_pattern or "shukran" in matched_pattern:
        return _reply(THANKS_RESPONSES)
    if "bye" in matched_pattern or "goodbye" in matched_pattern or "take.care" in matched_pattern:
        return _reply(BYE_RESPONSES)
    if "who" in matched_pattern or "what" in matched_pattern:
        return _reply(ABOUT_RESPONSES)
    if any(kw in matched_pattern for kw in ["hi", "hey", "hello", "morning", "evening"]):
        return _reply(HELLO_RESPONSES)
    return _reply(VAGUE_RESPONSES)


def _has_emotional_signal(text: str) -> bool:
    signals = [
        "feel", "feeling", "felt", "struggle", "struggling", "worried",
        "anxious", "sad", "angry", "scared", "afraid", "lonely", "lost",
        "hopeless", "depressed", "stressed", "hurt", "pain", "grief",
        "guilt", "shame", "forgive", "patience", "grateful", "thankful",
        "pray", "dua", "help", "need", "sin", "repent", "death", "die",
    ]
    words = set(text.split())
    return bool(words & set(signals))


def _reply(pool: list[str]) -> dict:
    return {
        "response": random.choice(pool),
        "sources": [],
        "is_crisis": False,
        "disclaimer": DISCLAIMER,
        "outro": None,
        "passage": None,
    }
