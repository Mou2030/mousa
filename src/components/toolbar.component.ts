import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GeminiService } from '../services/gemini.service';
import { DocumentService } from '../services/document.service';
import { IconComponent } from './ui/icons.component';

@Component({
  selector: 'app-toolbar',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    <div class="h-full flex flex-col bg-white border-r border-slate-200 w-80 shadow-lg transform transition-transform duration-300 z-50">
      <!-- Header -->
      <div class="p-6 border-b border-slate-100">
        <h2 class="text-xl font-serif font-bold text-slate-800 flex items-center gap-2">
          <app-icon name="sparkles" class="text-indigo-600" [size]="24" />
          Magic Partner
        </h2>
        <p class="text-sm text-slate-500 mt-1">Generate, iterate, and refine.</p>
      </div>

      <!-- Content -->
      <div class="flex-1 overflow-y-auto p-6 space-y-6">
        
        <!-- Draft Generator -->
        <div class="space-y-3">
          <label class="block text-sm font-medium text-slate-700">Start a new draft</label>
          <textarea 
            [(ngModel)]="prompt"
            rows="4" 
            class="w-full rounded-lg border-slate-300 border p-3 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all resize-none shadow-sm" 
            placeholder="E.g., Write a blog post about the future of sustainable gardening..."
            [disabled]="isGenerating()"
          ></textarea>
          
          <!-- File Input -->
          <div class="relative">
            <input 
              type="file" 
              id="file-upload" 
              class="hidden" 
              (change)="onFileSelected($event)" 
              multiple 
              accept="image/*"
            >
            <label for="file-upload" class="cursor-pointer flex items-center gap-2 text-xs text-slate-500 hover:text-indigo-600 transition-colors">
              <app-icon name="file" [size]="16" />
              {{ attachments().length ? attachments().length + ' images attached' : 'Attach images (optional)' }}
            </label>
          </div>

          <button 
            (click)="generate()"
            [disabled]="!prompt() || isGenerating()"
            class="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white py-2.5 px-4 rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg"
          >
            @if (isGenerating()) {
              <app-icon name="loader" class="animate-spin" />
              Drafting...
            } @else {
              <app-icon name="wand" />
              Generate Draft
            }
          </button>
        </div>

        <hr class="border-slate-100">

        <!-- Doc Stats -->
        <div class="space-y-2">
          <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-400">Document Stats</h3>
          <div class="flex justify-between text-sm text-slate-600">
            <span>Words</span>
            <span class="font-medium font-mono">{{ docService.wordCount() }}</span>
          </div>
        </div>

      </div>

      <!-- Footer -->
      <div class="p-4 border-t border-slate-100 bg-slate-50 text-xs text-slate-400 text-center">
        Powered by Gemini 2.5 Flash
      </div>
    </div>
  `
})
export class ToolbarComponent {
  gemini = inject(GeminiService);
  docService = inject(DocumentService);

  prompt = signal('');
  isGenerating = signal(false);
  attachments = signal<{data: string, mimeType: string}[]>([]);

  async onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      const files: {data: string, mimeType: string}[] = [];
      for (let i = 0; i < input.files.length; i++) {
        const file = input.files[i];
        const base64 = await this.fileToBase64(file);
        // Remove data URL prefix for API
        const data = base64.split(',')[1];
        files.push({ data, mimeType: file.type });
      }
      this.attachments.set(files);
    }
  }

  fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  }

  async generate() {
    if (!this.prompt()) return;
    
    this.isGenerating.set(true);
    try {
      const result = await this.gemini.generateDraft(this.prompt(), this.attachments());
      this.docService.updateContent(result);
      this.prompt.set('');
      this.attachments.set([]);
    } catch (err) {
      alert('Failed to generate draft. Please try again.');
    } finally {
      this.isGenerating.set(false);
    }
  }
}