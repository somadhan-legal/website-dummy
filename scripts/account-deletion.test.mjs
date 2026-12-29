import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deletionContact, submitAccountDeletionRequest as submit } from '../lib/accountDeletion.ts';

const form = { fullName: 'Demo User', email: 'demo@example.test', nid: 'never sent' };
test('only a positive receipt confirms a request, with no cookies or extra fields', async () => {
  let options;
  const result = await submit(form, async (_, init) => {
    options = init;
    return Response.json({ id: 'ref', status: 'PENDING' }, { status: 201 });
  });
  assert.equal(result, null);
  assert.equal(options.credentials, 'omit');
  assert.deepEqual(JSON.parse(options.body), { email: form.email });
});
for (const [status, body, expected] of [
  [200, '<html>', 'failed'], [201, 'invalid', 'failed'], [201, '{}', 'failed'],
  [201, '{"id":"ref","status":"REJECTED"}', 'failed'],
  [400, '', 'invalid'], [422, '', 'invalid'], [429, '', 'rate_limited'], [503, '', 'failed'],
]) {
  test(`handles ${status} ${body}`, async () => {
    assert.equal(await submit(form, async () => new Response(body, { status })), expected);
  });
}

test('accepts a single registered contact without identifying profile details', () => {
  assert.deepEqual(deletionContact(' demo@example.test '), { email: form.email });
  assert.deepEqual(deletionContact('০১৭০০-০০০০০০'), { phone: '01700000000' });
  assert.deepEqual(deletionContact('+880 1700 000000'), { phone: '+8801700000000' });
  for (const invalid of ['', 'name', '123', 'a@bad', 'a@b.com 123']) assert.equal(deletionContact(invalid), null);
});
