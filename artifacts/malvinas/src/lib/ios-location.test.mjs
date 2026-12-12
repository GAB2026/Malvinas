import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

// Contract tests with a fake native boundary; these do NOT validate Swift.
const asModule = source => `data:text/javascript;base64,${Buffer.from(ts.transpileModule(
  source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } },
).outputText).toString('base64')}`;
const dependency = name => asModule(readFileSync(new URL(`./${name}.ts`, import.meta.url), 'utf8'));
const source = readFileSync(new URL('./ios-location.ts', import.meta.url), 'utf8')
  .replace("import { registerPlugin } from '@capacitor/core';",
    "const registerPlugin = () => globalThis[Symbol.for('malvinas.ios.test.native')];")
  .replace("'./location-label'", JSON.stringify(dependency('location-label')))
  .replace("'./ip-location'", JSON.stringify(dependency('ip-location')));
let instance = 0;
const load = () => import(`${asModule(source)}#${instance++}`);
const native = {};
globalThis[Symbol.for('malvinas.ios.test.native')] = native;

test('Apple results cross the JS boundary without invented administrative levels', async () => {
  const mod = await load();
  native.reverse = async options => {
    assert.deepEqual(options, { lat: -34, lon: -58 });
    return {
      lat: -34, lon: -58,
      address: {
        town: 'City Bell', city: 'La Plata', county: 'La Plata',
        state: 'Buenos Aires', country: 'Argentina', country_code: 'ar',
      },
    };
  };
  assert.equal(await mod.reverseOnIOS(-34, -58), 'City Bell, La Plata, Buenos Aires, Argentina');
  native.search = async ({ query }) => {
    assert.equal(query, 'City Bell');
    return { lat: -34, lon: -58, address: { city: 'City Bell', country: 'Argentina' } };
  };
  assert.deepEqual(await mod.searchOnIOS('City Bell'), {
    lat: -34, lon: -58, displayName: 'City Bell, Argentina',
  });
});

test('failed reverse lookup keeps coordinates usable; search preserves native error codes', async () => {
  const mod = await load();
  for (const code of ['not-found', 'timeout', 'busy', 'inactive', 'geocode-failed']) {
    const error = Object.assign(new Error('Native failure'), { code });
    native.reverse = async () => { throw error; };
    native.search = async () => { throw error; };
    assert.equal(await mod.reverseOnIOS(-34, -58), null);
    await assert.rejects(mod.searchOnIOS('Example'), e => e === error && e.code === code);
  }
});

test('native errors give actionable messages rather than blaming the network for every failure', async () => {
  const { iosSearchError } = await load();
  for (const [code, text] of [
    ['not-found', 'No se encontró'], ['busy', 'Esperá un momento'],
    ['timeout', 'coordenadas'], ['inactive', 'Volvé a la app'], ['invalid-query', '300'],
  ]) assert.ok(iosSearchError({ code }).includes(text));
  assert.ok(iosSearchError(new Error('network')).includes('conexión'));
});

test('concurrent IP fallbacks share one request and session cache, without credentials', async t => {
  const mod = await load();
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls++;
    assert.equal(url, 'https://get.geojs.io/v1/ip/geo.json');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.cache, 'no-store');
    assert.equal(options.referrerPolicy, 'no-referrer');
    return { ok: true, json: async () => ({
      latitude: '-34', longitude: '-58', city: 'Buenos Aires', country_code: 'AR',
      country: 'Argentina', ip: '192.0.2.1',
    }) };
  });
  const [a, b] = await Promise.all([mod.ipOnIOS(), mod.ipOnIOS()]);
  assert.equal(a, b);
  assert.equal(await mod.ipOnIOS(), a);
  assert.equal(calls, 1);
  assert.ok(!('ip' in a));
});

test('IP outages fail explicitly and can be retried instead of caching a failure', async t => {
  const mod = await load();
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls++;
    return calls === 1 ? { ok: false } : {
      ok: true, json: async () => ({ latitude: '0', longitude: '0' }),
    };
  });
  await assert.rejects(mod.ipOnIOS(), /ip-api-failed/);
  assert.equal((await mod.ipOnIOS()).lat, 0);
  assert.equal(calls, 2);
});

test('an unusable IP response never produces a fabricated location', async t => {
  const mod = await load();
  t.mock.method(globalThis, 'fetch', async () => ({
    ok: true, json: async () => ({ latitude: '', longitude: '' }),
  }));
  await assert.rejects(mod.ipOnIOS(), /ip-api-no-coords/);
});
