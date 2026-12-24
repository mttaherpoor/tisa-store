# Public site settings

The `pages` app owns the public presentation configuration. In Django admin,
create the single **تنظیمات سایت** entry with a staff account granted the
appropriate pages permissions. Until an entry exists, the API returns defaults
without inserting anything. There is also an explicit `SiteSettings.initialize()`
method for controlled application initialization; ordinary reads never call it.
The database constrains the primary key to 1. Admin deletion is disabled.

Edit social links and footer groups on the settings page. Edit a footer group to
manage its links. Hero slides, banners, and homepage section ordering have their
own admin lists. The first active hero by order is displayed. Banners appear at
or after their start and before their end. Blank dates have no boundary. The
public response includes at most 30 social links, 20 footer groups with 30 links
each, and 30 banners, all in order. URLs must be root-relative or HTTP(S). Images
are validated and converted to WebP; SVG is not accepted. Existing media files
are not removed when images are replaced.

If no section records exist, the original three homepage collections remain.
Once any section record exists, create records for each desired collection;
only active records are shown, in order. Disabling the featured products flag
also hides the courses collection. Social links fall back to the existing links
when none are active; use the social flag to hide them. There is no newsletter
subscription feature or generic business-logic feature flag.

`GET /api/v1/site-settings/` is anonymous and read-only. Responses use `no-store`;
there is no server-side configuration cache, avoiding cross-worker invalidation
and scheduled-banner staleness. The browser shares one React Query entry and
considers it fresh for 60 seconds. Settings changes show on the next page load
or subsequent refetch, without a frontend rebuild.

## Homepage metadata and proposed proxy routing

Django serves `/` with the current title, description, robots, Open Graph image,
favicon and canonical URL in the initial HTML, without JavaScript, and sends
`Cache-Control: no-store`. Per-object metadata and canonical URLs remain intact.

[The review-only Caddy proposal](../../deploy/proposals/Caddyfile.site-settings.example)
proxies `/` to Django instead of serving a prebuilt homepage. It sends both
`/media/site-settings` and `/media/private-site-settings` prefixes to Django
before the general media file server. Django serves a referenced branding image
or an eligible published hero/banner image; unknown and malformed paths are
rejected. If a single filename is referenced by both public branding and an
unpublished hero/banner, the image fails closed until an administrator gives
the contents separate files. The proposal retains the existing static asset and
other media routes. It is not the active Caddy configuration and must be adapted
and validated by an operator before any future release.

An isolated integration test can exercise this exact proposal with a local
Caddy executable using `TISA_TEST_CADDY=/path/to/caddy` and the Django test
runner. It creates temporary files and binds only random localhost ports. The
existing production proxy and volumes are not involved.

## Private hero and banner images

New hero and banner images are stored outside public media and served through
`/site-content/private/...` only while the matching content is public. Each
request checks the active flag, site display flag and (for banners) publication
window. Staff with permission to view or change the corresponding content can
preview it. Successful and denied responses are not cacheable. The proposed
proxy also protects legacy `/media/site-settings/...` URLs at the site origin.
Branding remains public while it is referenced and is not shared with unpublished
content. Check the existing public media Content-Disposition and upload-size
limits in staging.

In production the default private root is `site-content` beneath the existing
`PROTECTED_VIDEO_ROOT` (the Compose production setup mounts a protected volume
there). It must be writable by the application, shared by every backend worker,
and never served by a static server. The storage refuses a root inside the
configured public media or static roots. Development defaults to a per-user
temporary directory outside the image build context; its location must be made
persistent separately if needed. Tests override `SITE_CONTENT_PRIVATE_ROOT` with
a separate temporary directory. No production volume or setting is changed here.

## Legacy image transfer and cutover

The management command below inventories referenced legacy hero/banner images.
Its default mode is a read-only audit; `--apply` is an explicit opt-in to copy.
The command uses the configured default storage API for the source, copies to
the private root, verifies source stability and SHA-256 and size before and
after the copy, uses an atomic no-overwrite link, and verifies the destination.
Existing matching private files are skipped, mismatches and shared branding are
rejected, and a 50 MiB per-image limit fails closed. It never changes database
records or deletes public originals. If interrupted after some copies, rerun it;
completed copies are checked again. It reports counts rather than image URLs.

```sh
python manage.py copy_legacy_site_images
python manage.py copy_legacy_site_images --apply
python manage.py copy_legacy_site_images
```

A safe future release must back up and restore-test the database, public media
and protected volume; stop legacy writers during the snapshot and cutover; run
and review the audit; perform the copy; and repeat the audit until it reports no
remaining copies. Validate the proposed proxy and all supported hostnames in
staging before switching traffic. Apply the guarded routes only after every
backend can serve them; if a rolling release cannot guarantee that, temporarily
block the affected paths while switching. Check no-JavaScript HTML, active and
inactive images, branding, encoded URLs and ordinary media after cutover.

**The proposal guards only traffic through the reviewed proxy.** An old public
file remains accessible if the same storage is exposed through another proxy,
CDN, public S3 endpoint or an alternate origin. Inventory and separately disable
or restrict every such direct path, and purge any caches populated before the
cutover, before declaring the transfer complete. A local backup or offline copy
must remain available. No original is automatically deleted; removing a public
copy later requires a separately reviewed maintenance procedure. Returning to
the old unguarded proxy while public originals remain would expose them again.
No production copy, proxy change, cache purge or deletion is performed here.

## Migration and release

Migration `pages.0002` adds the settings tables and constraints. Migration
`pages.0003` changes Django's field state only; it performs no database DDL and
moves or deletes no files. Before deployment, back up the database and public
media, validate both migrations and private-root permissions in staging, and
build/publish the frontend through the existing release process. Rolling back
`pages.0003` changes the field storage back but does not move new private files;
plan a controlled file copy before rolling it back. Rolling back `pages.0002`
drops the new settings tables and loses their data. No production migration,
proxy change, or file operation is performed by these instructions.
