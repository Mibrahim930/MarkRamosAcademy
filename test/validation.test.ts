// Booking form validation (src/server/validation.ts).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parseBookingInput } from '../src/server/validation';

const valid = {
  who: 'adult',
  firstName: 'Ana',
  lastName: 'Silva',
  email: 'ana@example.com',
  phone: '(201) 555-0123',
  experience: 'none',
  classDate: '2026-12-21',
  classStart: '18:30',
  className: 'No-Gi (All Levels)',
};

const fieldsOf = (raw: unknown) => {
  const r = parseBookingInput(raw);
  assert.equal(r.ok, false, 'expected a validation failure');
  return r.ok ? {} : r.fields;
};

describe('parseBookingInput', () => {
  test('accepts a well-formed adult booking and trims it', () => {
    const r = parseBookingInput({ ...valid, firstName: '  Ana ', email: ' ana@example.com ' });
    assert.ok(r.ok);
    assert.equal(r.data.firstName, 'Ana');
    assert.equal(r.data.email, 'ana@example.com');
    assert.equal(r.data.childName, null);
    assert.equal(r.data.childAge, null);
  });

  test('who must be adult, child or both', () => {
    assert.ok('who' in fieldsOf({ ...valid, who: 'parent' }));
    assert.ok('who' in fieldsOf({ ...valid, who: undefined }));
  });

  test('names: required, not too long, no links or line breaks', () => {
    assert.ok('firstName' in fieldsOf({ ...valid, firstName: '   ' }));
    assert.ok('lastName' in fieldsOf({ ...valid, lastName: 'x'.repeat(61) }));
    assert.ok('firstName' in fieldsOf({ ...valid, firstName: 'www.spam.example' }));
    assert.ok('firstName' in fieldsOf({ ...valid, firstName: 'a@b.c' }));
    assert.ok('lastName' in fieldsOf({ ...valid, lastName: 'Silva\nBcc: x' }));
    assert.ok(parseBookingInput({ ...valid, lastName: "O'Brien-Núñez" }).ok);
  });

  test('email must look like an address', () => {
    assert.ok('email' in fieldsOf({ ...valid, email: 'ana' }));
    assert.ok('email' in fieldsOf({ ...valid, email: '' }));
    assert.ok('email' in fieldsOf({ ...valid, email: `${'a'.repeat(250)}@example.com` }));
  });

  test('phone: digits and ( ) - + spaces, 10 to 15 digits', () => {
    assert.ok(parseBookingInput({ ...valid, phone: '+44 20 7946 0958' }).ok);
    assert.ok('phone' in fieldsOf({ ...valid, phone: '555-0123' }));
    assert.ok('phone' in fieldsOf({ ...valid, phone: '201 555 0123 ext 4' }));
    assert.ok('phone' in fieldsOf({ ...valid, phone: '1234567890123456' }));
  });

  test("a child's name and age are needed when a child trains", () => {
    const fields = fieldsOf({ ...valid, who: 'child' });
    assert.ok('childName' in fields && 'childAge' in fields);
    assert.ok('childAge' in fieldsOf({ ...valid, who: 'both', childName: 'Sam', childAge: 40 }));
    const r = parseBookingInput({ ...valid, who: 'both', childName: 'Sam', childAge: '8' });
    assert.ok(r.ok);
    assert.equal(r.data.childAge, 8);
  });

  test('a missing class is reported on the "slot" field', () => {
    assert.ok('slot' in fieldsOf({ ...valid, classDate: '' }));
  });

  test('an unknown experience falls back to none', () => {
    const r = parseBookingInput({ ...valid, experience: 'black belt' });
    assert.ok(r.ok);
    assert.equal(r.data.experience, 'none');
  });

  test('reports every bad field at once', () => {
    const fields = fieldsOf({ who: 'adult' });
    for (const key of ['firstName', 'lastName', 'email', 'phone', 'slot']) assert.ok(key in fields, key);
  });
});
