import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, map, tap } from 'rxjs';

import { environment } from '../../environments/environment';
import { Usuario } from '../models/foro.models';

const CLAVE_SESION = 'foro-conecta-sesion';

// Sesion del usuario. El login se valida en user-service (POST /api/usuarios/login).
// Patron Observer: usuario$ notifica a la barra de navegacion, los guards y las paginas
// cada vez que alguien inicia o cierra sesion. Singleton: providedIn 'root'.
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly usuarioSubject = new BehaviorSubject<Usuario | null>(this.restaurarSesion());

  readonly usuario$ = this.usuarioSubject.asObservable();
  readonly esAdmin$ = this.usuario$.pipe(map((u) => u?.rol === 'ADMIN'));

  get usuarioActual(): Usuario | null {
    return this.usuarioSubject.value;
  }

  get estaAutenticado(): boolean {
    return this.usuarioSubject.value !== null;
  }

  get esAdmin(): boolean {
    return this.usuarioSubject.value?.rol === 'ADMIN';
  }

  // Responde 401 si el usuario o la contraseña no coinciden (mismo mensaje en ambos casos)
  login(username: string, password: string): Observable<Usuario> {
    return this.http
      .post<Usuario>(`${environment.apiUsuarios}/usuarios/login`, { username: username.trim(), password })
      .pipe(tap((usuario) => this.guardarSesion(usuario)));
  }

  logout(): void {
    sessionStorage.removeItem(CLAVE_SESION);
    this.usuarioSubject.next(null);
  }

  // Actualiza los datos de la sesion despues de editar el perfil
  actualizarSesion(usuario: Usuario): void {
    this.guardarSesion(usuario);
  }

  private guardarSesion(usuario: Usuario): void {
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(usuario));
    this.usuarioSubject.next(usuario);
  }

  private restaurarSesion(): Usuario | null {
    try {
      return JSON.parse(sessionStorage.getItem(CLAVE_SESION) ?? 'null') as Usuario | null;
    } catch {
      return null;
    }
  }
}
