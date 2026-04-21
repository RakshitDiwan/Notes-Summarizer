import { getAccessToken } from './auth';

const API_KEY = process.env.REACT_APP_GEMINI_API_KEY;
const MODEL = process.env.REACT_APP_GEMINI_MODEL;
const BACKEND_URL = "http://127.0.0.1:8000/api";

// --- AI (Gemini) API Functions ---

const fetchGemini = async (prompt) => {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;
  
  const requestBody = {
    contents: [{ parts: [{ text: prompt }] }]
  };

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(requestBody)
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }

  const data = await response.json();
  const result = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  
  if (!result) {
    throw new Error("Invalid response format from Gemini API");
  }

  return result;
};

export const summarizeNote = async (noteContent) => {
  const prompt = `Summarize the following text in concise bullet points:\n\n${noteContent}`;
  return await fetchGemini(prompt);
};

export const generateTags = async (noteContent) => {
  const prompt = `Based on the following text, generate 3 to 4 short, relevant tags. Output them as a comma-separated list (e.g. tag1, tag2, tag3) without any extra text or \# symbols.\n\nText:\n${noteContent}`;
  const response = await fetchGemini(prompt);
  return response.split(',').map(tag => tag.trim());
};

export const extractActionItems = async (noteContent) => {
  const prompt = `Extract any actionable items, to-dos, or deliverables from the following text. Present them simply as a bulleted list. If there are no action items, reply with exactly "No action items found."\n\nText:\n${noteContent}`;
  return await fetchGemini(prompt);
};

// --- Django Backend API Functions ---

const getAuthHeaders = () => {
    const token = getAccessToken();
    return {
        "Content-Type": "application/json",
        ...(token ? { "Authorization": `Bearer ${token}` } : {})
    };
};

export const loginUser = async (username, password) => {
    const response = await fetch(`${BACKEND_URL}/token/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
    });
    if (!response.ok) throw new Error("Login failed. Check credentials.");
    return await response.json();
};

export const registerUser = async (username, email, password) => {
    const response = await fetch(`${BACKEND_URL}/register/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password })
    });
    if (!response.ok) throw new Error("Registration failed.");
    return await response.json();
};

export const getNotes = async () => {
    const response = await fetch(`${BACKEND_URL}/notes/`, {
        headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error(`${response.status}: Failed to fetch notes.`);
    return await response.json();
};

export const createNote = async (noteData) => {
    const response = await fetch(`${BACKEND_URL}/notes/`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(noteData)
    });
    if (!response.ok) throw new Error(`${response.status}: Failed to create note.`);
    return await response.json();
};

export const updateNoteApi = async (id, noteData) => {
    const response = await fetch(`${BACKEND_URL}/notes/${id}/`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: JSON.stringify(noteData)
    });
    if (!response.ok) throw new Error(`${response.status}: Failed to update note.`);
    return await response.json();
};

export const deleteNoteApi = async (id) => {
    const response = await fetch(`${BACKEND_URL}/notes/${id}/`, {
        method: "DELETE",
        headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error(`${response.status}: Failed to delete note.`);
    return true;
};
