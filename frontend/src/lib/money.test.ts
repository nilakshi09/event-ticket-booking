import { describe, expect, it } from 'vitest';
import { formatPrice, paiseToRupeesInput, rupeesToPaise } from './money';

describe('rupeesToPaise', () => {
  it.each([
    ['499', 49900],
    ['499.5', 49950],
    ['499.50', 49950],
    ['0', 0],
    ['0.99', 99],
    ['1500.05', 150005],
    ['  250 ', 25000],
  ])('converts "%s" rupees to %i paise', (input, expected) => {
    expect(rupeesToPaise(input)).toBe(expected);
  });

  it('avoids floating-point errors that Math.round(x * 100) can hit', () => {
    // 1.005 * 100 = 100.49999999999999 in floating point
    expect(rupeesToPaise('1.01')).toBe(101);
    expect(rupeesToPaise('19.99')).toBe(1999);
    expect(rupeesToPaise('4.35')).toBe(435);
  });

  it.each(['', 'abc', '-5', '1.234', '1,499', '12.', '.5', '1e3'])(
    'returns null for "%s", which is not a valid rupee amount',
    (input) => {
      expect(rupeesToPaise(input)).toBeNull();
    },
  );
});

describe('paiseToRupeesInput', () => {
  it.each([
    [49900, '499.00'],
    [49950, '499.50'],
    [99, '0.99'],
    [0, '0.00'],
  ])('turns %i paise into "%s" for a form field', (paise, expected) => {
    expect(paiseToRupeesInput(paise)).toBe(expected);
  });
});

describe('formatPrice', () => {
  it('formats paise as rupees with Indian digit grouping', () => {
    expect(formatPrice(49900)).toBe('₹499.00');
    expect(formatPrice(15000000)).toBe('₹1,50,000.00');
  });

  it('shows free events as "Free"', () => {
    expect(formatPrice(0)).toBe('Free');
  });
});
