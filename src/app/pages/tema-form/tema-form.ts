import { AsyncPipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { mensajeError } from '../../services/api-error';
import { ForoService } from '../../services/foro.service';
import { sinEspaciosVacios } from '../../validators/foro.validators';

// CONTROLADOR (MVC): publicar un tema nuevo o editar uno existente (solo el autor o un ADMIN) en forum-service
@Component({
  selector: 'app-tema-form',
  imports: [AsyncPipe, ReactiveFormsModule, RouterLink],
  templateUrl: './tema-form.html',
})
export class TemaForm implements OnInit {
  private readonly foro = inject(ForoService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  // :id solo existe en la ruta /temas/:id/editar
  readonly id = input<string>();
  protected readonly categorias$ = this.foro.categorias$;
  protected readonly error = signal('');

  protected readonly form = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(150), sinEspaciosVacios]],
    categoriaId: [0, [Validators.required, Validators.min(1)]],
    contenido: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(2000), sinEspaciosVacios]],
  });

  get esEdicion(): boolean {
    return !!this.id();
  }

  ngOnInit(): void {
    if (!this.esEdicion) {
      return;
    }
    // GET /api/temas/{id}: se cargan los datos actuales del tema
    this.foro.obtenerTema(Number(this.id())).subscribe({
      next: (tema) => {
        if (this.foro.puedeModificar(tema.usuarioId)) {
          this.form.setValue({ titulo: tema.titulo, categoriaId: tema.categoriaId, contenido: tema.contenido });
        } else {
          this.error.set('Solo el autor o un administrador puede editar este tema');
          this.form.disable();
        }
      },
      error: (e) => this.error.set(e?.status === 404 ? 'El tema no existe' : mensajeError(e)),
    });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const datos = this.form.getRawValue();
    const peticion = this.esEdicion ? this.foro.editarTema(Number(this.id()), datos) : this.foro.publicarTema(datos);
    peticion.subscribe({
      next: (tema) => this.router.navigate(['/temas', tema.id]),
      error: (e) => this.error.set(mensajeError(e)),
    });
  }

  invalido(campo: string): boolean {
    const control = this.form.get(campo);
    return !!control && control.invalid && control.touched;
  }
}
