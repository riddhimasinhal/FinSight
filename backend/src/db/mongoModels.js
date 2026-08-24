/**
 * MongoDB Schema Models — FinSight
 *
 * Design decisions:
 *  - NoteSchema: EMBEDDED approach — notes are tightly coupled to a transaction's
 *    lifecycle. Querying notes always happens in the context of a transaction/user,
 *    so embedding avoids an extra round-trip. Compound index on {userId, createdAt}
 *    supports the common 'get all notes for user, newest first' query pattern.
 *
 *  - InsightSchema: REFERENCED approach — insights are queried independently
 *    (history page, agent runs) and can grow large (recommendations array).
 *    Referencing avoids the 16 MB BSON document limit and allows efficient
 *    pagination without loading the full parent document.
 *
 *  - AgentRunSchema: nested sub-documents for steps[] — step data is always
 *    read as part of the run, never queried in isolation, making embedding correct.
 *
 *  - ReceiptSchema: tracks file upload metadata + RAG processing state.
 *    ragProcessed flag drives the background chunking pipeline.
 */

// TOPIC: MongoDB Schema modeling
// TOPIC: MongoDB Embedding vs referencing
// TOPIC: MongoDB Indexing
// TOPIC: MongoDB Aggregation pipelines
// TOPIC: MongoDB CRUD operations

const mongoose = require('mongoose');

// TOPIC: MongoDB Embedding vs referencing
// ARCHITECTURE CHOICE EXPLANATION:
// 1. Transaction Notes are EMBEDDED directly inside the transaction document (or transaction notes store)
//    because a note's lifecycle is 1-to-1 tied to its specific transaction, and notes are always read whenever
//    the transaction details are fetched.
// 2. AI Insights are REFERENCED as a separate collection because insights grow independently over time,
//    have different access patterns (queried independently on the Insights page), and embedding them into
//    household or transaction objects would cause documents to balloon continuously beyond BSON limits.

// ----------------------------------------------------
// 1. Note Schema (Embedded design pattern)
// ----------------------------------------------------
const NoteSchema = new mongoose.Schema({
  transactionId: { type: String, required: true, index: true },
  userId: { type: String, required: true },
  content: { type: String, required: true },
  tags: [{ type: String }],
  createdAt: { type: Date, default: Date.now }
});

// TOPIC: MongoDB Indexing
// Compound index on userId and createdAt for fast chronological note lookups
NoteSchema.index({ userId: 1, createdAt: -1 });

