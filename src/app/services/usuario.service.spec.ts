import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ADMIN, API, JUAN, USUARIOS, iniciarSesion, proveedoresPrueba } from '../testing/datos-prueba';
import { UsuarioService } from './usuario.service';

describe('UsuarioService', () => {
  let http: HttpTestingController;
  let service: UsuarioService;
  const url = `${API.apiUsuarios}/usuarios`;

  beforeEach(() => {
    iniciarSesion(ADMIN);
    TestBed.configureTestingModule({ providers: proveedoresPrueba() });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(UsuarioService);
    http.expectOne(url).flush(USUARIOS);
  });

  afterEach(() => http.verify());

  it('carga los usuarios y responde consultas sobre la lista', () => {
    expect(service.obtener(4)?.username).toBe('juan_gamer');
    expect(service.nombreDe(3)).toBe('maria_dev');
    expect(service.nombreDe(99)).toBe('usuario eliminado');
    expect(service.usernameDisponible('JUAN_GAMER')).toBeFalse();
    expect(service.usernameDisponible('juan_gamer', 4)).toBeTrue();
    expect(service.emailDisponible('nuevo@correo.cl')).toBeTrue();
    expect(service.emailDisponible('MARIA@correo.cl')).toBeFalse();
  });

  it('si user-service no responde, la lista queda vacia', () => {
    service.cargar();
    http.expectOne(url).flush(null, { status: 500, statusText: 'Error' });
    expect(service.obtener(1)).toBeUndefined();
  });

  it('registra un usuario limpiando los datos y recarga la lista', () => {
    service.registrar({ nombre: ' Ana Diaz ', username: ' ana ', email: ' ANA@Correo.cl ', password: 'Segura#2026' }).subscribe();
    const req = http.expectOne((r) => r.method === 'POST' && r.url === url);
    expect(req.request.body).toEqual({ nombre: 'Ana Diaz', username: 'ana', email: 'ana@correo.cl', password: 'Segura#2026' });
    req.flush({ ...JUAN, id: 9 });
    http.expectOne(url).flush(USUARIOS);
  });

  it('edita el perfil sin enviar contraseña si no se cambia', () => {
    service.actualizarPerfil(4, { nombre: 'Juan', username: 'juan_gamer', email: 'juan@correo.cl' }).subscribe();
    const req = http.expectOne(`${url}/4`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.password).toBeUndefined();
    expect(req.request.headers.get('X-Usuario-Id')).toBe('1');
    req.flush(JUAN);
    http.expectOne(url).flush(USUARIOS);
  });

  it('verifica la contraseña con el login', () => {
    let valida = false;
    service.verificarPassword('juan_gamer', 'Usuario1234').subscribe((v) => (valida = v));
    http.expectOne(`${url}/login`).flush(JUAN);
    expect(valida).toBeTrue();
  });

  it('el ADMIN cambia el rol y elimina usuarios', () => {
    service.cambiarRol(JUAN, 'ADMIN').subscribe();
    const put = http.expectOne(`${url}/4`);
    expect(put.request.body).toEqual({ username: 'juan_gamer', email: 'juan@correo.cl', nombre: 'Juan Perez', rol: 'ADMIN' });
    put.flush({ ...JUAN, rol: 'ADMIN' });
    http.expectOne(url).flush(USUARIOS);

    service.eliminar(4).subscribe();
    const del = http.expectOne(`${url}/4`);
    expect(del.request.method).toBe('DELETE');
    del.flush(null);
    http.expectOne(url).flush(USUARIOS);
  });

  it('recupera la contraseña en dos pasos', () => {
    let codigo = '';
    service.solicitarCodigo(' Juan@Correo.cl ').subscribe((r) => (codigo = r.codigo));
    const paso1 = http.expectOne(`${url}/recuperar`);
    expect(paso1.request.body).toEqual({ email: 'juan@correo.cl' });
    paso1.flush({ mensaje: 'Codigo enviado', codigo: '123456', minutosValidez: 10 });
    expect(codigo).toBe('123456');

    service.restablecerPassword('juan@correo.cl', ' 123456 ', 'Nueva#2026').subscribe();
    const paso2 = http.expectOne(`${url}/restablecer`);
    expect(paso2.request.body).toEqual({ email: 'juan@correo.cl', codigo: '123456', password: 'Nueva#2026' });
    paso2.flush(null);
  });
});
