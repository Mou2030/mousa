import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToolbarComponent } from './components/toolbar.component';
import { EditorComponent } from './components/editor.component';
import { IconComponent } from './components/ui/icons.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, ToolbarComponent, EditorComponent, IconComponent],
  templateUrl: './app.component.html'
})
export class AppComponent {
  isSidebarOpen = signal(true);

  toggleSidebar() {
    this.isSidebarOpen.update(v => !v);
  }
}