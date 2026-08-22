// TOPIC: JS Fundamentals - async/await
// TOPIC: LLM/async data fetching

const API_BASE_URL = 'http://localhost:5000/api/v1';

// TOPIC: JS Fundamentals - async/await
// Async data fetching helper utilizing modern async/await syntax
export async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem('finsight_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };

  const config = {
    ...options,
    headers
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || `API Request Failed with status ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`[API FETCH ERROR] ${endpoint}:`, error.message);
    throw error;
  }
}
