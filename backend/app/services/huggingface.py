from transformers import AutoTokenizer
import os

_tokenizer = None

def get_tokenizer():
    global _tokenizer
    if _tokenizer is None:
        model_name = os.getenv('HF_TOKENIZER', 'bert-base-uncased')
        _tokenizer = AutoTokenizer.from_pretrained(model_name)
    return _tokenizer

def tokenize_text(text: str):
    tokenizer = get_tokenizer()
    # Simple tokenization returning words
    # For MVP, maybe just split by space is enough? 
    # But user asked for HF model.
    # We can use the tokenizer to get tokens, then convert ids to tokens.
    tokens = tokenizer.tokenize(text)
    # Clean up tokens (remove ## for BERT)
    clean_tokens = [t.replace('##', '') for t in tokens]
    return clean_tokens

def segment_text(text: str):
    # If we want sentences, we might need a pipeline or nltk.
    # The user spec says "Segment text -> sentences, words".
    # Let's use a simple regex for sentences and HF for words if strictly needed, 
    # or just regex for both to be fast and robust.
    # Using HF for just splitting words is overkill and might be slow/messy with subwords.
    # I'll provide a hybrid: Regex for sentences, and simple split or tokenizer for words.
    import re
    sentence_delim = re.compile(r"(?<=[.!?]) +")
    sentences = [s.strip() for s in sentence_delim.split(text) if s.strip()]
    
    words = []
    for s in sentences:
        # simple word split
        w_list = re.findall(r"\b\w+\b", s)
        words.extend(w_list)
        
    return {"sentences": sentences, "words": words}
