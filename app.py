
import streamlit as st
import os

from src.ingestion import extract_pages
from src.ppt_ingestion import extract_slides
from src.chunking import chunk_pages
from src.embeddings import generate_embeddings
from src.storage import save_data
from src.retrieval import retrieve
from src.generation import generate_answer


# -----------------------------
# PAGE CONFIGURATION
# -----------------------------

st.set_page_config(
    page_title="Personal Study Assistant",
    page_icon="📚",
    layout="centered"
)

st.title("📚 Personal Study Assistant")
st.caption(
    "Your AI-powered study companion. "
    "Upload notes, understand concepts and prepare smarter."
)


# -----------------------------
# SESSION STATE
# -----------------------------

if "document_loaded" not in st.session_state:
    st.session_state.document_loaded = False

if "document_name" not in st.session_state:
    st.session_state.document_name = None

if "chunks" not in st.session_state:
    st.session_state.chunks = []


# -----------------------------
# DOCUMENT UPLOAD
# -----------------------------

st.header("1. Upload Study Material")

uploaded_file = st.file_uploader(
    "Choose your study material",
    type=["pdf", "pptx"]
)

if uploaded_file is not None:

    st.write(f"Selected file: **{uploaded_file.name}**")

    if st.button("Process Document"):

        os.makedirs("data", exist_ok=True)

        file_extension = uploaded_file.name.split(".")[-1].lower()
        file_path = f"data/uploaded.{file_extension}"

        with open(file_path, "wb") as file:
            file.write(uploaded_file.getbuffer())

        try:
            with st.spinner("Extracting and processing your document..."):

                # Extract content based on file format
                if file_extension == "pdf":
                    pages = extract_pages(file_path)

                elif file_extension == "pptx":
                    pages = extract_slides(file_path)

                else:
                    st.error("Unsupported file format.")
                    st.stop()

                if not pages:
                    st.error("No readable text was found in this document.")
                    st.stop()

                # Chunk the extracted content
                chunks = chunk_pages(pages)

                # Generate embeddings
                embeddings = generate_embeddings(chunks)

                # Save embeddings and chunks
                save_data(embeddings, chunks)

                # Store information in session
                st.session_state.chunks = chunks
                st.session_state.document_loaded = True
                st.session_state.document_name = uploaded_file.name

            st.success(
                f"Document processed successfully! "
                f"{len(pages)} pages/slides and "
                f"{len(chunks)} chunks created."
            )

        except Exception as error:
            st.error(f"Something went wrong: {error}")


# -----------------------------
# DOCUMENT STATUS
# -----------------------------

if st.session_state.document_loaded:

    st.divider()

    st.success(
        f"Currently loaded: {st.session_state.document_name}"
    )


# -----------------------------
# QUESTION ANSWERING
# -----------------------------

st.header("2. Ask Your Questions")

question = st.text_input(
    "What would you like to understand?",
    placeholder="Example: Explain software engineering..."
)

if st.button("Get Answer"):

    if not st.session_state.document_loaded:
        st.warning("Please upload and process a document first.")

    elif not question.strip():
        st.warning("Please enter a question.")

    else:

        try:
            with st.spinner("Searching your notes and generating an answer..."):

                results = retrieve(question)
                answer = generate_answer(question, results)

            st.subheader("Answer")
            st.markdown(answer)

            st.subheader("Sources")

            for result in results:

                with st.expander(
                    f"Page / Slide {result['page_number']} "
                    f"| Similarity: {result['similarity']:.3f}"
                ):

                    st.write(result["text"])

        except Exception as error:
            st.error(f"Something went wrong: {error}")


# -----------------------------
# FOOTER
# -----------------------------

st.divider()

st.caption(
    "Built with Python, Streamlit, Sentence Transformers "
    "and Ollama."
)
