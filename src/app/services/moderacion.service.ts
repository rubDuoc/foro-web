import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, forkJoin, map, tap } from 'rxjs';

import { environment } from '../../environments/environment';
import { Moderacion, Reporte, TipoAccion, TipoContenido } from '../models/foro.models';
import { ForoService } from './foro.service';

export interface ContenidoBaneado {
  tipo: TipoContenido;
  id: number;
  texto: string;
  motivo: string;
  fecha: string;
}

// MODELO (MVC): reportes e historial de moderacion de moderation-service.
// Observer: la cola del admin y el historial se actualizan solos despues de cada accion.
@Injectable({ providedIn: 'root' })
export class ModeracionService {
  private readonly http = inject(HttpClient);
  private readonly foro = inject(ForoService);
  private readonly url = environment.apiModeracion;

  private readonly reportesSubject = new BehaviorSubject<Reporte[]>([]);
  private readonly moderacionesSubject = new BehaviorSubject<Moderacion[]>([]);

  readonly reportes$ = this.reportesSubject.asObservable();
  readonly pendientes$ = this.reportes$.pipe(map((rs) => rs.filter((r) => r.estado === 'PENDIENTE')));
  readonly historial$ = this.moderacionesSubject.pipe(map((ms) => [...ms].sort((a, b) => b.fecha.localeCompare(a.fecha))));

  // Contenido cuya ultima accion en el historial es BANEAR (forum-service no publica lo baneado)
  readonly baneados$ = this.historial$.pipe(
    map((historial) => {
      const ultimas = new Map<string, Moderacion>();
      historial
        .filter((m) => m.accion !== 'DESCARTAR')
        .forEach((m) => {
          const clave = `${m.tipoContenido}-${m.contenidoId}`;
          if (!ultimas.has(clave)) {
            ultimas.set(clave, m);
          }
        });
      return [...ultimas.values()]
        .filter((m) => m.accion === 'BANEAR')
        .map((m): ContenidoBaneado => ({
          tipo: m.tipoContenido,
          id: m.contenidoId,
          texto: this.extractoDe(m.tipoContenido, m.contenidoId),
          motivo: m.motivo,
          fecha: m.fecha,
        }));
    }),
  );

  // Solo ADMIN: todos los reportes y el historial de moderacion
  cargarAdmin(): Observable<void> {
    return forkJoin({
      reportes: this.http.get<Reporte[]>(`${this.url}/reportes`),
      historial: this.http.get<Moderacion[]>(`${this.url}/moderaciones`),
    }).pipe(
      tap(({ reportes, historial }) => {
        this.reportesSubject.next(reportes);
        this.moderacionesSubject.next(historial);
      }),
      map(() => undefined),
    );
  }

  // Reportes enviados por un usuario (el propio usuario o un ADMIN)
  reportesDeUsuario(usuarioId: number): Observable<Reporte[]> {
    return this.http.get<Reporte[]>(`${this.url}/reportes/usuario/${usuarioId}`);
  }

  // Cualquier usuario con sesion reporta un tema o comentario
  reportar(tipo: TipoContenido, contenidoId: number, motivo: string): Observable<Reporte> {
    return this.http.post<Reporte>(`${this.url}/reportes`, { tipoContenido: tipo, contenidoId, motivo: motivo.trim() });
  }

  // Solo ADMIN: BANEAR (oculta el contenido y resuelve sus reportes), DESBANEAR o DESCARTAR un reporte
  moderar(accion: TipoAccion, tipo: TipoContenido, contenidoId: number, motivo: string, reporteId?: number): Observable<Moderacion> {
    const cuerpo = reporteId
      ? { accion, reporteId, motivo: motivo.trim() }
      : { accion, tipoContenido: tipo, contenidoId, motivo: motivo.trim() };
    return this.http.post<Moderacion>(`${this.url}/moderaciones`, cuerpo).pipe(
      tap(() => {
        this.cargarAdmin().subscribe();
        this.foro.cargar();
      }),
    );
  }

  private extractoDe(tipo: TipoContenido, id: number): string {
    const reporte = this.reportesSubject.value.find((r) => r.tipoContenido === tipo && r.contenidoId === id);
    return reporte?.extracto ?? 'Contenido sin reportes asociados';
  }
}
