import pdfplumber
import logging

logger = logging.getLogger(__name__)

async def extract_text_from_pdf(file_bytes: bytes) -> str:
    """
    Extracts text from a PDF file (bytes).
    Uses pdfplumber for native PDFs.
    TODO: Add OCR fallback for scanned PDFs.
    """
    text_content = ""
    try:
        from io import BytesIO
        with pdfplumber.open(BytesIO(file_bytes)) as pdf:
            for page in pdf.pages:
                text = page.extract_text()
                if text:
                    text_content += text + "\n"
        
        if not text_content.strip():
            logger.warning("No text extracted. PDF might be scanned/image-based.")
            return "[SCANNED_PDF_DETECTED] Text could not be extracted via standard methods."
            
        return text_content
    except Exception as e:
        logger.error(f"Error parsing PDF: {e}")
        raise e
