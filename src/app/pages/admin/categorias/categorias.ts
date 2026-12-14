import { AsyncPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { Observable } from 'rxjs';

import { Categoria } from '../../../models/foro.models';
import { mensajeError } from '../../../services/api-error';
import { ForoService } from '../../../services/foro.service';
import { sinEspaciosVacios } from '../../../validators/foro.validators';

// CONTROLADOR (MVC): gestion de categorias en forum-service (solo ADMIN)
@Component({
  selector: 'app-categorias',
  imports: [AsyncPipe, ReactiveFormsModule],
  templateUrl: './categorias.html',
})
export class Categorias {
  private readonly foro = inject(ForoService);
  private readonly fb = inject(FormBuilder);

  protected readonly categorias$ = this.foro.resumenCategorias$;
  protected readonly editandoId = signal<number | null>(null);
  protected readonly mensaje = signal('');
  protected readonly error = signal('');

  protected readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50), sinEspaciosVacios]],
    descripcion: ['', [Validators.maxLength(255)]],
  });

  editar(categoria: Categoria): void {
    this.editandoId.set(categoria.id);
    this.form.setValue({ nombre: categoria.nombre, descripcion: categoria.descripcion });
  }

  cancelar(): void {
    this.editandoId.set(null);
    this.form.reset();
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.ejecutar(this.foro.guardarCategoria(this.form.getRawValue(), this.editandoId() ?? undefined),
      this.editandoId() ? 'Categoría actualizada' : 'Categoría creada', () => this.cancelar());
  }

  eliminar(categoria: Categoria): void {
    if (confirm(`¿Eliminar la categoría ${categoria.nombre}?`)) {
      this.ejecutar(this.foro.eliminarCategoria(categoria.id), 'Categoría eliminada');
    }
  }

  invalido(campo: string): boolean {
    const control = this.form.get(campo);
    return !!control && control.invalid && control.touched;
  }

  private ejecutar(peticion: Observable<unknown>, exito: string, alTerminar?: () => void): void {
    this.mensaje.set('');
    this.error.set('');
    peticion.subscribe({
      next: () => {
        this.mensaje.set(exito);
        alTerminar?.();
      },
      error: (e) => this.error.set(mensajeError(e)),
    });
  }
}
