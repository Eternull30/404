// lib/visit-memory.ts
// LocalStorage-based visit memory with graceful fallback
// Stores only versioned visit count, choice and completion flags
// No path history, identity, or network analytics

const STORAGE_KEY = 'the-last-light-v1';

export interface VisitMemory {
  visitCount: number;
  lastChoice: 'MERCY' | 'DEFIANCE' | null;
  completed: boolean;
}

const DEFAULT_MEMORY: VisitMemory = {
  visitCount: 0,
  lastChoice: null,
  completed: false,
};

function isStorageAvailable(): boolean {
  try {
    const test = '__storage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}

export function loadMemory(): VisitMemory {
  if (!isStorageAvailable()) return { ...DEFAULT_MEMORY };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_MEMORY };
    const parsed = JSON.parse(raw);
    return {
      visitCount: typeof parsed.visitCount === 'number' ? parsed.visitCount : 0,
      lastChoice: parsed.lastChoice === 'MERCY' || parsed.lastChoice === 'DEFIANCE' ? parsed.lastChoice : null,
      completed: typeof parsed.completed === 'boolean' ? parsed.completed : false,
    };
  } catch {
    return { ...DEFAULT_MEMORY };
  }
}

export function saveMemory(memory: Partial<VisitMemory>): void {
  if (!isStorageAvailable()) return;
  try {
    const current = loadMemory();
    const updated = { ...current, ...memory };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Silently fail — storage unavailable should not break play
  }
}

export function incrementVisit(): number {
  const current = loadMemory();
  const newCount = current.visitCount + 1;
  saveMemory({ visitCount: newCount });
  return newCount;
}

export function clearMemory(): void {
  if (!isStorageAvailable()) return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Silently fail
  }
}
