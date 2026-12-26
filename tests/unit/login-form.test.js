'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createLoginForm } = require('../../skills/remote-focus/assets/login-form.js');
const { FakeDocument } = require('../helpers/fake-dom.js');

function setup(overrides) {
  const doc = new FakeDocument();
  const el = () => doc.createElement('input');
  const f = {
    doc,
    emailBox: el(), email: el(), passwordBox: el(), password: el(), button: el(),
    submitted: [], errors: [],
  };
  f.email.value = '';
  f.password.value = '';
  f.form = createLoginForm(Object.assign({
    document: doc,
    fields: [
      { name: 'email', box: f.emailBox, input: f.email, validate: (v) => (v.indexOf('@') > 0 ? null : 'Enter an email address') },
      { name: 'password', box: f.passwordBox, input: f.password, validate: (v) => (v ? null : 'Enter your password') },
    ],
    submitButton: f.button,
    onSubmit: (values, done) => { f.submitted.push(values); f.done = done; },
    onError: (errors) => f.errors.push(errors),
  }, overrides));
  return f;
}

test('focusing a field box does not open the keyboard; pressing enter does', () => {
  const f = setup();
  f.form.focusFirst();
  assert.equal(f.doc.activeElement, f.emailBox);
  f.form.handleAction('enter');
  assert.equal(f.doc.activeElement, f.email);
  assert.equal(f.form.isEditing(), true);
});

test('IME done closes the keyboard and moves to the next field box', () => {
  const f = setup();
  f.form.focusFirst();
  f.form.handleAction('enter');
  f.form.handleAction('ime-done');
  assert.equal(f.doc.activeElement, f.passwordBox);
  assert.equal(f.form.isEditing(), false);
});

test('IME cancel closes the keyboard and stays on the same field', () => {
  const f = setup();
  f.form.focusFirst();
  f.form.handleAction('enter');
  f.form.handleAction('ime-cancel');
  assert.equal(f.doc.activeElement, f.emailBox);
});

test('enter inside an input acts like done, which is what the webOS keyboard sends', () => {
  const f = setup();
  f.form.focusFirst();
  f.form.handleAction('enter');
  f.form.handleAction('enter');
  assert.equal(f.doc.activeElement, f.passwordBox);
});

test('back while editing closes the keyboard instead of leaving the page', () => {
  const f = setup();
  f.form.focusFirst();
  f.form.handleAction('enter');
  assert.equal(f.form.handleAction('back'), true);
  assert.equal(f.doc.activeElement, f.emailBox);
  assert.equal(f.form.handleAction('back'), false);
});

test('while editing, every other key belongs to the input, so the app must not use it', () => {
  const f = setup();
  f.form.focusFirst();
  f.form.handleAction('enter');
  // '2' is also the key of "@" on a hardware keyboard. An app that changes channels with digits would swallow both.
  for (const action of ['left', 'right', 'up', 'down', '2', 'playpause', 'red']) assert.equal(f.form.handleAction(action), true, action);
  assert.equal(f.doc.activeElement, f.email, 'the caret stays in the input');
  assert.equal(f.form.isEditing(), true);
});

test('submit with invalid values reports errors, focuses the first bad field and sends nothing', () => {
  const f = setup();
  f.password.value = 'secret';
  f.form.submit();
  assert.deepEqual(f.submitted, []);
  assert.deepEqual(f.errors, [{ email: 'Enter an email address' }]);
  assert.equal(f.doc.activeElement, f.emailBox);
});

test('pressing submit repeatedly sends one request until it finishes', () => {
  const f = setup();
  f.email.value = 'viewer@example.com';
  f.password.value = 'secret';
  f.form.submit();
  f.form.submit();
  assert.equal(f.submitted.length, 1);
  f.done({ email: 'Unknown account' });
  assert.deepEqual(f.errors, [{ email: 'Unknown account' }]);
  f.form.submit();
  assert.equal(f.submitted.length, 2);
});

test('a successful submit clears the password input', () => {
  const f = setup();
  f.email.value = 'viewer@example.com';
  f.password.value = 'secret';
  f.form.submit();
  f.done(null);
  assert.equal(f.password.value, '');
  assert.equal(f.email.value, 'viewer@example.com');
});

test('clicking a box with the Magic Remote opens the keyboard for that field', () => {
  const f = setup();
  f.form.focusFirst();
  f.passwordBox.emit('click');
  assert.equal(f.doc.activeElement, f.password);
});

test('destroy removes the listeners the form added', () => {
  const f = setup();
  f.form.destroy();
  assert.equal(f.passwordBox.listenerCount(), 0);
  assert.equal(f.email.listenerCount(), 0);
});
