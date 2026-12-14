import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { Footer } from './layout/footer/footer';
import { Navbar } from './layout/navbar/navbar';
import { ForoService } from './services/foro.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Navbar, Footer],
  template: `
    <app-navbar />
    @if (foro.errorCarga()) {
      <div class="alert alert-danger rounded-0 mb-0 text-center" role="alert">
        <i class="bi bi-exclamation-triangle"></i> {{ foro.errorCarga() }}
        <button type="button" class="btn btn-sm btn-outline-danger ms-2" (click)="foro.cargar()">Reintentar</button>
      </div>
    }
    <main class="flex-grow-1">
      <router-outlet />
    </main>
    <app-footer />
  `,
  host: { class: 'd-flex flex-column min-vh-100' },
})
export class App {
  protected readonly foro = inject(ForoService);
}
