import { API, errorApi, montar } from '../../testing/datos-prueba';
import { Recuperar } from './recuperar';

describe('Recuperar contraseña', () => {
  const url = `${API.apiUsuarios}/usuarios`;

  it('paso 1 y paso 2 con user-service', async () => {
    const { c, http, router, render } = await montar(Recuperar, null);
    c.enviarCodigo();
    expect(c.invalido('correo', 'email')).toBeTrue();

    c.formCorreo.setValue({ email: 'juan@correo.cl' });
    c.enviarCodigo();
    http.expectOne(`${url}/recuperar`).flush({ mensaje: 'Enviado', codigo: '654321', minutosValidez: 10 });
    render();
    expect(c.paso()).toBe(2);
    expect(c.codigoEnviado()).toBe('654321');

    c.restablecer();
    expect(c.invalido('nueva', 'codigo')).toBeTrue();
    c.formNueva.setValue({ codigo: '654321', password: 'Nueva#2026', confirmar: 'Nueva#2026' });
    c.restablecer();
    http.expectOne(`${url}/restablecer`).flush(null);
    expect(router.navigate).toHaveBeenCalledWith(['/login'], { queryParams: { recuperada: 1 } });
  });

  it('muestra los errores: correo inexistente y codigo incorrecto', async () => {
    const { c, http } = await montar(Recuperar, null);
    c.formCorreo.setValue({ email: 'nadie@correo.cl' });
    c.enviarCodigo();
    const e404 = errorApi(404, 'No existe una cuenta con ese correo');
    http.expectOne(`${url}/recuperar`).flush(e404.body, e404.opciones);
    expect(c.error()).toBe('No existe una cuenta con ese correo');
    expect(c.paso()).toBe(1);

    c.formNueva.setValue({ codigo: '000000', password: 'Nueva#2026', confirmar: 'Nueva#2026' });
    c.restablecer();
    const e400 = errorApi(400, 'El codigo ingresado no es correcto o ya expiro');
    http.expectOne(`${url}/restablecer`).flush(e400.body, e400.opciones);
    expect(c.error()).toContain('no es correcto');
  });
});
