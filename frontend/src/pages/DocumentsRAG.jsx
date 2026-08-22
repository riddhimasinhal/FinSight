// TOPIC: File upload handling
// TOPIC: RAG
// TOPIC: Prompt injection awareness & defenses
// TOPIC: Form handling
// TOPIC: Responsive layout & styling

import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';
import { UploadCloud, Search, FileText, CheckCircle, Database, ShieldAlert } from 'lucide-react';

export default function DocumentsRAG() {
  const [receipts, setReceipts] = useState([]);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    loadReceipts();
  }, []);

  async function loadReceipts() {
    try {
      const data = await apiFetch('/documents/receipts?householdId=hh_rivera');
      setReceipts(data);
    } catch (e) {
      console.error(e);
    }
  }

  // TOPIC: File upload handling
  async function handleUpload(e) {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setUploadMsg(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('householdId', 'hh_rivera');

    try {
      const token = localStorage.getItem('finsight_token');
      const res = await fetch('http://localhost:5000/api/v1/documents/upload', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || 'Upload failed');

      setUploadMsg(`Document uploaded & indexed into RAG vector store (${data.chunksIndexed} chunks indexed).`);
      setFile(null);
      await loadReceipts();
    } catch (err) {
      setUploadMsg(`Error: ${err.message}`);
    } finally {
      setUploading(false);
    }
  }

  // TOPIC: RAG
  async function handleRAGSearch(e) {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearching(true);
    try {
      const data = await apiFetch('/documents/search', {
        method: 'POST',
        body: JSON.stringify({
          queryText: searchQuery,
          householdId: 'hh_rivera'
        })
      });
      setSearchResults(data);
    } catch (err) {
      console.error(err);
    } finally {
      setSearching(false);
    }
  }

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '32px 24px' }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 700 }}>RAG Vector Search & Document Repository</h1>
        <p style={{ color: '#9ca3af', marginTop: 4 }}>
          Uploaded receipts & bank statements are chunked, embedded into vector indexes, and retrieved to ground AI recommendations.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 32 }}>
        {/* TOPIC: File upload handling Dropzone */}
        <div className="glass-card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: 16 }}>Upload Statement / Receipt</h2>
          <form onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{
              border: '2px dashed rgba(99, 102, 241, 0.4)',
              borderRadius: 12,
              padding: 32,
              textAlign: 'center',
              background: 'rgba(99, 102, 241, 0.05)',
              cursor: 'pointer'
            }}>
              <UploadCloud size={36} color="#6366f1" style={{ marginBottom: 12 }} />
              <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>Select PDF, CSV, or Image File</div>
              <div style={{ color: '#9ca3af', fontSize: '0.8rem', marginTop: 4 }}>Supports Bank Statements & Merchant Receipts (Max 10MB)</div>
              <input
                type="file"
                onChange={(e) => setFile(e.target.files[0])}
                style={{ marginTop: 12, fontSize: '0.85rem' }}
              />
            </div>

            {file && (
              <div style={{ fontSize: '0.85rem', color: '#a5b4fc' }}>
                Selected: <strong>{file.name}</strong> ({Math.round(file.size / 1024)} KB)
              </div>
            )}

            {uploadMsg && (
              <div style={{ padding: 12, borderRadius: 8, background: uploadMsg.startsWith('Error') ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)', color: uploadMsg.startsWith('Error') ? '#fca5a5' : '#6ee7b7', fontSize: '0.85rem' }}>
                {uploadMsg}
              </div>
            )}

            <button type="submit" className="btn-primary" disabled={!file || uploading} style={{ alignSelf: 'flex-start' }}>
              {uploading ? 'Processing & Vector Indexing...' : 'Upload & Index into RAG'}
            </button>
          </form>
        </div>

        {/* TOPIC: RAG Search Interface */}
        <div className="glass-card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: 16 }}>Grounding Vector RAG Search</h2>
          <form onSubmit={handleRAGSearch} style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
            <input
              type="text"
              className="input-field"
              placeholder="Query uploaded receipts (e.g. Trader Joe's organic milk...)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button type="submit" className="btn-primary" disabled={searching}>
              <Search size={18} /> {searching ? 'Searching...' : 'Vector Search'}
            </button>
          </form>

          {searchResults && (
            <div>
              <div style={{ fontSize: '0.85rem', color: '#9ca3af', marginBottom: 12 }}>
                Retrieved <strong>{searchResults.matchCount}</strong> grounded document chunks for query <em>"{searchResults.query}"</em>:
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {searchResults.results.map((res, idx) => (
                  <div key={idx} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', padding: 12, borderRadius: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#6366f1', marginBottom: 4 }}>
                      <span>Chunk #{idx + 1}</span>
                      <span>Cosine Similarity: {(res.similarityScore * 100).toFixed(1)}%</span>
                    </div>
                    <p style={{ fontSize: '0.85rem', color: '#f3f4f6' }}>"{res.chunk}"</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Uploaded Documents List */}
      <div className="glass-card" style={{ padding: 24 }}>
        <h2 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: 16 }}>Indexed Receipts & Statements Metadata (MongoDB)</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
          {receipts.length === 0 ? (
            <p style={{ color: '#9ca3af' }}>No documents uploaded yet.</p>
          ) : (
            receipts.map((r, idx) => (
              <div key={idx} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', padding: 16, borderRadius: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <FileText size={20} color="#6366f1" />
                  <div style={{ fontWeight: 600, fontSize: '0.9rem', wordBreak: 'break-all' }}>{r.originalName}</div>
                </div>
                <div style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
                  Size: {Math.round(r.sizeBytes / 1024)} KB | RAG Chunks: {r.chunksCount}
                </div>
                <div style={{ marginTop: 8 }}>
                  <span className="badge badge-income">RAG Vector Indexed</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
