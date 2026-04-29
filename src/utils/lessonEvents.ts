type Listener = () => void;

const listeners = new Set<Listener>();

export const lessonEvents = {
  onProgressSaved(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  emitProgressSaved() {
    listeners.forEach((fn) => fn());
  },
};
