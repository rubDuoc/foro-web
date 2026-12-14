import { HttpClient } from '@angular/common/http';
import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { JUAN, iniciarSesion, proveedoresPrueba } from '../testing/datos-prueba';

describe('usuarioInterceptor', () => {
  function peticion(): string | null {
    TestBed.configureTestingModule({ providers: proveedoresPrueba() });
    TestBed.inject(HttpClient).get('/api/prueba').subscribe();
    const http = TestBed.inject(HttpTestingController);
    const req = http.expectOne('/api/prueba');
    req.flush({});
    http.verify();
    return req.request.headers.get('X-Usuario-Id');
  }

  it('agrega X-Usuario-Id cuando hay sesion', () => {
    iniciarSesion(JUAN);
    expect(peticion()).toBe('4');
  });

  it('no agrega el header sin sesion', () => {
    iniciarSesion(null);
    expect(peticion()).toBeNull();
  });
});
