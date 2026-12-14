import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, map, tap } from 'rxjs';

import { environment } from '../../environments/environment';
import { Rol, Usuario } from '../models/foro.models';

export interface DatosUsuario {
  nombre: string;
  username: string;
  email: string;
  password?: string;
}

export interface CodigoRecuperacion {
  mensaje: string;
  codigo: string;
  minutosValidez: number;
}

// MODELO (MVC): usuarios de user-service. Observer: usuarios$ notifica cada vez que la lista cambia.
@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUsuarios}/usuarios`;

  private readonly usuariosSubject = new BehaviorSubject<Usuario[]>([]);
  readonly usuarios$ = this.usuariosSubject.asObservable();

  constructor() {
    this.cargar();
  }

  // GET /api/usuarios: la lista se usa para mostrar autores y validar nombres y correos repetidos
  cargar(): void {
    this.http.get<Usuario[]>(this.url).subscribe({
      next: (usuarios) => this.usuariosSubject.next(usuarios),
      error: () => this.usuariosSubject.next([]),
    });
  }

  obtener(id: number): Usuario | undefined {
    return this.usuariosSubject.value.find((u) => u.id === id);
  }

  nombreDe(id: number): string {
    return this.obtener(id)?.username ?? 'usuario eliminado';
  }

  usernameDisponible(username: string, exceptoId?: number): boolean {
    return !this.usuariosSubject.value.some((u) => u.username.toLowerCase() === username.toLowerCase() && u.id !== exceptoId);
  }

  emailDisponible(email: string, exceptoId?: number): boolean {
    return !this.usuariosSubject.value.some((u) => u.email.toLowerCase() === email.toLowerCase() && u.id !== exceptoId);
  }

  // Registro publico: user-service lo crea siempre con rol USUARIO
  registrar(datos: DatosUsuario): Observable<Usuario> {
    return this.http.post<Usuario>(this.url, this.limpiar(datos)).pipe(tap(() => this.cargar()));
  }

  // El propio usuario edita su perfil; la contraseña solo cambia si se envia una nueva
  actualizarPerfil(id: number, datos: DatosUsuario): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.url}/${id}`, this.limpiar(datos)).pipe(tap(() => this.cargar()));
  }

  // Verifica la contraseña actual con el login de user-service (sin cambiar la sesion)
  verificarPassword(username: string, password: string): Observable<boolean> {
    return this.http.post<Usuario>(`${this.url}/login`, { username, password }).pipe(map(() => true));
  }

  // Solo ADMIN (user-service lo valida con el header X-Usuario-Id)
  cambiarRol(usuario: Usuario, rol: Rol): Observable<Usuario> {
    const { username, email, nombre } = usuario;
    return this.http.put<Usuario>(`${this.url}/${usuario.id}`, { username, email, nombre, rol }).pipe(tap(() => this.cargar()));
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`).pipe(tap(() => this.cargar()));
  }

  // Recuperar contraseña, paso 1: user-service genera un codigo de 6 digitos para el correo
  solicitarCodigo(email: string): Observable<CodigoRecuperacion> {
    return this.http.post<CodigoRecuperacion>(`${this.url}/recuperar`, { email: email.trim().toLowerCase() });
  }

  // Paso 2: con el codigo vigente se guarda la nueva contraseña
  restablecerPassword(email: string, codigo: string, password: string): Observable<void> {
    return this.http.post<void>(`${this.url}/restablecer`, { email: email.trim().toLowerCase(), codigo: codigo.trim(), password });
  }

  private limpiar(datos: DatosUsuario): DatosUsuario {
    const limpio: DatosUsuario = {
      nombre: datos.nombre.trim(),
      username: datos.username.trim(),
      email: datos.email.trim().toLowerCase(),
    };
    if (datos.password) {
      limpio.password = datos.password;
    }
    return limpio;
  }
}
