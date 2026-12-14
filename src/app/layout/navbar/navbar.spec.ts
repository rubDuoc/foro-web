import { ADMIN, montar } from '../../testing/datos-prueba';
import { Navbar } from './navbar';

describe('Navbar', () => {
  it('muestra las opciones del ADMIN y cierra sesion', async () => {
    const { c, fixture, router, render } = await montar(Navbar, ADMIN);
    const html = fixture.nativeElement as HTMLElement;
    expect(html.textContent).toContain('admin_foro');
    expect(c.iniciales('Administrador Principal')).toBe('AP');
    c.cerrarSesion();
    render();
    expect(router.navigate).toHaveBeenCalledWith(['/login'], { queryParams: { salida: 1 } });
    expect(html.textContent).toContain('Iniciar sesión');
  });
});
