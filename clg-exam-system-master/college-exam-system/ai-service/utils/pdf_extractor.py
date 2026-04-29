"""
PDF Text Extractor
Extracts text from PDF files for plagiarism detection
"""

import fitz
import pdfplumber
import io

def extract_text_from_pdf(file_path):
    """
    Extract text from PDF file using PyMuPDF (fitz)
    Falls back to pdfplumber if PyMuPDF fails
    
    Args:
        file_path: Path to PDF file
    
    Returns:
        Extracted text as string
    """
    text = ''
    
    try:
        doc = fitz.open(file_path)
        for page in doc:
            text += page.get_text()
        doc.close()
        
        if text.strip():
            return text
        
    except Exception as e:
        pass
    
    try:
        with pdfplumber.open(file_path) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + '\n'
        
        if text.strip():
            return text
        
    except Exception as e:
        pass
    
    return text


def extract_text_from_pdf_bytes(pdf_bytes):
    """
    Extract text from PDF bytes (for uploaded files)
    """
    text = ''
    
    try:
        doc = fitz.open(stream=pdf_bytes, filetype='pdf')
        for page in doc:
            text += page.get_text()
        doc.close()
        
        if text.strip():
            return text
        
    except Exception as e:
        pass
    
    try:
        with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + '\n'
        
        if text.strip():
            return text
        
    except Exception as e:
        pass
    
    return text


def extract_tables_from_pdf(file_path):
    """
    Extract tables from PDF file (for grade sheets, etc.)
    
    Returns list of tables, each table is list of lists
    """
    tables = []
    
    try:
        with pdfplumber.open(file_path) as pdf:
            for page in pdf.pages:
                page_tables = page.extract_tables()
                if page_tables:
                    tables.extend(page_tables)
    except Exception as e:
        pass
    
    return tables


def get_page_count(file_path):
    """
    Get number of pages in PDF
    """
    try:
        doc = fitz.open(file_path)
        count = len(doc)
        doc.close()
        return count
    except:
        return 0
