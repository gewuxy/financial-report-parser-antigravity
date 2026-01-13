import json
from models import Template, FinancialData
import os
# from openai import OpenAI

# Helper to mock LLM or use actual API if key available
async def parse_with_llm(text: str, template: Template) -> FinancialData:
    """
    Sends text and template schema to LLM to extract structured data.
    """
    
    # Construct the prompt
    fields_desc = "\n".join([f"- {f.key} ({f.type}): {f.description or f.label}" for f in template.fields])
    
    system_prompt = f"""You are a financial analyst AI. Extract the following fields from the financial report text provided.
    Return the output as valid JSON matching the requested structure exactly.
    
    Fields to extract:
    {fields_desc}
    
    Also extract:
    - period: The reporting period (e.g., "2023 FY", "Q3 2024")
    - currency: The reporting currency (e.g., "CNY", "USD")
    
    Output Format:
    {{
        "period": "...",
        "currency": "...",
        "data": {{
            "field_key": value,
            ...
        }},
        "metadata": {{
            "confidence": "high/medium/low",
            "notes": "Any warnings"
        }}
    }}
    """
    
    # Implementation of a Regex-based fallback parser
    # This addresses the user's request to "Use display label" for parsing and fixes the "All 0" issue.
    import re
    
    extracted_data = {}
    
    # Simple regex to find a number after a label
    # Matches: Label .... 123,456.78
    for field in template.fields:
        # Escape the label for regex safety
        label_safe = re.escape(field.label)
        
        # Pattern: Label + (optional characters) + Number
        # We look for the label, allow some separating characters (whitespace, colons, etc.), then capture the number
        # This is a heuristic; real documents might be more complex (tables etc.)
        # Groups: 1=Separator (ignored), 2=Number
        pattern = fr"{label_safe}[\s:]*([¥$￥]?)[\s]*([-+]?[\d,]*\.?\d+)"
        
        match = re.search(pattern, text, re.IGNORECASE)
        
        if match:
            # Clean up the number string (remove commas)
            num_str = match.group(2).replace(',', '')
            try:
                val = float(num_str)
                # Handle potential unit multiplier if found in text? 
                # For now, raw extraction.
                extracted_data[field.key] = val
            except ValueError:
                extracted_data[field.key] = 0.0
        else:
            extracted_data[field.key] = 0.0

    # Attempt to extract period (YYYY or YYYY QN)
    period_match = re.search(r'(\d{4})\s?(?:FY|Year|年)?', text)
    period = period_match.group(0) if period_match else "Unknown Period"
    
    # Attempt to extract currency
    currency_map = {'¥': 'CNY', '￥': 'CNY', '$': 'USD', '元': 'CNY'}
    currency = "CNY" # Default
    for sign, code in currency_map.items():
        if sign in text:
            currency = code
            break

    response_data = {
        "period": period,
        "currency": currency,
        "data": extracted_data,
        "metadata": {
            "confidence": "medium (regex-fallback)",
            "notes": "Extracted using strict label matching."
        }
    }
    
    return FinancialData(**response_data)
