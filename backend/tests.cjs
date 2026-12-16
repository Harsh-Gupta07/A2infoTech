const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const test = require('node:test');
const source = fs.readFileSync(path.join(__dirname, 'Code.gs'), 'utf8');

function environment({ failMail = false } = {}) {
  const rows = [];
  const emails = [];
  const cache = new Map();
  const sheet = {
    getLastRow: () => rows.length,
    appendRow: values => rows.push(values),
    getRange: (row, column) => ({
      setValue: value => { rows[row - 1][column - 1] = value; },
    }),
  };
  const context = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'example-id' }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: () => sheet, insertSheet: () => sheet }), flush() {} },
    MailApp: { getRemainingDailyQuota: () => 100, sendEmail: message => {
      if (failMail) throw Error('Mail service unavailable');
      emails.push(message);
    } },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: value => ({ setMimeType: () => JSON.parse(value) }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: key => cache.get(key), put: (key, value) => cache.set(key, value) }) },
    console,
  };
  vm.runInNewContext(source, context);
  const submit = (overrides = {}) => {
    const parameter = { name: 'Alex', email: 'alex@example.com', service: 'Website Development', phone: '', message: 'Please contact me about a project.', website: '', ...overrides };
    const contents = new URLSearchParams(parameter).toString();
    return context.doPost({ parameter, postData: { contents, length: contents.length }, contentLength: contents.length });
  };
  return { rows, emails, submit };
}

test('valid enquiry is saved and routed to the fixed recipient', () => {
  const app = environment();
  assert.equal(app.submit({ name: '=unsafe' }).ok, true);
  assert.equal(app.emails.length, 1);
  assert.equal(app.rows.at(-1)[6], 'Sent');
  assert.equal(app.emails[0].to, 'scabhopal98@gmail.com');
  assert.equal(app.emails[0].replyTo, 'alex@example.com');
  assert.ok(app.rows.at(-1).some(value => String(value).includes('unsafe')));
  assert.ok(!app.rows.at(-1).includes('=unsafe'));
});

test('invalid and honeypot submissions have no side effects', () => {
  for (const data of [{ email: 'invalid' }, { name: '' }, { message: 'a'.repeat(3001) }, { website: 'bot' }]) {
    const app = environment();
    app.submit(data);
    assert.equal(app.rows.length, 0);
    assert.equal(app.emails.length, 0);
  }
});

test('a mail failure preserves the saved enquiry', () => {
  const app = environment({ failMail: true });
  const response = app.submit();
  assert.equal(response.ok, true);
  assert.equal(app.emails.length, 0);
  assert.ok(app.rows.at(-1).includes('alex@example.com'));
  assert.equal(app.rows.at(-1)[6], 'Failed');
});

test('draft mode and configured submission states', async () => {
  const script = fs.readFileSync(path.join(__dirname, '../js/enquiry.js'), 'utf8');
  for (const mode of ['draft', 'saved', 'error']) {
    let submit, reset = false;
    const button = {}, status = {}, window = { location: {} };
    const form = {
      dataset: {endpoint: mode === 'draft' ? '' : 'https://example.com/exec'},
      querySelector: selector => selector.startsWith('button') ? button : status,
      addEventListener: (_, handler) => { submit = handler; },
      reset: () => { reset = true; }, reportValidity: () => true
    };
    vm.runInNewContext(script, {
      document: {querySelectorAll: () => [form]}, window, URLSearchParams, AbortSignal,
      FormData: class extends URLSearchParams { constructor() { super({name:'Alex', message:'A&B'}); } },
      fetch: async () => ({ok: true, json: async () => ({ok: mode === 'saved'})})
    });
    await submit({preventDefault() {}});
    assert.equal(reset, mode === 'saved');
    if (mode === 'draft') assert.match(window.location.href, /^mailto:scabhopal98@gmail\.com\?.*A%26B/);
    else assert.equal(button.disabled, false);
    if (mode === 'error') assert.match(status.textContent, /could not confirm/);
  }
});
