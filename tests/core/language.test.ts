import { describe, expect, it } from 'vitest';
import { pickLanguage } from '@/core/language';

const supported = ['es', 'en', 'fr', 'zh', 'hi'];

describe('pickLanguage', () => {
  it('takes the first supported preference, by primary subtag', () => {
    expect(pickLanguage(['fr-CA', 'en'], supported, 'es')).toBe('fr');
    expect(pickLanguage(['zh-Hans-CN'], supported, 'es')).toBe('zh');
    expect(pickLanguage(['de', 'EN-us'], supported, 'es')).toBe('en');
  });

  it('falls back when nothing matches', () => {
    expect(pickLanguage(['de', 'ja'], supported, 'es')).toBe('es');
    expect(pickLanguage([], supported, 'es')).toBe('es');
  });
});
