import { API, MARIA, errorApi, montar } from '../../testing/datos-prueba';
import { Login } from './login';

describe('Login', () => {
  it('no envia el formulario incompleto', async () => {
    const { c, http } = await montar(Login, null);
    c.ingresar();
    expect(c.invalido('username')).toBeTrue();
    http.expectNone(`${API.apiUsuarios}/usuarios/login`);
  });

  it('inicia sesion y vuelve a la pagina pedida', async () => {
    const { c, http, router, render } = await montar(Login, null, { volver: '/perfil' });
    c.form.setValue({ username: 'maria_dev', password: 'Usuario1234' });
    c.ingresar();
    expect(c.enviando()).toBeTrue();
    http.expectOne(`${API.apiUsuarios}/usuarios/login`).flush(MARIA);
    render();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/perfil');
  });

  it('va al inicio si no hay pagina pedida', async () => {
    const { c, http, router } = await montar(Login, null);
    c.form.setValue({ username: 'maria_dev', password: 'Usuario1234' });
    c.ingresar();
    http.expectOne(`${API.apiUsuarios}/usuarios/login`).flush(MARIA);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
  });

  it('credenciales incorrectas: mismo mensaje y limpia la contraseña', async () => {
    const { c, http, render } = await montar(Login, null);
    c.form.setValue({ username: 'maria_dev', password: 'mala' });
    c.ingresar();
    const e = errorApi(401, 'Credenciales invalidas');
    http.expectOne(`${API.apiUsuarios}/usuarios/login`).flush(e.body, e.opciones);
    render();
    expect(c.error()).toBe('Usuario o contraseña incorrectos');
    expect(c.form.controls.password.value).toBe('');
    expect(c.enviando()).toBeFalse();
  });

  it('muestra el error de conexion', async () => {
    const { c, http } = await montar(Login, null);
    c.form.setValue({ username: 'maria_dev', password: 'Usuario1234' });
    c.ingresar();
    http.expectOne(`${API.apiUsuarios}/usuarios/login`).error(new ProgressEvent('error'), { status: 0 });
    expect(c.error()).toContain('No se pudo conectar');
  });
});
