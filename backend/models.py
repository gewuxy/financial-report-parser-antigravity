from pydantic import BaseModel
from typing import List, Dict, Optional, Any

class TemplateField(BaseModel):
    key: str
    label: str
    type: str = "number" # number, string, currency
    unit: Optional[str] = None # e.g. "million", "%"
    description: Optional[str] = None

class Template(BaseModel):
    id: Optional[str] = None
    name: str
    fields: List[TemplateField]

class FinancialData(BaseModel):
    period: str
    currency: str
    data: Dict[str, Any] # Keyed by TemplateField.key
    metadata: Dict[str, Any]

class SyncConfig(BaseModel):
    app_id: str
    app_secret: str
    base_id: str
    table_id: str
