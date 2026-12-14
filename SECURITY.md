# Security policy

This page explains how to report a security vulnerability in Axel and how to check that a bundle came from this repository.

## Supported versions

Security fixes go into the latest release only. Upgrade to the [latest release](https://github.com/drevops/axel/releases/latest) before you report an issue.

## Report a vulnerability

Report the vulnerability privately: a public issue exposes it before a fix ships. Use 1 of these channels:

- Open a report from the **Security** tab of the repository: click **Report a vulnerability**.
- Email the details to [security@drevops.com](mailto:security@drevops.com).

Include these details in your report:

- The bundle and release you use, such as `axel.gtm.min.js` from `0.1.0`.
- The markup and steps that reproduce the issue.
- What an attacker gains, such as personal data in an event.

A field event that carries what a visitor typed or chose counts as a vulnerability. See [Privacy](README.md#privacy) for what the library promises.

You get a reply within 3 business days. After the report is confirmed, the fix ships in a new release and the report is published as a security advisory that credits you, unless you ask to stay anonymous.

## How releases are signed

Every release attaches the bundles and 3 files that cover them. In each filename, `TAG` is the release's version:

- `axel-nodejs-TAG.sha256` holds the SHA-256 checksum of every bundle.
- `axel-nodejs-TAG.sha256.asc` holds a GPG signature of that checksum file.
- `axel-nodejs-TAG.intoto.jsonl` holds the provenance attestation: a signed record of the workflow run that built the bundles, the checksum file and the npm package.

The notes of each release also list the Subresource Integrity hash of each bundle.

The release workflow signs the checksum file with the maintainers' key. The public half of that key is on [keys.openpgp.org](https://keys.openpgp.org), under the project's signing address `alex+axel@drevops.com`:

```mermaid
sequenceDiagram
    participant M as Maintainers
    participant K as keys.openpgp.org
    participant W as Release workflow
    participant V as You
    M->>K: Upload the public key and confirm the signing address
    W->>K: Fetch the key confirmed for the signing address
    W->>W: Stop unless it is the signing key
    W->>V: Publish the bundles, .sha256 and .sha256.asc
    V->>K: Fetch the key confirmed for the signing address
    V->>V: Check the signature, then the checksum
```

keys.openpgp.org publishes an address on a key only after the address owner confirms it from that mailbox. When you fetch the key by the address, you get the key the maintainers confirmed. A valid signature shows that the maintainers' release workflow signed the checksums. A matching checksum shows that the bundle is the one it signed.

Releases up to `0.4.0` carry no signature. Their checksum and attestation files are `checksums.txt` and `axel.intoto.jsonl`.

## Verify a bundle

To verify a bundle you downloaded, such as `axel.gtm.min.js`:

1. From the release page, download the bundle and `axel-nodejs-TAG.sha256` into the same folder.
2. Check the checksum. `--ignore-missing` skips the bundles you didn't download:

   ```bash
   sha256sum --check --ignore-missing axel-nodejs-TAG.sha256
   ```

   On macOS, run `shasum -a 256 --check --ignore-missing axel-nodejs-TAG.sha256` instead. The command prints `axel.gtm.min.js: OK` for a matching bundle.

3. Download `axel-nodejs-TAG.sha256.asc`. Check the signature against the key that keys.openpgp.org has confirmed for `alex+axel@drevops.com`:

   ```bash
   curl -fsSL https://keys.openpgp.org/vks/v1/by-email/alex%2Baxel%40drevops.com | gpg --dearmor > release-key.gpg
   gpgv --keyring ./release-key.gpg axel-nodejs-TAG.sha256.asc axel-nodejs-TAG.sha256
   ```

   `gpgv` trusts only the key in `release-key.gpg`, so a signature by any other key fails.

4. Check that the release workflow built the bundle, with [GitHub CLI](https://cli.github.com/):

   ```bash
   gh attestation verify axel.gtm.min.js --repo drevops/axel --signer-workflow drevops/axel/.github/workflows/release-nodejs.yml
   ```

   The command checks the attestation through GitHub's attestation API. To check against the release's own file, add `--bundle axel-nodejs-TAG.intoto.jsonl`.

Replace `TAG` with the release's version, such as `0.5.0`.

To verify a bundle from a release up to `0.4.0`, skip step 3 and check the checksum against `checksums.txt`:

```bash
grep ' axel.gtm.min.js$' checksums.txt | sha256sum --check
```

On macOS, replace `sha256sum --check` with `shasum -a 256 --check`.

In step 4 on those releases, pass `--bundle axel.intoto.jsonl` or leave out `--bundle` to use GitHub's attestation API.

The `@drevops/axel` npm package carries npm provenance from the same release workflow. To check the registry signatures and provenance of every installed package, run this command in the project that installs it:

```bash
npm audit signatures
```
