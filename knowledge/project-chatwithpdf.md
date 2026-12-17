# ChatWithPDF
## Overview
A local retrieval-augmented generation system for asking questions about PDF documents using a local language model.
## Technologies
Python, LangChain, Ollama, Phi-3, ChromaDB
## Source
https://github.com/DEEP171819/ChatWithPDF

## How does ChatWithPDF use RAG?
ChatWithPDF extracts PDF text, creates overlapping chunks, embeds them with all-MiniLM-L6-v2 and stores them in persistent ChromaDB. It retrieves the top four relevant chunks and uses local Phi-3 inference via Ollama to answer questions. The embedding model is cached; the Streamlit application is containerized with Docker.
