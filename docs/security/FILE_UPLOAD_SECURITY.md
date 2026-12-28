# Files people send

`backend/src/modules/uploads` is the only way in: `acceptFile(kind, field)` and `acceptFiles(kind, field, max)`.

| Kind | Used for | Accepted | Largest file |
|---|---|---|---|
| `photo` | Listings, avatars, chat, logos, advertising | JPEG, PNG, GIF, WebP, AVIF, TIFF | 5 MB |
| `content` | Articles, destinations, cities (staff) | the same | 10 MB |
| `aiPhoto` | Photos for the AI features | the same | 10 MB |
| `panorama` | 360° rooms of a residence apartment | JPEG, PNG, WebP | 25 MB |
| `residence` | Covers, plans, scenes, gallery | JPEG, PNG, WebP, AVIF | 10 MB |
| `document` | Licences and certificates | the same as `photo`, and PDF | 10 MB |

## The checks

1. Uploads per hour and per day for the account.
2. Number and size of files while reading. Nothing is written to the server's disk.
3. The announced type, then the real one from the first bytes. Name and ending prove nothing.
4. A PDF with scripts, programs or files inside is refused, as far as it can be read without unpacking.
5. A virus scanner, once one is connected.
6. Photos are drawn anew by `sharp`: new file, new name, no metadata (position, camera), limited dimensions.

A refusal is `400` with a `code` and is recorded as `upload.rejected`.

**SVG and HTML are never accepted**: both can carry scripts. Floor plans are drawn as WebP and JPEG in large sizes
([MEDIA_STORAGE.md](../MEDIA_STORAGE.md)).

## Where files live

- Public photos: the bucket `R2_BUCKET`, shown through `R2_PUBLIC_URL`.
- Licences, certificates, invoices: `R2_PRIVATE_BUCKET`, **without** a public address. The page links to
  `/api/files/open/…`, which checks the owner and leads to a link valid for one hour. PDFs are downloaded, not shown.
- Without `R2_PRIVATE_BUCKET` documents cannot be kept private: set it before accepting any.
- Photos of drafts nobody published are cleaned up after two days (`cleanupOrphanedTempImages`).

## Pictures from other sites

Feeds and the image proxy fetch through one guard: `https`/`http` only, public addresses only (checked after every
redirect), pictures only, limited size and time.

## Tables

- Import: columns are read by name, every row is checked like a typed listing, wrong rows are reported.
- Export: cells that start with `=`, `+`, `-`, `@` are made harmless (`shared/csv`).

## Connecting a scanner

`setUploadScanner(async (file, { kind, type }) => ({ clean: true }))` at startup. Once connected, a file the scanner
cannot check within 20 seconds is refused (503). None is connected today.
