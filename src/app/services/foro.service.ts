import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { BehaviorSubject, Observable, combineLatest, filter, forkJoin, map, tap } from 'rxjs';

import { environment } from '../../environments/environment';
import { Categoria, Comentario, Tema, iconoCategoria } from '../models/foro.models';
import { mensajeError } from './api-error';
import { AuthService } from './auth.service';

export interface DatosTema {
  titulo: string;
  contenido: string;
  categoriaId: number;
}

export interface DatosCategoria {
  nombre: string;
  descripcion: string;
}

// MODELO (MVC): categorias, temas y comentarios de forum-service.
// Observer: cada coleccion es un BehaviorSubject; las vistas se suscriben y se actualizan solas
// cada vez que se vuelve a consultar la API (despues de publicar, editar, eliminar o moderar).
// Privilegios (los valida forum-service): USUARIO modifica solo lo suyo; ADMIN modifica todo y gestiona categorias.
@Injectable({ providedIn: 'root' })
export class ForoService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = environment.apiForo;

  // null = todavia no llega la respuesta de la API
  private readonly categoriasSubject = new BehaviorSubject<Categoria[] | null>(null);
  private readonly temasSubject = new BehaviorSubject<Tema[] | null>(null);
  private readonly comentariosSubject = new BehaviorSubject<Comentario[] | null>(null);

  readonly categorias$ = this.categoriasSubject.pipe(filter((x): x is Categoria[] => x !== null));
  readonly temas$ = this.temasSubject.pipe(filter((x): x is Tema[] => x !== null));
  readonly comentarios$ = this.comentariosSubject.pipe(filter((x): x is Comentario[] => x !== null));

  // Error de conexion con forum-service (se muestra en la pagina)
  readonly errorCarga = signal('');

  // forum-service ya excluye lo baneado; se ordena del mas reciente al mas antiguo
  readonly temasVisibles$ = this.temas$.pipe(map((temas) => [...temas].sort((a, b) => b.fechaCreacion.localeCompare(a.fechaCreacion))));
  readonly comentariosVisibles$ = this.comentarios$;

  // Resumen: cantidad de temas visibles por categoria
  readonly resumenCategorias$ = combineLatest([this.categorias$, this.temas$]).pipe(
    map(([categorias, temas]) => categorias.map((c) => ({ ...c, cantidad: temas.filter((t) => t.categoriaId === c.id).length }))),
  );

  constructor() {
    this.cargar();
  }

  // GET de las tres colecciones en paralelo
  cargar(): void {
    forkJoin({
      categorias: this.http.get<Omit<Categoria, 'icono'>[]>(`${this.url}/categorias`),
      temas: this.http.get<Tema[]>(`${this.url}/temas`),
      comentarios: this.http.get<Comentario[]>(`${this.url}/comentarios`),
    }).subscribe({
      next: ({ categorias, temas, comentarios }) => {
        this.errorCarga.set('');
        this.categoriasSubject.next(categorias.map((c) => ({ ...c, descripcion: c.descripcion ?? '', icono: iconoCategoria(c.nombre) })));
        this.temasSubject.next(temas);
        this.comentariosSubject.next(comentarios);
      },
      error: (e) => this.errorCarga.set(mensajeError(e)),
    });
  }

  // ---------------- Categorias
  categoria(id: number): Categoria | undefined {
    return this.categoriasSubject.value?.find((c) => c.id === id);
  }

  guardarCategoria(datos: DatosCategoria, id?: number): Observable<Categoria> {
    const cuerpo = { nombre: datos.nombre.trim(), descripcion: datos.descripcion.trim() };
    const peticion = id
      ? this.http.put<Categoria>(`${this.url}/categorias/${id}`, cuerpo)
      : this.http.post<Categoria>(`${this.url}/categorias`, cuerpo);
    return peticion.pipe(tap(() => this.cargar()));
  }

  eliminarCategoria(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/categorias/${id}`).pipe(tap(() => this.cargar()));
  }

  // ---------------- Temas
  obtenerTema(id: number): Observable<Tema> {
    return this.http.get<Tema>(`${this.url}/temas/${id}`);
  }

  temasDeUsuario$(usuarioId: number): Observable<Tema[]> {
    return this.temasVisibles$.pipe(map((temas) => temas.filter((t) => t.usuarioId === usuarioId)));
  }

  publicarTema(datos: DatosTema): Observable<Tema> {
    return this.http.post<Tema>(`${this.url}/temas`, this.limpiar(datos)).pipe(tap(() => this.cargar()));
  }

  editarTema(id: number, datos: DatosTema): Observable<Tema> {
    return this.http.put<Tema>(`${this.url}/temas/${id}`, this.limpiar(datos)).pipe(tap(() => this.cargar()));
  }

  eliminarTema(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/temas/${id}`).pipe(tap(() => this.cargar()));
  }

  // ---------------- Comentarios
  comentariosDeTema$(temaId: number): Observable<Comentario[]> {
    return this.comentarios$.pipe(
      map((cs) => cs.filter((c) => c.temaId === temaId).sort((a, b) => a.fechaCreacion.localeCompare(b.fechaCreacion))),
    );
  }

  comentar(temaId: number, contenido: string): Observable<Comentario> {
    return this.http
      .post<Comentario>(`${this.url}/temas/${temaId}/comentarios`, { contenido: contenido.trim() })
      .pipe(tap(() => this.cargar()));
  }

  editarComentario(id: number, contenido: string): Observable<Comentario> {
    return this.http.put<Comentario>(`${this.url}/comentarios/${id}`, { contenido: contenido.trim() }).pipe(tap(() => this.cargar()));
  }

  eliminarComentario(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/comentarios/${id}`).pipe(tap(() => this.cargar()));
  }

  // Tema al que pertenece un comentario visible (para el enlace "Ver en el foro" de la moderacion)
  temaDeComentario(id: number): number | undefined {
    return this.comentariosSubject.value?.find((c) => c.id === id)?.temaId;
  }

  // ---------------- Privilegios (para mostrar u ocultar botones; la API vuelve a validarlos)
  puedeModificar(autorId: number): boolean {
    const actual = this.auth.usuarioActual;
    return !!actual && (actual.rol === 'ADMIN' || actual.id === autorId);
  }

  private limpiar(datos: DatosTema): DatosTema {
    return { titulo: datos.titulo.trim(), contenido: datos.contenido.trim(), categoriaId: Number(datos.categoriaId) };
  }
}
