import { Tema } from '../../models/foro.models';
import { montar } from '../../testing/datos-prueba';
import { Temas } from './temas';

describe('Temas', () => {
  it('lista los temas con su cantidad de comentarios y filtra por texto', async () => {
    const { c, render } = await montar(Temas, null);
    let temas: (Tema & { comentarios: number })[] = [];
    c.temas$.subscribe((t: typeof temas) => (temas = t));
    expect(temas.map((t) => [t.id, t.comentarios])).toEqual([[2, 1], [1, 2]]);
    c.busqueda.setValue('NESTJS');
    expect(temas.map((t) => t.id)).toEqual([1]);
    c.busqueda.setValue('no existe');
    render();
    expect(temas.length).toBe(0);
  });

  it('filtra por la categoria de la URL y cambia de categoria', async () => {
    const { c, fixture, router, render } = await montar(Temas, null, { categoria: '2' });
    let temas: Tema[] = [];
    c.temas$.subscribe((t: Tema[]) => (temas = t));
    expect(temas.map((t) => t.id)).toEqual([2]);
    expect(c.nombreCategoria('2')).toBe('Videojuegos');
    expect(c.nombreCategoria(undefined)).toBe('');
    c.cambiarCategoria('1');
    expect(router.navigate).toHaveBeenCalledWith(['/temas'], { queryParams: { categoria: '1' } });
    c.cambiarCategoria('');
    expect(router.navigate).toHaveBeenCalledWith(['/temas'], { queryParams: { categoria: null } });
    fixture.componentRef.setInput('categoria', undefined);
    render();
  });
});
