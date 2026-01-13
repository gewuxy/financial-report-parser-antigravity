from fastapi import APIRouter, UploadFile, File, HTTPException
from typing import List
from models import Template, FinancialData, SyncConfig, TemplateField
from services.pdf_extractor import extract_text_from_pdf
from services.llm_parser import parse_with_llm
from services.feishu_sync import sync_to_feishu
from services.translator import translate_to_key
from pydantic import BaseModel

router = APIRouter()

# In-memory storage for templates (would be DB in production)
TEMPLATES = [
    Template(
        id="default",
        name="Standard Financial Report",
        fields=[
            TemplateField(key="revenue", label="Revenue", type="currency"),
            TemplateField(key="net_income", label="Net Income", type="currency"),
            TemplateField(key="total_assets", label="Total Assets", type="currency"),
            TemplateField(key="total_liabilities", label="Total Liabilities", type="currency"),
        ]
    ),
    Template(
        id="bank_std",
        name="Bank Financial Report",
        fields=[
            TemplateField(key="operating_income", label="Operating Income", type="currency", unit="million"),
            TemplateField(key="net_interest_income", label="Net Interest Income", type="currency", unit="million"),
            TemplateField(key="non_interest_income", label="Non-Interest Income", type="currency", unit="million"),
            TemplateField(key="net_profit", label="Net Profit", type="currency", unit="million"),
            TemplateField(key="total_assets", label="Total Assets", type="currency", unit="million"),
            TemplateField(key="total_liabilities", label="Total Liabilities", type="currency", unit="million"),
            TemplateField(key="total_equity", label="Total Equity", type="currency", unit="million"),
            TemplateField(key="npl_ratio", label="NPL Ratio", type="number", unit="%"),
            TemplateField(key="capital_adequacy_ratio", label="Capital Adequacy Ratio", type="number", unit="%"),
        ]
    )
]

class TranslationRequest(BaseModel):
    text: str

@router.post("/translate")
def translate_text(request: TranslationRequest):
    key = translate_to_key(request.text)
    return {"key": key}

@router.post("/parse", response_model=FinancialData)
async def parse_report(file: UploadFile = File(...), template_id: str = "default"):
    # Find template
    template = next((t for t in TEMPLATES if t.id == template_id), TEMPLATES[0])
    
    # 1. Read file
    content = await file.read()
    
    # 2. Extract Text
    text = await extract_text_from_pdf(content)
    
    # 3. Intelligent Parse
    data = await parse_with_llm(text, template)
    
    return data

@router.get("/templates", response_model=List[Template])
def get_templates():
    return TEMPLATES

@router.post("/templates")
def create_template(template: Template):
    if not template.id:
        import uuid
        template.id = str(uuid.uuid4())
    TEMPLATES.append(template)
    return template

@router.put("/templates/{template_id}")
def update_template(template_id: str, template: Template):
    for i, t in enumerate(TEMPLATES):
        if t.id == template_id:
            # Preserve ID if not in payload
            if not template.id:
                template.id = template_id
            TEMPLATES[i] = template
            return template
    raise HTTPException(status_code=404, detail="Template not found")

@router.delete("/templates/{template_id}")
def delete_template(template_id: str):
    for i, t in enumerate(TEMPLATES):
        if t.id == template_id:
            deleted = TEMPLATES.pop(i)
            return {"status": "success", "deleted": deleted}
    raise HTTPException(status_code=404, detail="Template not found")


@router.post("/sync")
async def sync_data(config: SyncConfig, data: FinancialData):
    try:
        result = await sync_to_feishu(config, data)
        return {"status": "success", "response": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

