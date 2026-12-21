import { ADMIN, API, COMENTARIOS, JUAN, MARIA, REPORTES, errorApi, montar, responderCarga } from '../../testing/datos-prueba';
import { TemaDetalle } from './tema-detalle';

describe('TemaDetalle', () => {
  const url = API.apiForo;

  it('muestra el tema y sus comentarios en orden', async () => {
    const { c, fixture } = await montar(TemaDetalle, JUAN, { id: '1' });
    let comentarios: { id: number }[] = [];
    c.comentarios$.subscribe((cs: typeof comentarios) => (comentarios = cs));
    expect(comentarios.map((x) => x.id)).toEqual([1, 2]);
    const html = fixture.nativeElement as HTMLElement;
    expect(html.textContent).toContain('Que framework backend recomiendan?');
    expect(c.esAutor(4)).toBeTrue();
    expect(c.esAutor(3)).toBeFalse();
  });

  it('un tema inexistente muestra el aviso', async () => {
    const { fixture } = await montar(TemaDetalle, null, { id: '99' });
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('no existe');
  });

  it('comenta, edita y elimina comentarios', async () => {
    const { c, http, render } = await montar(TemaDetalle, JUAN, { id: '1' });
    c.comentar(1);
    expect(c.nuevoComentario.touched).toBeTrue();
    c.nuevoComentario.setValue('Muy buen aporte');
    c.comentar(1);
    http.expectOne(`${url}/temas/1/comentarios`).flush(COMENTARIOS[1]);
    responderCarga(http);
    render();
    expect(c.mensaje()).toBe('Comentario publicado');
    expect(c.nuevoComentario.value).toBe('');

    c.editarComentario(1, 'Spring Boot sin duda');
    expect(c.editandoId()).toBe(1);
    c.comentarioEditado.setValue('');
    c.guardarComentario(1);
    expect(c.comentarioEditado.touched).toBeTrue();
    c.comentarioEditado.setValue('Spring Boot, sin ninguna duda');
    c.guardarComentario(1);
    http.expectOne(`${url}/comentarios/1`).flush(COMENTARIOS[1]);
    responderCarga(http);
    expect(c.editandoId()).toBeNull();

    const confirmar = spyOn(window, 'confirm').and.returnValue(false);
    c.eliminarComentario(1);
    http.expectNone(`${url}/comentarios/1`);
    confirmar.and.returnValue(true);
    c.eliminarComentario(1);
    http.expectOne(`${url}/comentarios/1`).flush(null);
    responderCarga(http);
    expect(c.mensaje()).toBe('Comentario eliminado');
  });

  it('el formulario de comentar publica sin recargar la pagina', async () => {
    const { c, http, fixture, render } = await montar(TemaDetalle, JUAN, { id: '1' });
    render();
    const form = (fixture.nativeElement as HTMLElement).querySelector('form') as HTMLFormElement;
    c.nuevoComentario.setValue('Comentario desde el formulario');
    const envio = new Event('submit', { cancelable: true });
    form.dispatchEvent(envio);
    expect(envio.defaultPrevented).toBeTrue();
    const peticion = http.expectOne(`${url}/temas/1/comentarios`);
    expect(peticion.request.body).toEqual({ contenido: 'Comentario desde el formulario' });
    peticion.flush(COMENTARIOS[1]);
    responderCarga(http);
    expect(c.mensaje()).toBe('Comentario publicado');
  });

  it('el autor elimina su tema y vuelve a la lista', async () => {
    const { c, http, router } = await montar(TemaDetalle, MARIA, { id: '1' });
    spyOn(window, 'confirm').and.returnValue(true);
    c.eliminarTema(1);
    http.expectOne(`${url}/temas/1`).flush(null);
    responderCarga(http);
    expect(router.navigate).toHaveBeenCalledWith(['/temas']);
  });

  it('no elimina el tema si se cancela la confirmacion', async () => {
    const { c, http } = await montar(TemaDetalle, ADMIN, { id: '1' });
    spyOn(window, 'confirm').and.returnValue(false);
    c.eliminarTema(1);
    expect(window.confirm).toHaveBeenCalled();
    http.expectNone(`${url}/temas/1`);
  });

  it('reporta contenido a moderation-service y muestra los errores', async () => {
    const { c, http, render } = await montar(TemaDetalle, JUAN, { id: '1' });
    c.enviarReporte();
    c.abrirReporte('COMENTARIO', 2);
    render();
    c.enviarReporte();
    expect(c.motivoReporte.touched).toBeTrue();
    c.motivoReporte.setValue('Comentario con lenguaje ofensivo');
    c.enviarReporte();
    const e = errorApi(409, 'Ya reportaste este contenido');
    http.expectOne(`${API.apiModeracion}/reportes`).flush(e.body, e.opciones);
    expect(c.error()).toBe('Ya reportaste este contenido');
    expect(c.reportando()).not.toBeNull();

    c.enviarReporte();
    http.expectOne(`${API.apiModeracion}/reportes`).flush(REPORTES[0]);
    expect(c.mensaje()).toContain('un administrador revisará');
    expect(c.reportando()).toBeNull();
  });
});
