import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { API, ADMIN, COMENTARIOS, JUAN, TEMAS, iniciarSesion, proveedoresPrueba, responderCarga } from '../testing/datos-prueba';
import { ForoService } from './foro.service';

describe('ForoService', () => {
  let http: HttpTestingController;
  let foro: ForoService;
  const url = API.apiForo;

  function crear(usuario = JUAN): void {
    iniciarSesion(usuario);
    TestBed.configureTestingModule({ providers: proveedoresPrueba() });
    http = TestBed.inject(HttpTestingController);
    foro = TestBed.inject(ForoService);
    responderCarga(http);
  }

  // Cada operacion recarga las tres colecciones
  function recargar(): void {
    responderCarga(http);
  }

  afterEach(() => http.verify());

  it('carga categorias (con icono), temas ordenados y el resumen por categoria', async () => {
    crear();
    const categorias = await firstValueFrom(foro.categorias$);
    expect(categorias[0].icono).toBe('bi-cpu');
    expect(categorias[2].descripcion).toBe('');
    const temas = await firstValueFrom(foro.temasVisibles$);
    expect(temas.map((t) => t.id)).toEqual([2, 1]);
    const resumen = await firstValueFrom(foro.resumenCategorias$);
    expect(resumen.map((c) => c.cantidad)).toEqual([1, 1, 0]);
    expect(foro.categoria(2)?.nombre).toBe('Videojuegos');
    expect(foro.errorCarga()).toBe('');
  });

  it('muestra un error si forum-service no responde', () => {
    iniciarSesion(null);
    TestBed.configureTestingModule({ providers: proveedoresPrueba() });
    http = TestBed.inject(HttpTestingController);
    foro = TestBed.inject(ForoService);
    expect(foro.categoria(1)).toBeUndefined();
    expect(foro.temaDeComentario(1)).toBeUndefined();
    http.expectOne(`${url}/categorias`).error(new ProgressEvent('error'), { status: 0 });
    // forkJoin deja de esperar las otras dos consultas al fallar la primera
    http.match(() => true).forEach((r) => r.cancelled || r.flush([]));
    expect(foro.errorCarga()).toContain('No se pudo conectar');
  });

  it('filtra temas y comentarios por usuario y por tema', async () => {
    crear();
    expect((await firstValueFrom(foro.temasDeUsuario$(4))).map((t) => t.id)).toEqual([2]);
    expect((await firstValueFrom(foro.comentariosDeTema$(1))).map((c) => c.id)).toEqual([1, 2]);
    expect(foro.temaDeComentario(3)).toBe(2);
  });

  it('publica, edita y elimina temas enviando el header del usuario', () => {
    crear();
    foro.publicarTema({ titulo: ' Nuevo tema ', contenido: ' Contenido del tema ', categoriaId: '2' as unknown as number }).subscribe();
    const post = http.expectOne(`${url}/temas`, 'publicar');
    expect(post.request.body).toEqual({ titulo: 'Nuevo tema', contenido: 'Contenido del tema', categoriaId: 2 });
    expect(post.request.headers.get('X-Usuario-Id')).toBe('4');
    post.flush({ ...TEMAS[1], id: 3 });
    recargar();

    foro.editarTema(2, { titulo: 'Editado', contenido: 'Contenido editado', categoriaId: 2 }).subscribe();
    http.expectOne(`${url}/temas/2`).flush(TEMAS[1]);
    recargar();

    foro.eliminarTema(2).subscribe();
    http.expectOne(`${url}/temas/2`).flush(null);
    recargar();

    foro.obtenerTema(1).subscribe((t) => expect(t.titulo).toContain('framework'));
    http.expectOne(`${url}/temas/1`).flush(TEMAS[0]);
  });

  it('comenta, edita y elimina comentarios', () => {
    crear();
    foro.comentar(1, '  Buen aporte  ').subscribe();
    const post = http.expectOne(`${url}/temas/1/comentarios`);
    expect(post.request.body).toEqual({ contenido: 'Buen aporte' });
    post.flush(COMENTARIOS[0]);
    recargar();

    foro.editarComentario(2, ' Editado ').subscribe();
    http.expectOne(`${url}/comentarios/2`).flush(COMENTARIOS[0]);
    recargar();

    foro.eliminarComentario(2).subscribe();
    http.expectOne(`${url}/comentarios/2`).flush(null);
    recargar();
  });

  it('el ADMIN crea, edita y elimina categorias', () => {
    crear(ADMIN);
    foro.guardarCategoria({ nombre: ' Libros ', descripcion: ' Lecturas ' }).subscribe();
    const post = http.expectOne((r) => r.method === 'POST' && r.url === `${url}/categorias`);
    expect(post.request.body).toEqual({ nombre: 'Libros', descripcion: 'Lecturas' });
    post.flush({ id: 4, nombre: 'Libros', descripcion: 'Lecturas' });
    recargar();

    foro.guardarCategoria({ nombre: 'Libros', descripcion: '' }, 4).subscribe();
    const put = http.expectOne(`${url}/categorias/4`);
    expect(put.request.method).toBe('PUT');
    put.flush({ id: 4, nombre: 'Libros', descripcion: '' });
    recargar();

    foro.eliminarCategoria(4).subscribe();
    recargarPendiente(`${url}/categorias/4`);
  });

  function recargarPendiente(ruta: string): void {
    http.match(ruta).forEach((r) => r.flush(null));
    recargar();
  }

  it('solo el autor o un ADMIN puede modificar', () => {
    crear();
    expect(foro.puedeModificar(4)).toBeTrue();
    expect(foro.puedeModificar(3)).toBeFalse();
    TestBed.resetTestingModule();
    crear(ADMIN);
    expect(foro.puedeModificar(3)).toBeTrue();
  });
});
