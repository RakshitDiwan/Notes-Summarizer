const STORAGE_KEY = 'ai_notes_app_data';

export const getNotes = () => {
  const data = localStorage.getItem(STORAGE_KEY);
  if (data) {
    try {
      return JSON.parse(data);
    } catch (e) {
      console.error("Error parsing notes from local storage", e);
      return [];
    }
  }
  return [];
};

export const saveNotes = (notes) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
};
