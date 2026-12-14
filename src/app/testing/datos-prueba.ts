import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { EnvironmentProviders, Provider, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { environment } from '../../environments/environment';
import { usuarioInterceptor } from '../interceptors/usuario.interceptor';
import { Comentario, Moderacion, Reporte, Tema, Usuario } from '../models/foro.models';

// Datos y utilidades SOLO para las pruebas unitarias: simulan las respuestas JSON de los microservicios
export const API = environment;

export const ADMIN: Usuario = { id: 1, username: 'admin_foro', email: 'admin@foro.cl', nombre: 'Administrador Principal', rol: 'ADMIN', fechaRegistro: '2026-10-01T09:00:00' };
export const MARIA: Usuario = { id: 3, username: 'maria_dev', email: 'maria@correo.cl', nombre: 'Maria Gonzalez', rol: 'USUARIO', fechaRegistro: '2026-10-05T18:15:00' };
export const JUAN: Usuario = { id: 4, username: 'juan_gamer', email: 'juan@correo.cl', nombre: 'Juan Perez', rol: 'USUARIO', fechaRegistro: '2026-10-08T20:45:00' };
export const USUARIOS: Usuario[] = [ADMIN, MARIA, JUAN];

export const CATEGORIAS = [
  { id: 1, nombre: 'Tecnologia', descripcion: 'Programacion y hardware' },
  { id: 2, nombre: 'Videojuegos', descripcion: 'Juegos y consolas' },
  { id: 3, nombre: 'Jardineria', descripcion: null },
];

export const TEMAS: Tema[] = [
  { id: 1, titulo: 'Que framework backend recomiendan?', contenido: 'Spring Boot o NestJS', usuarioId: 3, categoriaId: 1, categoria: 'Tecnologia', fechaCreacion: '2026-10-20T10:00:00' },
  { id: 2, titulo: 'Mejor juego indie del año', contenido: 'Comenten su favorito', usuarioId: 4, categoriaId: 2, categoria: 'Videojuegos', fechaCreacion: '2026-10-21T19:30:00' },
];

export const COMENTARIOS: Comentario[] = [
  { id: 2, contenido: 'NestJS es mas rapido de aprender', usuarioId: 4, temaId: 1, fechaCreacion: '2026-10-20T13:05:00' },
  { id: 1, contenido: 'Spring Boot sin duda', usuarioId: 4, temaId: 1, fechaCreacion: '2026-10-20T11:20:00' },
  { id: 3, contenido: 'Hollow Knight Silksong', usuarioId: 3, temaId: 2, fechaCreacion: '2026-10-21T20:10:00' },
];

export const REPORTES: Reporte[] = [
  { id: 1, tipoContenido: 'TEMA', contenidoId: 2, usuarioId: 3, motivo: 'Parece spam con enlace externo', extracto: 'Mejor juego indie del año', estado: 'PENDIENTE', fechaReporte: '2026-10-25T10:00:00' },
  { id: 2, tipoContenido: 'COMENTARIO', contenidoId: 1, usuarioId: 3, motivo: 'Comentario fuera de tema', extracto: 'Spring Boot sin duda', estado: 'RESUELTO', fechaReporte: '2026-10-25T12:30:00', fechaResolucion: '2026-10-26T09:00:00' },
  { id: 3, tipoContenido: 'TEMA', contenidoId: 9, usuarioId: 4, motivo: 'Contenido duplicado de otro tema', extracto: 'Tema duplicado', estado: 'DESCARTADO', fechaReporte: '2026-10-27T12:30:00' },
];

export const MODERACIONES: Moderacion[] = [
  { id: 1, tipoContenido: 'TEMA', contenidoId: 9, accion: 'BANEAR', adminId: 1, motivo: 'Spam', fecha: '2026-10-27T09:00:00' },
  { id: 2, tipoContenido: 'TEMA', contenidoId: 9, accion: 'DESBANEAR', adminId: 1, motivo: 'Revision', fecha: '2026-10-28T09:00:00' },
  { id: 3, tipoContenido: 'COMENTARIO', contenidoId: 7, accion: 'BANEAR', adminId: 1, motivo: 'Ofensivo', reporteId: 2, fecha: '2026-10-29T09:00:00' },
  { id: 4, tipoContenido: 'TEMA', contenidoId: 8, accion: 'BANEAR', adminId: 1, motivo: 'Spam', fecha: '2026-10-30T09:00:00' },
  { id: 5, tipoContenido: 'COMENTARIO', contenidoId: 1, accion: 'DESCARTAR', adminId: 1, motivo: 'No incumple', reporteId: 2, fecha: '2026-10-31T09:00:00' },
];

export const CLAVE_SESION = 'foro-conecta-sesion';

// Deja una sesion iniciada (se lee al crear AuthService)
export function iniciarSesion(usuario: Usuario | null): void {
  sessionStorage.clear();
  if (usuario) {
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(usuario));
  }
}

export function proveedoresPrueba(): (Provider | EnvironmentProviders)[] {
  return [provideHttpClient(withInterceptors([usuarioInterceptor])), provideHttpClientTesting(), provideRouter([])];
}

// Responde las consultas GET de carga inicial de user-service y forum-service
export function responderCarga(http: HttpTestingController): void {
  const responder = (url: string, cuerpo: object) =>
    http.match((r) => r.method === 'GET' && r.url === url).forEach((r) => r.flush(cuerpo));
  responder(`${API.apiUsuarios}/usuarios`, USUARIOS);
  responder(`${API.apiForo}/categorias`, CATEGORIAS);
  responder(`${API.apiForo}/temas`, TEMAS);
  responder(`${API.apiForo}/comentarios`, COMENTARIOS);
}

// Error con el formato JSON comun de los microservicios
export function errorApi(status: number, mensaje: string, detalles?: Record<string, string>) {
  return { body: { status, mensaje, detalles }, opciones: { status, statusText: 'Error' } };
}

export interface Montado<T> {
  fixture: ComponentFixture<T>;
  // Acceso a los miembros protegidos del componente desde la prueba
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  c: any;
  http: HttpTestingController;
  router: Router;
  render: () => void;
}

// Crea un componente con la sesion indicada y responde la carga inicial de datos
export async function montar<T>(componente: Type<T>, usuario: Usuario | null, entradas: Record<string, unknown> = {}): Promise<Montado<T>> {
  iniciarSesion(usuario);
  await TestBed.configureTestingModule({ imports: [componente], providers: proveedoresPrueba() }).compileComponents();
  const http = TestBed.inject(HttpTestingController);
  const router = TestBed.inject(Router);
  spyOn(router, 'navigate').and.resolveTo(true);
  spyOn(router, 'navigateByUrl').and.resolveTo(true);
  const fixture = TestBed.createComponent(componente);
  Object.entries(entradas).forEach(([k, v]) => fixture.componentRef.setInput(k, v));
  fixture.detectChanges();
  responderCarga(http);
  fixture.detectChanges();
  return { fixture, c: fixture.componentInstance, http, router, render: () => fixture.detectChanges() };
}
