
import numpy as np
import json

from src.embeddings import generate_embedding


# 1. Load saved embeddings and chunks
def load_data():

    embeddings = np.load("data/vector_store/embeddings.npy")

    with open("data/vector_store/chunks.json", "r", encoding="utf-8") as file:
        chunks = json.load(file)

    return embeddings, chunks


# 2. Calculate cosine similarity
def cosine_similarity(query_embedding, embeddings):

    query_norm = np.linalg.norm(query_embedding)

    embeddings_norm = np.linalg.norm(embeddings, axis=1)

    similarities = np.dot(embeddings, query_embedding) / (
        embeddings_norm * query_norm
    )

    return similarities


# 3. Retrieve the most relevant chunks
def retrieve(query, top_k=3):

    # Load stored data
    embeddings, chunks = load_data()

    # Convert the user's question into an embedding
    query_embedding = generate_embedding(query)

    # Compare query embedding with stored embeddings
    similarities = cosine_similarity(query_embedding, embeddings)

    # Get indices of the top matching chunks
    top_indices = np.argsort(similarities)[::-1][:top_k]

    results = []

    # Collect the matching chunks
    for index in top_indices:

        result = {
            "page_number": chunks[index]["page_number"],
            "text": chunks[index]["text"],
            "similarity": float(similarities[index])
        }

        results.append(result)

    return results
