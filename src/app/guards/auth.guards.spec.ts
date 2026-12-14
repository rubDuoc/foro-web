import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';

import { ADMIN, JUAN, iniciarSesion, proveedoresPrueba } from '../testing/datos-prueba';
import { Usuario } from '../models/foro.models';
import { adminGuard, authGuard, invitadoGuard } from './auth.guards';

describe('Guards de rutas', () => {
  const ruta = {} as ActivatedRouteSnapshot;
  const estado = { url: '/perfil' } as RouterStateSnapshot;

  function con(usuario: Usuario | null) {
    iniciarSesion(usuario);
    TestBed.configureTestingModule({ providers: proveedoresPrueba() });
    const router = TestBed.inject(Router);
    const url = (r: unknown) => (r instanceof UrlTree ? router.serializeUrl(r) : r);
    return {
      auth: () => url(TestBed.runInInjectionContext(() => authGuard(ruta, estado))),
      admin: () => url(TestBed.runInInjectionContext(() => adminGuard(ruta, estado))),
      invitado: () => url(TestBed.runInInjectionContext(() => invitadoGuard(ruta, estado))),
    };
  }

  it('sin sesion: manda al login y deja entrar a las paginas de invitado', () => {
    const g = con(null);
    expect(g.auth()).toBe('/login?volver=%2Fperfil');
    expect(g.admin()).toBe('/login');
    expect(g.invitado()).toBeTrue();
  });

  it('USUARIO: entra a paginas privadas pero no a administracion', () => {
    const g = con(JUAN);
    expect(g.auth()).toBeTrue();
    expect(g.admin()).toBe('/');
    expect(g.invitado()).toBe('/');
  });

  it('ADMIN: entra a administracion', () => {
    expect(con(ADMIN).admin()).toBeTrue();
  });
});
