def chunk_pages(pages, chunk_size=500, overlap=50):
    chunks = []
    for page in pages:
        text = page["text"]
        page_number = page["page_number"]
        start = 0
        while start < len(text):
            end = start + chunk_size
            chunk_text = text[start:end]
            if chunk_text.strip():
                chunk = {
                    "page_number": page_number,
                    "text": chunk_text
                }
                chunks.append(chunk)
            start += chunk_size - overlap

    return chunks

