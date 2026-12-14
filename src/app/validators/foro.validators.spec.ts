import { FormControl, FormGroup } from '@angular/forms';

import { camposIguales, passwordSegura, sinEspaciosVacios, soloLetras } from './foro.validators';

describe('Validadores del foro', () => {
  const errores = (valor: string | null) => passwordSegura(new FormControl(valor));

  it('acepta una contraseña que cumple las 6 reglas y deja el vacio a Validators.required', () => {
    expect(errores('Segura#2026')).toBeNull();
    expect(errores('')).toBeNull();
    expect(errores(null)).toBeNull();
  });

  it('detecta cada regla de contraseña incumplida', () => {
    expect(errores('Ab1#')?.['largoMinimo']).toBeTrue();
    expect(errores('Abcdefghijk1#lmnopqrstu')?.['largoMaximo']).toBeTrue();
    expect(errores('segura#2026')?.['mayuscula']).toBeTrue();
    expect(errores('SEGURA#2026')?.['minuscula']).toBeTrue();
    expect(errores('Segura#abc')?.['numero']).toBeTrue();
    expect(errores('Segura2026')?.['especial']).toBeTrue();
    expect(errores('Segura #2026')?.['espacios']).toBeTrue();
  });

  it('la confirmacion debe coincidir', () => {
    const grupo = (a: string, b: string) =>
      new FormGroup({ a: new FormControl(a), b: new FormControl(b) }, { validators: camposIguales('a', 'b') });
    expect(grupo('Segura#2026', 'Otra#2026').hasError('noCoinciden')).toBeTrue();
    expect(grupo('Segura#2026', 'Segura#2026').hasError('noCoinciden')).toBeFalse();
    expect(grupo('Segura#2026', '').hasError('noCoinciden')).toBeFalse();
  });

  it('rechaza textos con solo espacios', () => {
    expect(sinEspaciosVacios(new FormControl('   '))).toEqual({ soloEspacios: true });
    expect(sinEspaciosVacios(new FormControl('Hola'))).toBeNull();
    expect(sinEspaciosVacios(new FormControl(''))).toBeNull();
    expect(sinEspaciosVacios(new FormControl(5))).toBeNull();
  });

  it('los nombres solo aceptan letras y espacios', () => {
    expect(soloLetras(new FormControl('María José'))).toBeNull();
    expect(soloLetras(new FormControl('Juan123'))).toEqual({ soloLetras: true });
    expect(soloLetras(new FormControl(null))).toBeNull();
  });
});
