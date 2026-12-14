import { API, JUAN, USUARIOS, errorApi, montar } from '../../testing/datos-prueba';
import { Registro } from './registro';

describe('Registro', () => {
  const datos = { nombre: 'Ana Diaz', username: 'ana_diaz', email: 'ana@correo.cl', password: 'Segura#2026', confirmar: 'Segura#2026', normas: true };

  it('valida los campos, incluidos usuario y correo repetidos', async () => {
    const { c } = await montar(Registro, null);
    c.registrar();
    expect(c.invalido('nombre')).toBeTrue();
    c.form.patchValue({ username: 'juan_gamer', email: 'juan@correo.cl', password: 'corta' });
    expect(c.error_('username', 'ocupado')).toBeTrue();
    expect(c.error_('email', 'ocupado')).toBeTrue();
    expect(c.error_('password', 'largoMinimo')).toBeTrue();
  });

  it('registra al usuario en user-service y va al login', async () => {
    const { c, http, router } = await montar(Registro, null);
    c.form.setValue(datos);
    c.registrar();
    const req = http.expectOne((r) => r.method === 'POST' && r.url === `${API.apiUsuarios}/usuarios`);
    expect(req.request.body).toEqual({ nombre: 'Ana Diaz', username: 'ana_diaz', email: 'ana@correo.cl', password: 'Segura#2026' });
    req.flush({ ...JUAN, id: 9 });
    http.expectOne(`${API.apiUsuarios}/usuarios`).flush(USUARIOS);
    expect(router.navigate).toHaveBeenCalledWith(['/login'], { queryParams: { registrado: 1 } });
  });

  it('muestra el error del microservicio', async () => {
    const { c, http } = await montar(Registro, null);
    c.form.setValue(datos);
    c.registrar();
    const e = errorApi(409, "El username 'ana_diaz' ya esta registrado");
    http.expectOne((r) => r.method === 'POST').flush(e.body, e.opciones);
    expect(c.error()).toContain('ya esta registrado');
  });
});
