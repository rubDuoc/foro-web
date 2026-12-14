import { API, JUAN, TEMAS, errorApi, montar, responderCarga } from '../../testing/datos-prueba';
import { TemaForm } from './tema-form';

describe('TemaForm', () => {
  const url = `${API.apiForo}/temas`;
  const datos = { titulo: 'Torneo de ajedrez online', categoriaId: 2, contenido: 'Organicemos un torneo este viernes' };

  it('publica un tema nuevo y abre su detalle', async () => {
    const { c, http, router } = await montar(TemaForm, JUAN);
    expect(c.esEdicion).toBeFalse();
    c.guardar();
    expect(c.invalido('titulo')).toBeTrue();
    c.form.setValue(datos);
    c.guardar();
    const post = http.expectOne(url);
    expect(post.request.method).toBe('POST');
    post.flush({ ...TEMAS[1], id: 7 });
    responderCarga(http);
    expect(router.navigate).toHaveBeenCalledWith(['/temas', 7]);
  });

  it('muestra el error de forum-service al publicar', async () => {
    const { c, http } = await montar(TemaForm, JUAN);
    c.form.setValue(datos);
    c.guardar();
    const e = errorApi(400, 'Datos invalidos', { titulo: 'El titulo debe tener entre 5 y 150 caracteres' });
    http.expectOne(url).flush(e.body, e.opciones);
    expect(c.error()).toContain('entre 5 y 150');
  });

  it('el autor edita su tema', async () => {
    const { c, http, router } = await montar(TemaForm, JUAN, { id: '2' });
    http.expectOne(`${url}/2`).flush(TEMAS[1]);
    expect(c.esEdicion).toBeTrue();
    expect(c.form.getRawValue().titulo).toBe('Mejor juego indie del año');
    c.guardar();
    const put = http.expectOne(`${url}/2`);
    expect(put.request.method).toBe('PUT');
    put.flush(TEMAS[1]);
    responderCarga(http);
    expect(router.navigate).toHaveBeenCalledWith(['/temas', 2]);
  });

  it('no deja editar el tema de otro usuario', async () => {
    const { c, http } = await montar(TemaForm, JUAN, { id: '1' });
    http.expectOne(`${url}/1`).flush(TEMAS[0]);
    expect(c.error()).toContain('Solo el autor');
    expect(c.form.disabled).toBeTrue();
  });

  it('avisa si el tema no existe o si falla la conexion', async () => {
    const m404 = await montar(TemaForm, JUAN, { id: '99' });
    const e = errorApi(404, 'No existe un tema con id 99');
    m404.http.expectOne(`${url}/99`).flush(e.body, e.opciones);
    expect(m404.c.error()).toBe('El tema no existe');
  });

  it('muestra el error de conexion al cargar el tema', async () => {
    const { c, http } = await montar(TemaForm, JUAN, { id: '2' });
    http.expectOne(`${url}/2`).error(new ProgressEvent('error'), { status: 0 });
    expect(c.error()).toContain('No se pudo conectar');
  });
});
