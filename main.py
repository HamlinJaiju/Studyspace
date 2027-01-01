
from src.retrieval import retrieve
from src.generation import generate_answer


# Ask a question
question = "What is software engineering?"


# Step 1: Retrieve relevant chunks
results = retrieve(question)


# Step 2: Generate an answer using retrieved chunks
answer = generate_answer(question, results)


# Step 3: Display the answer
print("\n========== STUDY ASSISTANT ==========")

print("\nQUESTION:")
print(question)

print("\nANSWER:")
print(answer)

print("\n========== SOURCES ==========")

for result in results:
    print(
        f"Page {result['page_number']} "
        f"(Similarity: {result['similarity']:.3f})"
    )
