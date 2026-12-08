# Releasing

Follow this guide to release a new version of Axel. It's for maintainers with write access to the repository. It covers what a release publishes, the setup the release workflow needs and the steps to publish a version. To change the code, follow [`CONTRIBUTING.md`](CONTRIBUTING.md).

To change how this project releases, follow [Change the release process](#change-the-release-process).

## What a release publishes

A version tag is 3 numbers with an optional suffix, such as `1.2.3` or `1.2.3-rc.1`, with no `v`. A version tag starts `Release Node.js`. The workflow checks the tag before it builds anything. It stops when the tag doesn't match the version format, doesn't equal the version in `package.json` or tags a commit that isn't on `main`.

The `Draft release notes` workflow keeps a draft release, with notes for every pull request merged into `main`.

`Release Node.js` publishes these, where `TAG` is the version tag:

- The `@drevops/axel` package on npm, with provenance. jsDelivr serves its `dist/` folder.
- Every bundle in `dist/` as a release asset: 1 per integration and adapter pair, each plain and minified, plus `axel.esm.js`.
- `axel-nodejs-TAG.sha256`, the checksum of every bundle, and `axel-nodejs-TAG.sha256.asc`, its GPG signature.
- `axel-nodejs-TAG.intoto.jsonl`, the build attestation: a signed record of the workflow run that built the bundles, the checksum file and the npm package.
- The Subresource Integrity hash and jsDelivr URL of every bundle, added to the release notes.

[`SECURITY.md`](SECURITY.md) shows how to verify a bundle with these files.

### Release signing

The release workflow signs every release, so anyone can confirm that a bundle comes from this project's maintainers. It writes the checksum of every bundle to the `.sha256` file, then signs that file with the project's GPG key as the `.sha256.asc` file. The public half of the key lives on [keys.openpgp.org](https://keys.openpgp.org) under the project's signing address, and verifiers fetch it from there:

```mermaid
sequenceDiagram
    participant M as Maintainer
    participant K as keys.openpgp.org
    participant W as Release workflow
    participant V as Verifier
    M->>M: Create a key for the signing address
    M->>K: Upload the public key
    K-->>M: Email a confirmation link to the address
    M->>K: Confirm the address
    M->>W: Store the private key and the address as secrets
    W->>W: Write the .sha256 file
    W->>K: Fetch the key confirmed for the address
    W->>W: Stop unless it is the stored private key
    W->>W: Sign the .sha256 file as .sha256.asc
    W->>V: Publish the bundles, .sha256 and .sha256.asc
    V->>K: Fetch the key confirmed for the address
    V->>V: Check the signature, then the checksum
```

keys.openpgp.org publishes an address on a key only after the address owner confirms it from that mailbox. A verifier who fetches the key by the address gets the key the maintainers confirmed. Someone who changes the repository's secrets can't replace that key without access to the mailbox.

The release workflow stops before it publishes anything, npm included, until signing is set up. keys.openpgp.org links each address to 1 key, so give each project its own signing address. Create a dedicated mailbox, or use plus addressing where your mail provider supports it, such as `you+axel@example.com`.

To set up signing:

1. Create a signing key for the address. `gpg` asks for a passphrase and prints the key's fingerprint:

   ```bash
   gpg --quick-generate-key "axel releases <SIGNING_ADDRESS>" ed25519 sign 2y
   ```

2. Upload the public key to keys.openpgp.org:

   ```bash
   gpg --export KEY_FINGERPRINT | curl -T - https://keys.openpgp.org
   ```

3. Open the link that the upload prints, and request verification of the address. Confirm it from the email that keys.openpgp.org sends.
4. Create the `release` environment:

   ```bash
   gh api -X PUT repos/drevops/axel/environments/release
   ```

5. Store the private key, the signing address and the passphrase. The last 2 commands prompt for their values:

   ```bash
   gpg --armor --export-secret-keys KEY_FINGERPRINT | gh secret set GPG_PRIVATE_KEY --env release --repo drevops/axel
   gh secret set RELEASE_GPG_KEY_EMAIL --env release --repo drevops/axel
   gh secret set GPG_PASSPHRASE --env release --repo drevops/axel
   ```

6. In [`SECURITY.md`](SECURITY.md), replace `SIGNING_ADDRESS` with the signing address, so verifiers fetch the key by an address that the secrets can't change.

Replace `SIGNING_ADDRESS` with the project's signing address and `KEY_FINGERPRINT` with the fingerprint from step 1. Export only that key into `GPG_PRIVATE_KEY`, because the workflow stops on a secret that holds more than 1 key.

The key expires after 2 years. Before then, extend it with `gpg --quick-set-expire KEY_FINGERPRINT 2y`, upload it again as in step 2 and store it again as in step 5.

To have a reviewer approve each release before the workflow reads the key, add **Required reviewers** to the `release` environment under **Settings > Environments**. If you limit the environment's deployment branches, allow the version tags.

### npm package

`Release Node.js` publishes through npm [trusted publishing](https://docs.npmjs.com/trusted-publishers), so the repository stores no npm token. npm accepts the workflow on 2 conditions:

- `repository` in `package.json` points to this GitHub repository.
- The package's **Settings** on [npmjs.com](https://www.npmjs.com/package/@drevops/axel) name `release-nodejs.yml` as its trusted publisher, with `release` as the environment and direct publishing through `npm publish` allowed. The environment limits publishing to the `publish` job, so code that runs in the `build` job can't publish to npm.

npm versions are immutable, so a re-run skips the npm step when the version is already on npm. A version with a suffix, such as `1.2.3-rc.1`, goes under the `next` dist-tag. A version lower than the current `latest` goes under the `maintenance` dist-tag, so it can't take `latest` from a newer one.

## Release a version

A release of this project starts on your machine, with `npm version`. Follow 2 rules for every release:

- Release only by pushing the tag. Releases are immutable, and `Release Node.js` stops on a published release, so clicking **Publish release** on the draft leaves the release without its bundles.
- Push 1 version tag at a time. Release runs queue behind each other, and each newly waiting run cancels the run that waited before it.

Before the first release, set up [release signing](#release-signing). To release a version:

1. Optional: On the repository's **Releases** page, open the draft release and edit its notes. The draft's version is Release Drafter's guess, and the tag you push replaces it.
2. On an up-to-date `main` with no uncommitted changes, set the version:

   ```bash
   npm version 1.2.3
   ```

   `npm version` sets the version in `package.json` and `package-lock.json`, commits the change and tags the commit `1.2.3`. The project's `.npmrc` sets the commit message to `Released 1.2.3.` and drops the `v` from the tag.

3. Push the commit and the tag:

   ```bash
   git push origin main --follow-tags
   ```

4. On the **Actions** tab, open the `Release Node.js` run for the tag. Confirm that the run passes, that npm lists the version and that the release carries everything in [What a release publishes](#what-a-release-publishes). Re-run a canceled or failed run from the same tab.

`Release Node.js` renames Release Drafter's draft to the tag and fixes the version in its compare link. When no draft exists, it creates a release with generated notes. A release becomes the latest GitHub release only when no published release has a higher version.

To release a pre-release, set a version with a suffix, such as `npm version 1.2.3-rc.1`. `Release Node.js` publishes it under the `next` npm dist-tag and marks its GitHub release as a pre-release.

## Change the release process

The maintainers decide how this project releases. To change where a release starts or where its assets get built, change `.github/workflows/release-nodejs.yml`.

When the process changes, update this guide in the same pull request as the workflow change. Keep these parts of the guide current:

- Where a release starts, and the commands or buttons that start it
- What the workflow publishes, and where
- The secrets and settings the workflow needs
- The checks that confirm a release worked

The [Scaffold release documentation](https://getscaffold.dev/ci/release) explains the release workflow in depth.
