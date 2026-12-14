import { Usuario } from '../../../models/foro.models';
import { ADMIN, API, JUAN, USUARIOS, errorApi, montar } from '../../../testing/datos-prueba';
import { Usuarios } from './usuarios';

describe('Usuarios (ADMIN)', () => {
  const url = `${API.apiUsuarios}/usuarios`;

  it('lista y busca usuarios por nombre o username', async () => {
    const { c, fixture } = await montar(Usuarios, ADMIN);
    let lista: Usuario[] = [];
    c.usuarios$.subscribe((u: Usuario[]) => (lista = u));
    expect(lista.length).toBe(3);
    c.busqueda.setValue('GONZALEZ');
    expect(lista.map((u) => u.id)).toEqual([3]);
    c.busqueda.setValue('juan_');
    expect(lista.map((u) => u.id)).toEqual([4]);
    expect(c.esYo(ADMIN)).toBeTrue();
    expect(c.esYo(JUAN)).toBeFalse();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('maria@correo.cl');
  });

  it('cambia el rol de un usuario', async () => {
    const { c, http } = await montar(Usuarios, ADMIN);
    c.cambiarRol(JUAN, 'ADMIN');
    const put = http.expectOne(`${url}/4`);
    expect(put.request.body.rol).toBe('ADMIN');
    put.flush({ ...JUAN, rol: 'ADMIN' });
    http.expectOne(url).flush(USUARIOS);
    expect(c.mensaje()).toBe('juan_gamer ahora tiene rol ADMIN');
  });

  it('elimina usuarios solo si se confirma y muestra los errores', async () => {
    const { c, http } = await montar(Usuarios, ADMIN);
    const confirmar = spyOn(window, 'confirm').and.returnValue(false);
    c.eliminar(JUAN);
    http.expectNone(`${url}/4`);
    confirmar.and.returnValue(true);
    c.eliminar(JUAN);
    const e = errorApi(403, 'Solo un administrador puede eliminar usuarios');
    http.expectOne(`${url}/4`).flush(e.body, e.opciones);
    expect(c.error()).toContain('Solo un administrador');
    c.eliminar(JUAN);
    http.expectOne(`${url}/4`).flush(null);
    http.expectOne(url).flush(USUARIOS);
    expect(c.mensaje()).toBe('Usuario juan_gamer eliminado');
  });
});
