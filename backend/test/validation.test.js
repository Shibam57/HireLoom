const test = require('node:test');
const assert = require('node:assert/strict');
const V = require('../src/utils/validation');
test('normalizes and validates emails', () => { assert.equal(V.email(' A@EXAMPLE.COM '), 'a@example.com'); assert.throws(() => V.email({ $ne: null })); assert.throws(() => V.email('bad')); });
test('rejects malformed IDs', () => { assert.equal(V.id('0123456789abcdef01234567'), '0123456789abcdef01234567'); for (const x of ['bad', {}, null, 123])
    assert.throws(() => V.id(x)); });
test('skills normalization and deduplication', () => { assert.deepEqual(V.list([' React, C++ ', 'react', 'NODE.js'], { lower: true }), ['react', 'c++', 'node.js']); assert.throws(() => V.list([{}])); });
test('regex escaping handles search and literal technical skills', () => { for (const x of ['C++', 'Node.js', '(a+)+$', '[test]'])
    assert(new RegExp('^' + V.escapeRegex(x) + '$', 'i').test(x)); assert(!new RegExp(V.escapeRegex('.*')).test('anything')); });
test('pagination and sort are bounded', () => { assert.deepEqual(V.pagination({ page: '2', limit: '20' }), { page: 2, limit: 20 }); for (const x of ['0', '-1', '1.5', 'Infinity', 'bad', '101', ['5']])
    assert.throws(() => V.pagination({ limit: x })); assert.throws(() => V.sortBy('$natural', ['createdAt'], '-createdAt')); assert.equal(V.sortBy('-createdAt', ['createdAt']), ' -createdAt'.trim()); });
test('password validation prevents bcrypt truncation', () => { assert.throws(() => V.password('short')); assert.throws(() => V.password('a'.repeat(73))); assert.equal(V.password('Example1!'), 'Example1!'); });
test('JSON arrays reject malformed input and whitelist fields', () => { assert.deepEqual(V.jsonArray('[{"title":" Engineer ","admin":true}]', 'experience', ['title']), [{ title: 'Engineer' }]); assert.throws(() => V.jsonArray('bad', 'experience', ['title'])); assert.throws(() => V.jsonArray([null], 'experience', ['title'])); });
