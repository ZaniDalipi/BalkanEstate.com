process.env.SKIP_TEST_DB = 'true';
import { execFileSync } from 'child_process';
import { X509Certificate } from 'crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import * as jwt from 'jsonwebtoken';
import { tmpdir } from 'os';
import { join } from 'path';
import { verifyAppleJws } from '../infrastructure/appleJws';

/** A certificate chain like Apple's, made for this run only. */
let dir: string;
const file = (name: string) => join(dir, name);
const openssl = (...args: string[]) => execFileSync('openssl', args, { stdio: 'pipe', cwd: dir });
const makeKey = (name: string) => openssl('ecparam', '-name', 'prime256v1', '-genkey', '-noout', '-out', `${name}.key`);
const makeCertificate = (name: string, issuer: string | null, ca: boolean) => {
  makeKey(name);
  writeFileSync(file(`${name}.ext`), `basicConstraints=critical,CA:${ca ? 'TRUE' : 'FALSE'}\n`);
  openssl('req', '-new', '-key', `${name}.key`, '-subj', `/CN=Test ${name}`, '-out', `${name}.csr`);
  openssl('x509', '-req', '-in', `${name}.csr`, '-days', '30', '-extfile', `${name}.ext`, '-out', `${name}.crt`,
    ...(issuer ? ['-CA', `${issuer}.crt`, '-CAkey', `${issuer}.key`, '-CAcreateserial'] : ['-signkey', `${name}.key`]));
};
const certificate = (name: string) => new X509Certificate(readFileSync(file(`${name}.crt`)));
const sign = (names: string[], key = names[0], payload: object = { transactionId: '1' }) =>
  jwt.sign(payload, readFileSync(file(`${key}.key`)), { algorithm: 'ES256', header: { alg: 'ES256', x5c: names.map((name) => certificate(name).raw.toString('base64')) } as jwt.JwtHeader });

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'apple-chain-'));
  makeCertificate('root', null, true);
  makeCertificate('middle', 'root', true);
  makeCertificate('leaf', 'middle', false);
  makeCertificate('strange', null, true);
  process.env.APP_STORE_ROOT_FINGERPRINT = certificate('root').fingerprint256;
});
afterAll(() => {
  delete process.env.APP_STORE_ROOT_FINGERPRINT;
  rmSync(dir, { recursive: true, force: true });
});

describe('messages signed by Apple', () => {
  it('are read when the chain ends at the known root', () => expect(verifyAppleJws(sign(['leaf', 'middle', 'root']))).toMatchObject({ transactionId: '1' }));

  it('are refused with another root, a broken chain, another key or a changed text', () => {
    const good = sign(['leaf', 'middle', 'root']);
    const [head, , signature] = good.split('.');
    expect(verifyAppleJws(sign(['strange', 'strange', 'strange']))).toBeNull();
    expect(verifyAppleJws(sign(['leaf', 'strange', 'root']))).toBeNull();
    expect(verifyAppleJws(sign(['leaf', 'root']))).toBeNull();
    expect(verifyAppleJws(sign(['leaf', 'middle', 'root'], 'strange'))).toBeNull();
    expect(verifyAppleJws(`${head}.${Buffer.from('{"transactionId":"2"}').toString('base64url')}.${signature}`)).toBeNull();
  });

  it('are refused outside the time of the certificates, and against Apple\'s real root', () => {
    const good = sign(['leaf', 'middle', 'root']);
    expect(verifyAppleJws(good, new Date(Date.now() + 40 * 86_400_000))).toBeNull();
    const ours = process.env.APP_STORE_ROOT_FINGERPRINT;
    delete process.env.APP_STORE_ROOT_FINGERPRINT;
    expect(verifyAppleJws(good)).toBeNull();
    process.env.APP_STORE_ROOT_FINGERPRINT = ours;
  });

  it.each([undefined, 5, '', 'a.b', 'a.b.c', { $ne: null }])('%p is not a message', (value) => expect(verifyAppleJws(value)).toBeNull());
});