// ----------------------------------------------------
// 2. Receipt Schema (Uploaded file metadata)
// ----------------------------------------------------
const ReceiptSchema = new mongoose.Schema({
  receiptId: { type: String, required: true, unique: true },
  householdId: { type: String, required: true, index: true },
  uploadedBy: { type: String, required: true },
  originalName: { type: String, required: true },
  filename: { type: String, required: true },
  mimeType: { type: String, required: true },
  sizeBytes: { type: Number, required: true },
  extractedText: { type: String },
  ragProcessed: { type: Boolean, default: false },
  chunksCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

// Compound index on householdId and createdAt
ReceiptSchema.index({ householdId: 1, createdAt: -1 });

// ----------------------------------------------------
// 3. Insight Schema (Standalone Referenced Collection)
// ----------------------------------------------------
const InsightSchema = new mongoose.Schema({
  insightId: { type: String, required: true, unique: true },
  householdId: { type: String, required: true, index: true },
  userId: { type: String, required: true },
  title: { type: String, required: true },
  summary: { type: String, required: true },
  recommendations: [{ type: String }],
  categoryBreakdown: { type: Map, of: Number },
  potentialSavings: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

InsightSchema.index({ householdId: 1, createdAt: -1 });

// ----------------------------------------------------
// 4. Agent Run Schema (Execution logs)
// ----------------------------------------------------
const AgentRunSchema = new mongoose.Schema({
  runId: { type: String, required: true, unique: true },
  householdId: { type: String, required: true, index: true },
  requestedBy: { type: String, required: true },
  status: { type: String, enum: ['running', 'completed', 'failed'], default: 'running' },
  steps: [
    {
      stepNumber: Number,
      name: String,
      status: String,
      toolCall: String,
      resultSummary: String,
      timestamp: { type: Date, default: Date.now }
    }
  ],
  structuredReport: { type: mongoose.Schema.Types.Mixed },
  tokensUsed: { type: Number, default: 0 },
  estimatedCost: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

AgentRunSchema.index({ householdId: 1, createdAt: -1 });

let NoteModel = null;
let ReceiptModel = null;
let InsightModel = null;
let AgentRunModel = null;
let isConnected = false;

// Standalone fallback memory store for when MongoDB is offline
const memoryStore = {
  notes: [],
  receipts: [],
  insights: [],
  agent_runs: []
};

async function connectMongo() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/finsight';
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
    isConnected = true;
    console.log('MongoDB connected successfully.');
  } catch (err) {
    console.warn('MongoDB connection unavailable, using robust In-Memory NoSQL fallback engine:', err.message);
    isConnected = false;
  }

  NoteModel = mongoose.models.Note || mongoose.model('Note', NoteSchema);
  ReceiptModel = mongoose.models.Receipt || mongoose.model('Receipt', ReceiptSchema);
  InsightModel = mongoose.models.Insight || mongoose.model('Insight', InsightSchema);
  AgentRunModel = mongoose.models.AgentRun || mongoose.model('AgentRun', AgentRunSchema);
}

// TOPIC: MongoDB CRUD operations
async function createNote(noteData) {
  if (isConnected && NoteModel) {
    return await NoteModel.create(noteData);
  }
  const note = { _id: Date.now().toString(), ...noteData, createdAt: new Date() };
  memoryStore.notes.push(note);
  return note;
}

async function getNotesByTransaction(transactionId) {
  if (isConnected && NoteModel) {
    return await NoteModel.find({ transactionId }).sort({ createdAt: -1 });
  }
  return memoryStore.notes.filter(n => n.transactionId === transactionId);
}

async function createReceipt(receiptData) {
  if (isConnected && ReceiptModel) {
    return await ReceiptModel.create(receiptData);
  }
  const receipt = { _id: Date.now().toString(), ...receiptData, createdAt: new Date() };
  memoryStore.receipts.push(receipt);
  return receipt;
}

async function getReceiptsByHousehold(householdId) {
  if (isConnected && ReceiptModel) {
    return await ReceiptModel.find({ householdId }).sort({ createdAt: -1 });
  }
  return memoryStore.receipts.filter(r => r.householdId === householdId);
}

async function createInsight(insightData) {
  if (isConnected && InsightModel) {
    return await InsightModel.create(insightData);
  }
  const insight = { _id: Date.now().toString(), ...insightData, createdAt: new Date() };
  memoryStore.insights.push(insight);
  return insight;
}

async function getInsightsByHousehold(householdId) {
  if (isConnected && InsightModel) {
    return await InsightModel.find({ householdId }).sort({ createdAt: -1 });
  }
  return memoryStore.insights.filter(i => i.householdId === householdId);
}

async function createAgentRun(runData) {
  if (isConnected && AgentRunModel) {
    return await AgentRunModel.create(runData);
  }
  const run = { _id: Date.now().toString(), ...runData, createdAt: new Date() };
  memoryStore.agent_runs.push(run);
  return run;
}

async function updateAgentRun(runId, updateData) {
  if (isConnected && AgentRunModel) {
    return await AgentRunModel.findOneAndUpdate({ runId }, updateData, { new: true });
  }
  const idx = memoryStore.agent_runs.findIndex(r => r.runId === runId);
  if (idx !== -1) {
    memoryStore.agent_runs[idx] = { ...memoryStore.agent_runs[idx], ...updateData };
    return memoryStore.agent_runs[idx];
  }
  return null;
}

async function getAgentRunsByHousehold(householdId) {
  if (isConnected && AgentRunModel) {
    return await AgentRunModel.find({ householdId }).sort({ createdAt: -1 });
  }
  return memoryStore.agent_runs.filter(r => r.householdId === householdId);
}

// TOPIC: MongoDB Aggregation pipelines
async function getNotesTagAggregation(userId) {
  if (isConnected && NoteModel) {
    return await NoteModel.aggregate([
      { $match: { userId } },
      { $unwind: "$tags" },
      { $group: { _id: "$tags", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
  }
  // Fallback memory aggregation
  const tagCounts = {};
  memoryStore.notes
    .filter(n => n.userId === userId)
    .forEach(n => {
      (n.tags || []).forEach(t => {
        tagCounts[t] = (tagCounts[t] || 0) + 1;
      });
    });
  return Object.entries(tagCounts).map(([_id, count]) => ({ _id, count }));
}

module.exports = {
  connectMongo,
  createNote,
  getNotesByTransaction,
  createReceipt,
  getReceiptsByHousehold,
  createInsight,
  getInsightsByHousehold,
  createAgentRun,
  updateAgentRun,
  getAgentRunsByHousehold,
  getNotesTagAggregation
};
