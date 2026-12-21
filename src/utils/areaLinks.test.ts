import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSavedLink,
  filterSavedLinks,
  formatAreaLabel,
  groupLinksByArea,
  normalizeSafeUrl,
  validateSavedLinkInput,
} from './areaLinks';

test('normalizeSafeUrl accepts valid http/https and prepends https cleanly', () => {
  const bare = normalizeSafeUrl('idealista.pt/en/comprar-casas/lisboa/');
  assert.equal(bare.ok, true);
  if (bare.ok) {
    assert.equal(bare.url, 'https://idealista.pt/en/comprar-casas/lisboa/');
    assert.equal(bare.hostname, 'idealista.pt');
  }

  const full = normalizeSafeUrl('https://www.rightmove.co.uk/property-for-sale/London.html');
  assert.equal(full.ok, true);
  if (full.ok) {
    assert.equal(full.hostname, 'rightmove.co.uk');
  }
});

test('normalizeSafeUrl rejects unsafe protocols and malformed URLs', () => {
  assert.equal(normalizeSafeUrl('javascript:alert(1)').ok, false);
  assert.equal(normalizeSafeUrl('data:text/html,hi').ok, false);
  assert.equal(normalizeSafeUrl('not a domain').ok, false);
  assert.equal(normalizeSafeUrl('').ok, false);
});

test('validateSavedLinkInput enforces title, safe URL, and area or city', () => {
  const missingTitle = validateSavedLinkInput({
    title: '',
    url: 'https://idealista.pt',
    purpose: 'buy',
    area: 'Alfama',
    city: 'Lisbon',
    country: 'Portugal',
  });
  assert.equal(missingTitle.valid, false);

  const missingLocation = validateSavedLinkInput({
    title: 'Idealista',
    url: 'https://idealista.pt',
    purpose: 'buy',
    area: '',
    city: '',
    country: 'Portugal',
  });
  assert.equal(missingLocation.valid, false);

  const valid = validateSavedLinkInput({
    title: 'Idealista Alfama Buy',
    url: 'idealista.pt/en/comprar-casas/lisboa/alfama/',
    purpose: 'buy',
    area: 'Alfama',
    city: 'Lisbon',
    country: 'Portugal',
  });
  assert.equal(valid.valid, true);
});

test('filterSavedLinks and groupLinksByArea organize manually added links cleanly', () => {
  const a = buildSavedLink(
    {
      title: 'Idealista Buy',
      url: 'https://idealista.pt',
      purpose: 'buy',
      area: 'Alfama',
      city: 'Lisbon',
      country: 'Portugal',
    },
    'https://idealista.pt',
    'idealista.pt',
    '2026-01-01T00:00:00.000Z',
    '1'
  );
  const b = buildSavedLink(
    {
      title: 'Rightmove Rent',
      url: 'https://rightmove.co.uk',
      purpose: 'rent',
      area: 'Camden',
      city: 'London',
      country: 'UK',
    },
    'https://rightmove.co.uk',
    'rightmove.co.uk',
    '2026-01-02T00:00:00.000Z',
    '2'
  );

  assert.equal(formatAreaLabel('Alfama', 'Lisbon', 'Portugal'), 'Alfama, Lisbon, Portugal');
  assert.equal(filterSavedLinks([a, b], '', 'buy').length, 1);
  assert.equal(filterSavedLinks([a, b], 'camden', 'all').length, 1);
  assert.equal(groupLinksByArea([a, b]).length, 2);
});

test('validateSavedLinkInput enforces Firestore blueprint length limits', () => {
  const longTitle = validateSavedLinkInput({
    title: 'A'.repeat(141),
    url: 'https://idealista.pt',
    purpose: 'buy',
    area: 'Alfama',
    city: 'Lisbon',
    country: 'Portugal',
  });
  assert.equal(longTitle.valid, false);

  const longNote = validateSavedLinkInput({
    title: 'Valid title',
    url: 'https://idealista.pt',
    purpose: 'buy',
    area: 'Alfama',
    city: 'Lisbon',
    country: 'Portugal',
    note: 'N'.repeat(281),
  });
  assert.equal(longNote.valid, false);
});
