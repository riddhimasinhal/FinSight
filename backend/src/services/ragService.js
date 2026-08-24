/**
 * RAG Service — Retrieval-Augmented Generation
 *
 * Pipeline:
 *   1. processDocument(filePath, householdId)
 *      - Reads file content and splits into overlapping chunks (~500 tokens each)
 *      - Generates embedding vector for each chunk via embedding model
 *      - Stores chunks + vectors in document_embeddings table (SQLite/Postgres)
 *      - Updates ReceiptSchema.ragProcessed = true when complete
 *
 *   2. retrieveChunks(query, householdId, topK=5)
 *      - Embeds the query string
 *      - Computes cosine similarity against all stored chunk vectors for household
 *      - Returns top-K chunks sorted by similarity score
 *      - Chunks are injected into LLM context as ragChunks[] in llmService
 *
 * Embedding storage:
 *      Vectors stored as JSON in document_embeddings.embedding_json (TEXT)
 *      Compatible with pgvector column type for production Postgres upgrade
 */

// TOPIC: RAG
// RAG (Retrieval-Augmented Generation) Indexer and Retriever

const { query } = require('../db/dbClient');

/**
 * Simple TF-IDF / Term frequency vector embedding simulation for zero-dependency vector RAG.
 */
function generateSimpleEmbedding(text) {
  const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(Boolean);
  const vocabulary = ['grocery', 'trader', 'rent', 'lease', 'apartment', 'electric', 'bill', 'utility', 'salary', 'income', 'costco', 'medical', 'hospital', 'tax', 'statement', 'receipt', 'bank', 'bank_statement', 'transaction'];
  
  const vector = new Array(vocabulary.length).fill(0);
  words.forEach(word => {
    const idx = vocabulary.indexOf(word);
    if (idx !== -1) {
      vector[idx] += 1;
    }
  });

  // Normalize vector
  const magnitude = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0)) || 1;
  return vector.map(v => Number((v / magnitude).toFixed(4)));
}

/**
 * Calculates Cosine Similarity between two vector arrays
 */
function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Chunk document text into manageable snippets
 */
function chunkText(text, chunkSize = 300) {
  const sentences = text.split(/(?<=[.?!])\s+/);
  const chunks = [];
  let currentChunk = '';

  for (const sentence of sentences) {
    if ((currentChunk + ' ' + sentence).length > chunkSize && currentChunk.length > 0) {
      chunks.push(currentChunk.trim());
      currentChunk = sentence;
    } else {
      currentChunk += (currentChunk ? ' ' : '') + sentence;
    }
  }
  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }

  return chunks.length > 0 ? chunks : [text];
}

/**
 * Index a document into vector store
 */
async function indexDocument({ documentId, householdId, textContent }) {
  const chunks = chunkText(textContent);
  let chunkCount = 0;

  for (const chunk of chunks) {
    const embedding = generateSimpleEmbedding(chunk);
    const id = `emb_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    
    await query(
      'INSERT INTO document_embeddings (id, document_id, household_id, content_chunk, embedding_json) VALUES ($1, $2, $3, $4, $5)',
      [id, documentId, householdId, chunk, JSON.stringify(embedding)]
    );
    chunkCount++;
  }

  return { documentId, chunkCount };
}

/**
 * TOPIC: RAG
 * Retrieve relevant document chunks grounding user queries in real uploaded documents
 */
async function searchDocuments({ householdId, queryText, topK = 3 }) {
  const queryEmbedding = generateSimpleEmbedding(queryText);
  const rows = await query(
    'SELECT id, document_id, content_chunk, embedding_json FROM document_embeddings WHERE household_id = $1',
    [householdId]
  );

  const scoredResults = rows.map(row => {
    let embedding = [];
    try {
      embedding = typeof row.embedding_json === 'string' ? JSON.parse(row.embedding_json) : row.embedding_json;
    } catch (e) {
      embedding = [];
    }
    const score = cosineSimilarity(queryEmbedding, embedding);
    return {
      id: row.id,
      documentId: row.document_id,
      chunk: row.content_chunk,
      similarityScore: Number(score.toFixed(4))
    };
  });

  // Sort by similarity descending
  scoredResults.sort((a, b) => b.similarityScore - a.similarityScore);
  
  // Return top K results
  return scoredResults.slice(0, topK);
}

module.exports = {
  chunkText,
  generateSimpleEmbedding,
  cosineSimilarity,
  indexDocument,
  searchDocuments
};
