import { Injectable, signal, computed } from '@angular/core';

export interface DocumentState {
  content: string;
  isDirty: boolean;
  lastSaved: Date | null;
}

@Injectable({
  providedIn: 'root'
})
export class DocumentService {
  // Core state
  private state = signal<DocumentState>({
    content: '<h1>Untitled Draft</h1><p>Start writing or ask AI to generate a draft...</p>',
    isDirty: false,
    lastSaved: null
  });

  // Read-only signals
  content = computed(() => this.state().content);
  wordCount = computed(() => {
    const text = this.stripHtml(this.state().content);
    return text.trim().split(/\s+/).filter(w => w.length > 0).length;
  });

  updateContent(newContent: string) {
    this.state.update(s => ({
      ...s,
      content: newContent,
      isDirty: true
    }));
  }

  save() {
    // Mock save
    this.state.update(s => ({ ...s, isDirty: false, lastSaved: new Date() }));
  }

  private stripHtml(html: string) {
    const tmp = document.createElement("DIV");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
  }
}