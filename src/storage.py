import numpy as np
import json
import os
def save_data(embeddings, chunks):

    os.makedirs("data/vector_store", exist_ok=True)

    np.save("data/vector_store/embeddings.npy", embeddings)

    with open("data/vector_store/chunks.json", "w", encoding="utf-8") as file:
        json.dump(chunks, file, indent=4, ensure_ascii=False)

    print("Data saved successfully!")