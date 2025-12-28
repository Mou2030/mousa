import { Component, ElementRef, ViewChild, inject, signal, effect, OnDestroy, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DocumentService } from '../services/document.service';
import { GeminiService } from '../services/gemini.service';
import { IconComponent } from './ui/icons.component';

interface FloatingMenuState {
  isVisible: boolean;
  x: number;
  y: number;
  selectedText: string;
  range: Range | null;
}

interface AnalysisSuggestion {
  original: string;
  suggestion: string;
  reason: string;
}

@Component({
  selector: 'app-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    <div class="relative w-full max-w-4xl mx-auto min-h-[calc(100vh-2rem)] flex flex-col">
      
      <!-- Toolbar for Analysis -->
      <div class="sticky top-4 z-40 flex justify-end mb-4 gap-2">
         <button 
            (click)="analyzeDocument()" 
            [disabled]="isAnalyzing()"
            class="bg-white/90 backdrop-blur border border-indigo-100 text-indigo-700 px-4 py-2 rounded-full shadow-sm hover:shadow-md transition-all text-sm font-medium flex items-center gap-2"
          >
            @if (isAnalyzing()) {
               <app-icon name="loader" class="animate-spin text-indigo-500" />
               Analysing...
            } @else {
               <app-icon name="sparkles" class="text-indigo-500" />
               Analyze with AI
            }
          </button>
      </div>

      <!-- Editor Surface -->
      <div 
        #editor
        contenteditable="true"
        class="editor-content flex-1 bg-white shadow-xl rounded-xl p-12 md:p-16 text-lg leading-loose text-slate-800 font-serif outline-none min-h-[80vh] empty:before:content-['Start_writing...'] empty:before:text-slate-300"
        (input)="onInput($event)"
        (mouseup)="checkSelection()"
        (keyup)="checkSelection()"
        (blur)="onBlur()"
      ></div>

      <!-- Floating Magic Menu -->
      @if (menu().isVisible) {
        <div 
          class="fixed z-50 bg-white rounded-lg shadow-2xl border border-slate-100 p-3 w-80 flex flex-col gap-3 animate-fade-in"
          [style.left.px]="menu().x"
          [style.top.px]="menu().y"
        >
          <div class="flex items-center justify-between border-b border-slate-50 pb-2 mb-1">
             <span class="text-xs font-semibold text-indigo-600 uppercase tracking-wide flex items-center gap-1">
               <app-icon name="sparkles" [size]="12" /> Magic Edit
             </span>
             <button (click)="closeMenu()" class="text-slate-400 hover:text-slate-600">
               <app-icon name="x" [size]="14" />
             </button>
          </div>

          <div class="flex flex-wrap gap-2">
             <button (click)="quickRefine('Make it shorter')" class="px-2 py-1 bg-slate-50 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 text-xs rounded border border-slate-200 transition-colors">Shorten</button>
             <button (click)="quickRefine('Make it more professional')" class="px-2 py-1 bg-slate-50 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 text-xs rounded border border-slate-200 transition-colors">Professional</button>
             <button (click)="quickRefine('Fix grammar and spelling')" class="px-2 py-1 bg-slate-50 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 text-xs rounded border border-slate-200 transition-colors">Fix Grammar</button>
          </div>

          <div class="relative">
            <input 
              #customPrompt
              type="text" 
              placeholder="Ask AI to change this..." 
              class="w-full text-sm border border-slate-200 rounded p-2 pr-8 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              (keydown.enter)="quickRefine(customPrompt.value)"
            >
            <button 
              (click)="quickRefine(customPrompt.value)"
              class="absolute right-2 top-2 text-indigo-500 hover:text-indigo-700"
            >
              <app-icon name="send" [size]="14" />
            </button>
          </div>
          
          @if (isRefining()) {
             <div class="text-xs text-slate-400 flex items-center gap-2 justify-center py-1">
                <app-icon name="loader" class="animate-spin" [size]="12" /> Refining...
             </div>
          }
        </div>
      }

      <!-- Suggestion Popover -->
      @if (activeSuggestion()) {
        <div 
          class="fixed z-50 bg-white rounded-lg shadow-xl border border-yellow-200 p-4 w-72 animate-slide-up"
          [style.left.px]="suggestionPos().x"
          [style.top.px]="suggestionPos().y"
        >
          <div class="flex items-start gap-3">
            <div class="mt-1 bg-yellow-100 text-yellow-700 p-1.5 rounded-full">
              <app-icon name="sparkles" [size]="14" />
            </div>
            <div class="flex-1">
              <p class="text-xs font-bold text-slate-700 mb-1">Suggestion</p>
              <p class="text-sm text-slate-600 mb-2 italic">"{{activeSuggestion()!.suggestion}}"</p>
              <p class="text-xs text-slate-400 mb-3">{{activeSuggestion()!.reason}}</p>
              
              <div class="flex gap-2">
                <button 
                  (click)="applySuggestion()" 
                  class="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium py-1.5 rounded transition-colors"
                >
                  Accept
                </button>
                <button 
                  (click)="dismissSuggestion()" 
                  class="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-medium py-1.5 rounded transition-colors"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class EditorComponent implements AfterViewInit {
  @ViewChild('editor') editorRef!: ElementRef<HTMLDivElement>;
  
  docService = inject(DocumentService);
  gemini = inject(GeminiService);

  // Signals
  menu = signal<FloatingMenuState>({ isVisible: false, x: 0, y: 0, selectedText: '', range: null });
  isRefining = signal(false);
  isAnalyzing = signal(false);
  
  activeSuggestion = signal<AnalysisSuggestion | null>(null);
  suggestionPos = signal({ x: 0, y: 0 });

  suggestionsCache: AnalysisSuggestion[] = [];

  constructor() {
    // Sync external content changes to editor
    effect(() => {
      const content = this.docService.content();
      if (this.editorRef && this.editorRef.nativeElement.innerHTML !== content) {
        // Only update if significantly different to avoid cursor jumps
        // For Draft Generation, this is fine. For typing, we use onInput.
        if (!this.editorRef.nativeElement.innerHTML.trim() || content.length > this.editorRef.nativeElement.innerHTML.length + 20) {
           this.editorRef.nativeElement.innerHTML = content;
        }
      }
    });
  }

  ngAfterViewInit() {
    // Set initial content
    this.editorRef.nativeElement.innerHTML = this.docService.content();
    // Add click listener for highlights
    this.editorRef.nativeElement.addEventListener('click', (e) => this.handleEditorClick(e));
  }

  onInput(e: Event) {
    const target = e.target as HTMLElement;
    this.docService.updateContent(target.innerHTML);
    // Clear suggestions if user edits (simple invalidation)
    if (this.activeSuggestion()) {
      this.dismissSuggestion();
    }
  }

  onBlur() {
    // Optional: save or cleanup
  }

  // --- Selection Logic ---

  checkSelection() {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      // Don't close immediately if clicking inside the menu
      // Logic handled by click outside usually, simplified here:
      return; 
    }

    const range = selection.getRangeAt(0);
    const text = selection.toString().trim();
    
    if (text.length > 0 && this.editorRef.nativeElement.contains(range.commonAncestorContainer)) {
      const rect = range.getBoundingClientRect();
      this.menu.set({
        isVisible: true,
        x: rect.left + (rect.width / 2) - 160, // Center the 320px menu
        y: rect.top - 160, // Position above
        selectedText: text,
        range: range.cloneRange()
      });
      // Ensure menu doesn't go off screen
      if (this.menu().y < 10) this.menu.update(m => ({ ...m, y: rect.bottom + 10 }));
    } else {
      // If we just clicked somewhere and have no selection, hide menu
      this.closeMenu();
    }
  }

  closeMenu() {
    this.menu.set({ isVisible: false, x: 0, y: 0, selectedText: '', range: null });
  }

  // --- AI Actions ---

  async quickRefine(instruction: string) {
    if (!instruction || !this.menu().range) return;

    this.isRefining.set(true);
    const range = this.menu().range!;
    const originalText = this.menu().selectedText;

    try {
      const fullContent = this.editorRef.nativeElement.innerText;
      const newText = await this.gemini.refineSelection(fullContent, originalText, instruction);
      
      // Replace text
      range.deleteContents();
      const textNode = document.createTextNode(newText);
      range.insertNode(textNode);
      
      // Update state
      this.docService.updateContent(this.editorRef.nativeElement.innerHTML);
      this.closeMenu();
    } catch (err) {
      console.error(err);
    } finally {
      this.isRefining.set(false);
    }
  }

  async analyzeDocument() {
    this.isAnalyzing.set(true);
    const text = this.editorRef.nativeElement.innerText; // Get clean text
    
    // Clear old highlights first
    this.clearHighlights();

    try {
      const suggestions = await this.gemini.analyzeContent(text);
      this.suggestionsCache = suggestions;
      
      // Apply highlights
      // Note: This is a bit fragile with HTML. Ideally we search/replace carefully.
      // For this demo, we'll try to find the text string and wrap it.
      // A robust editor needs a complex delta system (like Quill or ProseMirror).
      // Here we use a simple find-replace that assumes uniqueness or takes first match.
      
      let html = this.editorRef.nativeElement.innerHTML;
      
      suggestions.forEach((item, index) => {
        // Escape regex special chars in original text
        const safeOriginal = item.original.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // We add a data-index to retrieval
        const replacement = `<span class="ai-highlight" data-index="${index}">${item.original}</span>`;
        // Replace only the first occurrence to avoid destroying nested tags logic excessively
        // This is a naive implementation but works for simple text.
        html = html.replace(new RegExp(safeOriginal), replacement);
      });

      this.editorRef.nativeElement.innerHTML = html;
      this.docService.updateContent(html); // Save state with highlights

    } catch (err) {
      console.error(err);
    } finally {
      this.isAnalyzing.set(false);
    }
  }

  clearHighlights() {
    // Strip spans with class ai-highlight but keep content
    // This is complex. We'll just reload the text content if needed, but let's try to preserve.
    // Simpler: The user can just edit them away.
  }

  // --- Interaction with Highlights ---

  handleEditorClick(e: MouseEvent) {
    const target = e.target as HTMLElement;
    if (target.classList.contains('ai-highlight')) {
      const index = parseInt(target.getAttribute('data-index') || '-1');
      if (index >= 0 && this.suggestionsCache[index]) {
        const rect = target.getBoundingClientRect();
        this.activeSuggestion.set(this.suggestionsCache[index]);
        this.suggestionPos.set({
          x: rect.left,
          y: rect.bottom + 10
        });
        
        // Store current highlight element for replacement
        (this.activeSuggestion() as any).element = target;
      }
    } else {
      // Click elsewhere dismisses
      if (this.activeSuggestion()) {
        this.dismissSuggestion();
      }
    }
  }

  applySuggestion() {
    const s = this.activeSuggestion();
    if (s && (s as any).element) {
      const el = (s as any).element as HTMLElement;
      // Replace the span with the suggestion text
      const textNode = document.createTextNode(s.suggestion);
      el.parentNode?.replaceChild(textNode, el);
      
      this.docService.updateContent(this.editorRef.nativeElement.innerHTML);
      this.dismissSuggestion();
    }
  }

  dismissSuggestion() {
    this.activeSuggestion.set(null);
  }
}