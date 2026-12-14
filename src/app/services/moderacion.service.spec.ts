import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { ADMIN, API, JUAN, MODERACIONES, REPORTES, iniciarSesion, proveedoresPrueba, responderCarga } from '../testing/datos-prueba';
import { ModeracionService } from './moderacion.service';

describe('ModeracionService', () => {
  let http: HttpTestingController;
  let moderacion: ModeracionService;
  const url = API.apiModeracion;

  function crear(usuario = ADMIN): void {
    iniciarSesion(usuario);
    TestBed.configureTestingModule({ providers: proveedoresPrueba() });
    http = TestBed.inject(HttpTestingController);
    moderacion = TestBed.inject(ModeracionService);
    responderCarga(http);
  }

  function responderAdmin(): void {
    http.expectOne(`${url}/reportes`).flush(REPORTES);
    http.expectOne(`${url}/moderaciones`).flush(MODERACIONES);
  }

  afterEach(() => http.verify());

  it('el ADMIN carga la cola de pendientes, el historial y el contenido baneado', async () => {
    crear();
    moderacion.cargarAdmin().subscribe();
    const reportes = http.expectOne(`${url}/reportes`);
    expect(reportes.request.headers.get('X-Usuario-Id')).toBe('1');
    reportes.flush(REPORTES);
    http.expectOne(`${url}/moderaciones`).flush(MODERACIONES);

    expect((await firstValueFrom(moderacion.pendientes$)).map((r) => r.id)).toEqual([1]);
    expect((await firstValueFrom(moderacion.historial$)).map((m) => m.id)).toEqual([5, 4, 3, 2, 1]);
    // TEMA 9 fue desbaneado; COMENTARIO 7 y TEMA 8 siguen baneados
    const baneados = await firstValueFrom(moderacion.baneados$);
    expect(baneados.map((b) => `${b.tipo}-${b.id}`)).toEqual(['TEMA-8', 'COMENTARIO-7']);
    expect(baneados[0].texto).toBe('Contenido sin reportes asociados');
  });

  it('usa el extracto del reporte para el contenido baneado', async () => {
    crear();
    moderacion.cargarAdmin().subscribe();
    http.expectOne(`${url}/reportes`).flush(REPORTES);
    http.expectOne(`${url}/moderaciones`).flush([{ ...MODERACIONES[0], contenidoId: 2 }]);
    const baneados = await firstValueFrom(moderacion.baneados$);
    expect(baneados[0].texto).toBe('Mejor juego indie del año');
  });

  it('un usuario reporta contenido y consulta sus reportes', () => {
    crear(JUAN);
    moderacion.reportar('TEMA', 1, '  Contenido ofensivo para otros  ').subscribe();
    const post = http.expectOne(`${url}/reportes`);
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({ tipoContenido: 'TEMA', contenidoId: 1, motivo: 'Contenido ofensivo para otros' });
    post.flush(REPORTES[0]);

    moderacion.reportesDeUsuario(4).subscribe((rs) => expect(rs.length).toBe(1));
    http.expectOne(`${url}/reportes/usuario/4`).flush([REPORTES[2]]);
  });

  it('banear desde un reporte envia el reporteId y recarga la moderacion y el foro', () => {
    crear();
    moderacion.moderar('BANEAR', 'TEMA', 2, ' Spam ', 1).subscribe();
    const post = http.expectOne(`${url}/moderaciones`);
    expect(post.request.body).toEqual({ accion: 'BANEAR', reporteId: 1, motivo: 'Spam' });
    post.flush(MODERACIONES[0]);
    responderAdmin();
    responderCarga(http);
  });

  it('desbanear sin reporte envia el tipo y el id del contenido', () => {
    crear();
    moderacion.moderar('DESBANEAR', 'COMENTARIO', 7, 'Revision').subscribe();
    const post = http.expectOne(`${url}/moderaciones`);
    expect(post.request.body).toEqual({ accion: 'DESBANEAR', tipoContenido: 'COMENTARIO', contenidoId: 7, motivo: 'Revision' });
    post.flush(MODERACIONES[1]);
    responderAdmin();
    responderCarga(http);
  });
});
