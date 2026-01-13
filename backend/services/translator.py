from deep_translator import GoogleTranslator
import re

def to_snake_case(text: str) -> str:
    # Remove contents in parentheses
    text = re.sub(r'[\(（][^\)）]+[\)）]', '', text)
    # Replace non-alphanumeric with underscore
    text = re.sub(r'[^a-zA-Z0-9]', '_', text)
    # Convert camelCase to snake_case (simple heuristic)
    text = re.sub(r'(?<!^)(?=[A-Z])', '_', text)
    # Collapse multiple underscores
    text = re.sub(r'_+', '_', text)
    # Strip underscores
    return text.strip('_').lower()

def translate_to_key(text: str) -> str:
    """
    Translates Chinese text to English and converts to snake_case key.
    """
    try:
        # Use simple caching or just call directly (rate limits might apply)
        translated = GoogleTranslator(source='auto', target='en').translate(text)
        return to_snake_case(translated)
    except Exception as e:
        print(f"Translation failed for {text}: {e}")
        # Fallback to random if translation fails
        import uuid
        return f"field_{str(uuid.uuid4())[:6]}"
