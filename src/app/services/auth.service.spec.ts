import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API, CLAVE_SESION, JUAN, MARIA, iniciarSesion, proveedoresPrueba } from '../testing/datos-prueba';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let http: HttpTestingController;

  function crear(): AuthService {
    TestBed.configureTestingModule({ providers: proveedoresPrueba() });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(AuthService);
  }

  afterEach(() => http.verify());

  it('inicia sesion con user-service y notifica a los observadores', () => {
    iniciarSesion(null);
    const auth = crear();
    const emitidos: (string | undefined)[] = [];
    auth.usuario$.subscribe((u) => emitidos.push(u?.username));

    auth.login(' maria_dev ', 'Usuario1234').subscribe();
    const req = http.expectOne(`${API.apiUsuarios}/usuarios/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ username: 'maria_dev', password: 'Usuario1234' });
    req.flush(MARIA);

    expect(auth.estaAutenticado).toBeTrue();
    expect(auth.esAdmin).toBeFalse();
    expect(emitidos).toEqual([undefined, 'maria_dev']);
    expect(JSON.parse(sessionStorage.getItem(CLAVE_SESION)!).id).toBe(3);
  });

  it('restaura la sesion guardada, la actualiza y la cierra', () => {
    iniciarSesion(JUAN);
    const auth = crear();
    expect(auth.usuarioActual?.username).toBe('juan_gamer');

    auth.actualizarSesion({ ...JUAN, nombre: 'Juan Editado' });
    expect(auth.usuarioActual?.nombre).toBe('Juan Editado');

    auth.logout();
    expect(auth.usuarioActual).toBeNull();
    expect(sessionStorage.getItem(CLAVE_SESION)).toBeNull();
  });

  it('ignora una sesion guardada invalida', () => {
    sessionStorage.setItem(CLAVE_SESION, '{no es json');
    expect(crear().estaAutenticado).toBeFalse();
  });

  it('esAdmin$ refleja el rol', () => {
    iniciarSesion({ ...JUAN, rol: 'ADMIN' });
    const auth = crear();
    let esAdmin = false;
    auth.esAdmin$.subscribe((v) => (esAdmin = v));
    expect(esAdmin).toBeTrue();
    expect(auth.esAdmin).toBeTrue();
  });
});
