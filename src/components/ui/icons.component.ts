import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-icon',
  standalone: true,
  imports: [CommonModule],
  template: `
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      [attr.width]="size()" 
      [attr.height]="size()" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      [attr.stroke-width]="strokeWidth()" 
      stroke-linecap="round" 
      stroke-linejoin="round"
      [class]="class()"
    >
      @switch (name()) {
        @case ('sparkles') {
          <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
        }
        @case ('wand') {
          <path d="M15 4V2"/>
          <path d="M15 16v-2"/>
          <path d="M8 9h2"/>
          <path d="M20 9h2"/>
          <path d="M17.8 11.8 19 13"/>
          <path d="M15 9h0"/>
          <path d="M17.8 6.2 19 5"/>
          <path d="m3 21 9-9"/>
          <path d="M12.2 6.2 11 5"/>
        }
        @case ('send') {
           <path d="m22 2-7 20-4-9-9-4Z"/>
           <path d="M22 2 11 13"/>
        }
        @case ('pen') {
           <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>
        }
        @case ('check') {
          <path d="M20 6 9 17l-5-5"/>
        }
        @case ('x') {
          <path d="M18 6 6 18"/>
          <path d="m6 6 12 12"/>
        }
        @case ('loader') {
          <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
        }
        @case ('file') {
          <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
          <polyline points="14 2 14 8 20 8"/>
        }
        @case ('maximize') {
          <path d="M15 3h6v6"/>
          <path d="M9 21H3v-6"/>
          <path d="M21 3l-7 7"/>
          <path d="M3 21l7-7"/>
        }
        @case ('refresh') {
          <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>
          <path d="M21 3v5h-5"/>
          <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/>
          <path d="M8 16H3v5"/>
        }
        @case ('menu') {
          <line x1="4" x2="20" y1="12" y2="12"/>
          <line x1="4" x2="20" y1="6" y2="6"/>
          <line x1="4" x2="20" y1="18" y2="18"/>
        }
      }
    </svg>
  `
})
export class IconComponent {
  name = input.required<string>();
  size = input<number>(20);
  strokeWidth = input<number>(2);
  class = input<string>('');
}