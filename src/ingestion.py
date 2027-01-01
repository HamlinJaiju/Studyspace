import pymupdf


def extract_pages(pdf_path):

    doc = pymupdf.open(pdf_path)

    pages = []

    for page_number, page in enumerate(doc):

        page_text = page.get_text()
        page_text = page_text.strip()

        # Skip pages with no extractable text
        if not page_text:
            continue

        page_data = {
            "page_number": page_number + 1,
            "text": page_text
        }

        pages.append(page_data)

    doc.close()

    return pages