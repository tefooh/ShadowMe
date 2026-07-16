from pydantic import BaseModel
from typing import List, Optional, Dict

class FlashcardBase(BaseModel):
    word: str
    definition: Optional[str] = None
    example: Optional[str] = None
    synonyms: Optional[List[str]] = None
    mnemonic: Optional[str] = None
    difficulty: Optional[str] = None
    translation: Optional[Dict[str, str]] = None  # {"ar": "..."}
    pos: Optional[str] = None
    notes: Optional[str] = None

class FlashcardCreate(FlashcardBase):
    uid: str  # Firebase User ID
    # 'front' and 'back' from the user request map to 'word' and 'definition' usually, 
    # but the user spec said input is {uid, front, back}. 
    # We should probably support that or map it. 
    # Let's stick to the comprehensive model but ensure the route handles the simple input.

class Flashcard(FlashcardBase):
    id: str
    user_id: str
