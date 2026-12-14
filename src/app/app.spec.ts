import { API, montar } from './testing/datos-prueba';
import { App } from './app';
import { Footer } from './layout/footer/footer';
import { PasswordReglas } from './layout/password-reglas';
import { NoEncontrado } from './pages/no-encontrado/no-encontrado';

describe('App', () => {
  it('muestra el nombre del foro, el acceso para invitados y el pie de pagina', async () => {
    const { fixture } = await montar(App, null);
    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelector('.navbar-brand')?.textContent).toContain('Conecta');
    expect(html.textContent).toContain('Iniciar sesión');
  });

  it('avisa cuando los microservicios no responden y permite reintentar', async () => {
    const { fixture, http, render } = await montar(App, null);
    const c = fixture.componentInstance as unknown as { foro: { cargar: () => void } };
    c.foro.cargar();
    http.expectOne(`${API.apiForo}/categorias`).error(new ProgressEvent('error'), { status: 0 });
    http.match(() => true).forEach((r) => r.cancelled || r.flush([]));
    render();
    const html = fixture.nativeElement as HTMLElement;
    expect(html.textContent).toContain('No se pudo conectar');
    expect(html.textContent).toContain('Reintentar');
  });

  it('muestra la pagina 404', async () => {
    const pagina = await montar(NoEncontrado, null);
    expect((pagina.fixture.nativeElement as HTMLElement).textContent).toContain('404');
  });

  it('muestra el pie de pagina', async () => {
    const pie = await montar(Footer, null);
    expect((pie.fixture.nativeElement as HTMLElement).textContent).toContain('Foro');
  });

  it('marca en verde las reglas que cumple la contraseña', async () => {
    const reglas = await montar(PasswordReglas, null, { valor: 'abc' });
    const html = reglas.fixture.nativeElement as HTMLElement;
    expect(html.querySelectorAll('li.text-success').length).toBe(2);
    expect(html.querySelectorAll('li').length).toBe(6);
  });
});
