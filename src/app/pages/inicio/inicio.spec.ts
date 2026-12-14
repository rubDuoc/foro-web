import { JUAN, montar } from '../../testing/datos-prueba';
import { Inicio } from './inicio';

describe('Inicio', () => {
  it('muestra el resumen del foro con datos de los microservicios', async () => {
    const { c, fixture } = await montar(Inicio, JUAN);
    let vista: { totalTemas: number; totalComentarios: number; totalUsuarios: number; recientes: unknown[] } | undefined;
    c.vista$.subscribe((v: typeof vista) => (vista = v));
    expect(vista?.totalTemas).toBe(2);
    expect(vista?.totalComentarios).toBe(3);
    expect(vista?.totalUsuarios).toBe(3);
    expect(c.nombreCategoria(1)).toBe('Tecnologia');
    expect(c.nombreCategoria(99)).toBe('');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Videojuegos');
  });
});
