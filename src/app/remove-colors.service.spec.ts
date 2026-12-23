import {RemoveColorsService} from './remove-colors.service';

describe('RemoveColorsService', () => {
  const service = new RemoveColorsService();

  it('preserves empty and missing topics', () => {
    expect(service.transform('')).toBe('');
    expect(service.transform(null)).toBeNull();
  });

  it('strips foreground and background colors without consuming extra digits', () => {
    expect(service.transform('\x0304,12topic\x03')).toBe('topic');
    expect(service.transform('\x03123')).toBe('3');
    expect(service.transform('\x034,123')).toBe('3');
  });

  it('preserves spaces and punctuation adjacent to color controls', () => {
    expect(service.transform('a\x03 123')).toBe('a 123');
    expect(service.transform('\x034, text')).toBe(', text');
    expect(service.transform('\x03,12')).toBe(',12');
  });

  it('strips formatting controls while retaining hidden text behavior', () => {
    expect(service.transform('\x02bold\x0f \x1dunder\x1f')).toBe('bold under');
    expect(service.transform('a\x08hidden\x08b\x08hidden')).toBe('ab');
  });

  it('leaves ordinary topic text untouched', () => {
    expect(service.transform('Café, numbers 123, <text> & #channel')).toBe('Café, numbers 123, <text> & #channel');
  });
});
