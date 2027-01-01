from sentence_transformers import SentenceTransformer

# Load the embedding model
model = SentenceTransformer("all-MiniLM-L6-v2")


# Generate embedding for one text
def generate_embedding(text):
    embedding = model.encode(text)
    return embedding


# Generate embeddings for multiple chunks
def generate_embeddings(chunks):
    texts = [chunk["text"] for chunk in chunks]

    embeddings = model.encode(texts)

    return embeddings