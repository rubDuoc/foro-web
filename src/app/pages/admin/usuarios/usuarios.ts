import { AsyncPipe, DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Observable, combineLatest, map, startWith } from 'rxjs';

import { Rol, Usuario } from '../../../models/foro.models';
import { mensajeError } from '../../../services/api-error';
import { AuthService } from '../../../services/auth.service';
import { UsuarioService } from '../../../services/usuario.service';

// CONTROLADOR (MVC): gestion de usuarios por el administrador en user-service (cambiar rol y eliminar)
@Component({
  selector: 'app-usuarios',
  imports: [AsyncPipe, DatePipe, ReactiveFormsModule],
  templateUrl: './usuarios.html',
})
export class Usuarios {
  private readonly usuarioService = inject(UsuarioService);
  protected readonly auth = inject(AuthService);

  protected readonly busqueda = new FormControl('', { nonNullable: true });
  protected readonly mensaje = signal('');
  protected readonly error = signal('');

  protected readonly usuarios$ = combineLatest([
    this.usuarioService.usuarios$,
    this.busqueda.valueChanges.pipe(startWith('')),
  ]).pipe(
    map(([usuarios, texto]) => {
      const filtro = texto.trim().toLowerCase();
      return usuarios.filter((u) => !filtro || u.nombre.toLowerCase().includes(filtro) || u.username.toLowerCase().includes(filtro));
    }),
  );

  esYo(usuario: Usuario): boolean {
    return usuario.id === this.auth.usuarioActual?.id;
  }

  cambiarRol(usuario: Usuario, rol: string): void {
    this.ejecutar(this.usuarioService.cambiarRol(usuario, rol as Rol), `${usuario.username} ahora tiene rol ${rol}`);
  }

  eliminar(usuario: Usuario): void {
    if (confirm(`¿Eliminar al usuario ${usuario.username}?`)) {
      this.ejecutar(this.usuarioService.eliminar(usuario.id), `Usuario ${usuario.username} eliminado`);
    }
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
