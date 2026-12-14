import { API, JUAN, REPORTES, USUARIOS, errorApi, montar } from '../../testing/datos-prueba';
import { Perfil } from './perfil';

describe('Perfil', () => {
  const url = `${API.apiUsuarios}/usuarios`;

  async function montarPerfil() {
    const m = await montar(Perfil, JUAN);
    m.http.expectOne(`${API.apiModeracion}/reportes/usuario/4`).flush(REPORTES);
    m.render();
    return m;
  }

  it('carga los datos del usuario, sus temas y sus reportes', async () => {
    const { c, fixture } = await montarPerfil();
    expect(c.datos.getRawValue()).toEqual({ nombre: 'Juan Perez', username: 'juan_gamer', email: 'juan@correo.cl' });
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Mejor juego indie');
    expect(c.iniciales('Juan Perez')).toBe('JP');
    expect(c.colorEstado('PENDIENTE')).toBe('text-bg-warning');
    expect(c.colorEstado('RESUELTO')).toBe('text-bg-success');
    expect(c.colorEstado('DESCARTADO')).toBe('text-bg-secondary');
  });

  it('valida los datos y no permite usuario o correo de otra persona', async () => {
    const { c, http } = await montarPerfil();
    c.datos.patchValue({ username: 'maria_dev', email: 'maria@correo.cl' });
    c.guardarDatos();
    expect(c.tiene('username', 'ocupado')).toBeTrue();
    expect(c.tiene('email', 'ocupado')).toBeTrue();
    expect(c.invalido('datos', 'username')).toBeTrue();
    http.expectNone((r) => r.method === 'PUT');
  });

  it('guarda los datos del perfil y actualiza la sesion', async () => {
    const { c, http } = await montarPerfil();
    c.datos.patchValue({ nombre: 'Juan Pablo Perez' });
    c.guardarDatos();
    const put = http.expectOne(`${url}/4`);
    expect(put.request.body.password).toBeUndefined();
    put.flush({ ...JUAN, nombre: 'Juan Pablo Perez' });
    http.expectOne(url).flush(USUARIOS);
    expect(c.mensaje()).toBe('Datos del perfil actualizados');
    expect(c.auth.usuarioActual.nombre).toBe('Juan Pablo Perez');
  });

  it('muestra el error al guardar los datos', async () => {
    const { c, http } = await montarPerfil();
    c.guardarDatos();
    const e = errorApi(409, 'El email ya esta registrado');
    http.expectOne(`${url}/4`).flush(e.body, e.opciones);
    expect(c.error()).toBe('El email ya esta registrado');
  });

  it('cambia la contraseña verificando primero la actual', async () => {
    const { c, http } = await montarPerfil();
    c.cambiarPassword();
    expect(c.invalido('clave', 'actual')).toBeTrue();
    c.clave.setValue({ actual: 'Usuario1234', nueva: 'Nueva#2026', confirmar: 'Nueva#2026' });
    c.cambiarPassword();
    const login = http.expectOne(`${url}/login`);
    expect(login.request.body).toEqual({ username: 'juan_gamer', password: 'Usuario1234' });
    login.flush(JUAN);
    const put = http.expectOne(`${url}/4`);
    expect(put.request.body.password).toBe('Nueva#2026');
    put.flush(JUAN);
    http.expectOne(url).flush(USUARIOS);
    expect(c.mensajePassword()).toBe('Contraseña actualizada');
  });

  it('rechaza una contraseña actual incorrecta y muestra otros errores', async () => {
    const { c, http } = await montarPerfil();
    c.clave.setValue({ actual: 'mala1234', nueva: 'Nueva#2026', confirmar: 'Nueva#2026' });
    c.cambiarPassword();
    const e401 = errorApi(401, 'Credenciales invalidas');
    http.expectOne(`${url}/login`).flush(e401.body, e401.opciones);
    expect(c.errorPassword()).toBe('La contraseña actual no es correcta');

    c.clave.setValue({ actual: 'Usuario1234', nueva: 'Nueva#2026', confirmar: 'Nueva#2026' });
    c.cambiarPassword();
    http.expectOne(`${url}/login`).error(new ProgressEvent('error'), { status: 0 });
    expect(c.errorPassword()).toContain('No se pudo conectar');
  });
});
