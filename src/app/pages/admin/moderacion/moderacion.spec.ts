import { ADMIN, API, MODERACIONES, REPORTES, errorApi, montar, responderCarga } from '../../../testing/datos-prueba';
import { Moderacion } from './moderacion';

describe('Moderacion (ADMIN)', () => {
  const url = API.apiModeracion;

  async function montarPanel() {
    const m = await montar(Moderacion, ADMIN);
    m.http.expectOne(`${url}/reportes`).flush(REPORTES);
    m.http.expectOne(`${url}/moderaciones`).flush(MODERACIONES);
    m.render();
    return m;
  }

  function recargarTodo(m: Awaited<ReturnType<typeof montarPanel>>): void {
    m.http.expectOne(`${url}/reportes`).flush(REPORTES);
    m.http.expectOne(`${url}/moderaciones`).flush(MODERACIONES);
    responderCarga(m.http);
  }

  it('muestra la cola, el contenido baneado y el historial', async () => {
    const { c, fixture, render } = await montarPanel();
    const html = fixture.nativeElement as HTMLElement;
    expect(html.textContent).toContain('Parece spam con enlace externo');
    c.pestana.set('baneados');
    render();
    expect(html.textContent).toContain('Desbanear');
    c.pestana.set('historial');
    render();
    expect(html.textContent).toContain('DESCARTAR');
    expect(c.colorAccion('BANEAR')).toBe('text-bg-danger');
    expect(c.colorAccion('DESBANEAR')).toBe('text-bg-success');
    expect(c.colorAccion('DESCARTAR')).toBe('text-bg-secondary');
    expect(c.enlaceTema('TEMA', 2)).toBe(2);
    expect(c.enlaceTema('COMENTARIO', 3)).toBe(2);
  });

  it('banea el contenido de un reporte', async () => {
    const m = await montarPanel();
    const { c, http, render } = m;
    c.confirmar();
    c.abrir(REPORTES[0], 'BANEAR');
    render();
    expect(c.motivo.value).toBe('');
    c.confirmar();
    expect(c.motivo.touched).toBeTrue();
    c.motivo.setValue('Spam con enlaces externos');
    c.confirmar();
    const post = http.expectOne(`${url}/moderaciones`);
    expect(post.request.body).toEqual({ accion: 'BANEAR', reporteId: 1, motivo: 'Spam con enlaces externos' });
    post.flush(MODERACIONES[0]);
    recargarTodo(m);
    expect(c.mensaje()).toContain('Contenido baneado');
    expect(c.accionAbierta()).toBeNull();
  });

  it('descarta un reporte y desbanea contenido', async () => {
    const m = await montarPanel();
    const { c, http } = m;
    c.abrir(REPORTES[0], 'DESCARTAR');
    expect(c.motivo.value).toContain('no incumple');
    c.confirmar();
    http.expectOne(`${url}/moderaciones`).flush(MODERACIONES[4]);
    recargarTodo(m);
    expect(c.mensaje()).toBe('Reporte descartado');

    const confirmar = spyOn(window, 'confirm').and.returnValue(false);
    c.desbanear('TEMA', 8);
    http.expectNone(`${url}/moderaciones`);
    confirmar.and.returnValue(true);
    c.desbanear('TEMA', 8);
    const e = errorApi(403, 'Esta operacion requiere rol ADMIN');
    http.expectOne(`${url}/moderaciones`).flush(e.body, e.opciones);
    expect(c.error()).toBe('Esta operacion requiere rol ADMIN');
    c.desbanear('TEMA', 8);
    http.expectOne(`${url}/moderaciones`).flush(MODERACIONES[1]);
    recargarTodo(m);
    expect(c.mensaje()).toBe('Contenido desbaneado');
  });

  it('muestra el error si moderation-service no responde', async () => {
    const { c, http } = await montar(Moderacion, ADMIN);
    http.expectOne(`${url}/reportes`).error(new ProgressEvent('error'), { status: 0 });
    expect(c.error()).toContain('No se pudo conectar');
  });
});
