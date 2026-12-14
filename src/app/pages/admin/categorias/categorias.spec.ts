import { ADMIN, API, errorApi, montar, responderCarga } from '../../../testing/datos-prueba';
import { Categorias } from './categorias';

describe('Categorias (ADMIN)', () => {
  const url = `${API.apiForo}/categorias`;

  it('crea una categoria nueva', async () => {
    const { c, http } = await montar(Categorias, ADMIN);
    c.guardar();
    expect(c.invalido('nombre')).toBeTrue();
    c.form.setValue({ nombre: 'Libros', descripcion: 'Lecturas recomendadas' });
    c.guardar();
    const post = http.expectOne((r) => r.method === 'POST' && r.url === url);
    expect(post.request.headers.get('X-Usuario-Id')).toBe('1');
    post.flush({ id: 4, nombre: 'Libros', descripcion: 'Lecturas recomendadas' });
    responderCarga(http);
    expect(c.mensaje()).toBe('Categoría creada');
    expect(c.form.getRawValue().nombre).toBe('');
  });

  it('edita una categoria existente', async () => {
    const { c, http } = await montar(Categorias, ADMIN);
    c.editar({ id: 2, nombre: 'Videojuegos', descripcion: 'Juegos', icono: 'bi-controller' });
    expect(c.editandoId()).toBe(2);
    c.guardar();
    const put = http.expectOne(`${url}/2`);
    expect(put.request.method).toBe('PUT');
    put.flush({ id: 2, nombre: 'Videojuegos', descripcion: 'Juegos' });
    responderCarga(http);
    expect(c.mensaje()).toBe('Categoría actualizada');
    expect(c.editandoId()).toBeNull();
  });

  it('elimina solo si se confirma y muestra el error de forum-service', async () => {
    const { c, http } = await montar(Categorias, ADMIN);
    const categoria = { id: 1, nombre: 'Tecnologia', descripcion: '', icono: 'bi-cpu' };
    const confirmar = spyOn(window, 'confirm').and.returnValue(false);
    c.eliminar(categoria);
    http.expectNone(`${url}/1`);
    confirmar.and.returnValue(true);
    c.eliminar(categoria);
    const e = errorApi(409, 'No se puede eliminar la categoria porque tiene temas asociados');
    http.expectOne(`${url}/1`).flush(e.body, e.opciones);
    expect(c.error()).toContain('tiene temas asociados');

    c.eliminar({ ...categoria, id: 3 });
    http.expectOne(`${url}/3`).flush(null);
    responderCarga(http);
    expect(c.mensaje()).toBe('Categoría eliminada');
  });
});
