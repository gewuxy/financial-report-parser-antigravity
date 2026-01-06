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
    
    # Placeholder for actual LLM call
    # client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"), base_url=os.getenv("OPENAI_BASE_URL"))
    # response = client.chat.completions.create(...)
    
    # For now, return a mock response to unblock development without API key
    mock_response = {
        "period": "2023 FY",
        "currency": "CNY",
        "data": {f.key: 0.0 for f in template.fields},
        "metadata": {
            "confidence": "simulation",
            "notes": "This is a simulated extraction. Connect an LLM to enable real parsing."
        }
    }
    
    # In a real scenario, we would parse the LLM's JSON response
    return FinancialData(**mock_response)
