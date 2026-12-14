import { HttpErrorResponse } from '@angular/common/http';

import { iconoCategoria } from '../models/foro.models';
import { mensajeError } from './api-error';

describe('mensajeError e iconoCategoria', () => {
  it('sin conexion indica que los microservicios no responden', () => {
    expect(mensajeError(new HttpErrorResponse({ status: 0 }))).toContain('No se pudo conectar');
  });

  it('usa los detalles de validacion o el mensaje del microservicio', () => {
    const validacion = new HttpErrorResponse({ status: 400, error: { mensaje: 'Datos invalidos', detalles: { email: 'Email invalido' } } });
    expect(mensajeError(validacion)).toBe('Email invalido');
    const conflicto = new HttpErrorResponse({ status: 409, error: { mensaje: 'El username ya esta registrado' } });
    expect(mensajeError(conflicto)).toBe('El username ya esta registrado');
    const vacio = new HttpErrorResponse({ status: 500, error: { mensaje: 'Interno', detalles: {} } });
    expect(mensajeError(vacio)).toBe('Interno');
    expect(mensajeError(new HttpErrorResponse({ status: 503 }))).toBe('Error 503 en la solicitud');
  });

  it('acepta errores comunes y valores desconocidos', () => {
    expect(mensajeError(new Error('Fallo local'))).toBe('Fallo local');
    expect(mensajeError('raro')).toBe('Ocurrio un error inesperado');
  });

  it('asigna un icono segun el nombre de la categoria', () => {
    expect(iconoCategoria('Música')).toBe('bi-music-note-beamed');
    expect(iconoCategoria(' Cine y Series ')).toBe('bi-film');
    expect(iconoCategoria('Otra cosa')).toBe('bi-chat-square-text');
  });
});
