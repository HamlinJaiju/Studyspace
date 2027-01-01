from pptx import Presentation


def extract_slides(ppt_path):

    presentation = Presentation(ppt_path)

    slides = []

    for slide_number, slide in enumerate(presentation.slides, start=1):

        slide_text = []

        for shape in slide.shapes:

            if shape.has_text_frame:
                text = shape.text.strip()

                if text:
                    slide_text.append(text)

            if shape.has_table:
                for row in shape.table.rows:
                    row_text = " | ".join(
                        cell.text.strip() for cell in row.cells
                    )
                    slide_text.append(row_text)

        combined_text = "\n".join(slide_text)

        if combined_text.strip():
            slides.append({
                "page_number": slide_number,
                "text": combined_text,
                "source_type": "pptx"
            })

    return slides