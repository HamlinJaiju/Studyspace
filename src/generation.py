
import ollama


MODEL = "llama3.2:3b"


def generate_answer(query, retrieved_chunks):

    context = ""

    for chunk in retrieved_chunks:
        context += (
            f"\nSource: Page {chunk['page_number']}\n"
            f"{chunk['text']}\n"
        )

    response = ollama.chat(
        model=MODEL,
        messages=[
            {
                "role": "system",
                "content": """
                You are a helpful personal study assistant.

                Answer using ONLY the provided study material.
                If information is missing, say so.
                Explain concepts clearly and mention source pages.
                """
            },
            {
                "role": "user",
                "content": f"""
                Study material:
                {context}

                Question:
                {query}
                """
            }
        ]
    )

    return response["message"]["content"]


def generate_document_overview(chunks):

    # Divide the document chunks into batches
    batch_size = 5
    batch_summaries = []

    for start in range(0, len(chunks), batch_size):

        batch = chunks[start:start + batch_size]

        context = ""

        for chunk in batch:
            context += (
                f"\nPage {chunk['page_number']}:\n"
                f"{chunk['text']}\n"
            )

        # Summarise each batch
        response = ollama.chat(
            model=MODEL,
            messages=[
                {
                    "role": "system",
                    "content": """
                    You are an academic study assistant.

                    Identify the important topics, concepts,
                    definitions and explanations in the material.

                    Do not invent information.
                    Preserve relevant page numbers.
                    """
                },
                {
                    "role": "user",
                    "content": f"Summarise these study notes:\n{context}"
                }
            ]
        )

        batch_summaries.append(response["message"]["content"])

    # Combine the individual batch summaries
    combined_context = "\n\n".join(batch_summaries)

    final_response = ollama.chat(
        model=MODEL,
        messages=[
            {
                "role": "system",
                "content": """
                You are an expert exam-preparation assistant.

                Create a structured overview of the entire document.

                Include:
                1. Main topics
                2. Important subtopics
                3. Key definitions
                4. Important concepts to revise

                Preserve page references from the summaries.
                Do not introduce information that is not present
                in the provided material.
                """
            },
            {
                "role": "user",
                "content": combined_context
            }
        ]
    )

    return final_response["message"]["content"]
