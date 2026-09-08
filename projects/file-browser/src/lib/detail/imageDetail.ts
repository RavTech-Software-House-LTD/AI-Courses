import * as ExifReader from 'exifreader';

import type { DeepDetail } from '../types';

/**
 * AD-9, AD-15, AD-21 — the single deep-detail handler in v1.
 *
 * One `ExifReader.load(file, { expanded: true })` call, on the main thread,
 * produces both the dimensions and the EXIF map. There is no second read of the
 * image: no `createImageBitmap`, no `new Image()`, no object URL, no worker.
 *
 * Framework-free per the `src/lib/` dependency rule, and it never throws: every
 * foreseeable failure resolves to `{ status: 'unreadable' }` (AD-7).
 */

/**
 * AD-15 — the allowlist, in render order. It is the *whole* contract of the
 * `exif` map: nothing outside this list can ever become a member, so a plain
 * PNG's `Bit Depth` / `Interlace` / `Color Components` cannot leak in.
 * Widening the camera data shown is a one-line change here.
 */
const EXIF_ALLOWLIST: readonly string[] = [
  'Make',
  'Model',
  'DateTimeOriginal',
  'GPSLatitude',
  'GPSLongitude',
];

/**
 * The two allowlisted tags whose value is a coordinate, paired with the tag
 * that carries their hemisphere and the letter that makes them negative.
 *
 * The Ref tags are **consulted, never admitted**: they are read for their value
 * and can no more become members of the `exif` map than the `file` / `pngFile`
 * groups AD-21 reads for dimensions. The allowlist above is still the whole
 * contract of what renders, and its order is still the render order.
 */
const GPS_SIGN: Record<string, { refTag: string; negativeRef: string }> = {
  GPSLatitude: { refTag: 'GPSLatitudeRef', negativeRef: 'S' },
  GPSLongitude: { refTag: 'GPSLongitudeRef', negativeRef: 'W' },
};

/** Six decimals is ~0.1 m — finer than any camera records. */
const COORDINATE_DECIMALS = 6;

/**
 * The minimal shape this module reads off a parsed tag. `exifreader` types each
 * group differently, but every tag it returns carries a `description` string,
 * and the file/pngFile size tags carry a numeric `value`.
 */
type ParsedTag = { description?: unknown; value?: unknown };
type TagGroup = Record<string, ParsedTag | undefined> | undefined;

/**
 * `exifreader` gives each group its own precise interface; this narrows them to
 * the one shape read here. The read paths below check the type of every value
 * they take, so nothing untyped escapes this module.
 */
function asTagGroup(group: unknown): TagGroup {
  return group as TagGroup;
}

/**
 * AD-16 — a `DeepDetailHandler`: it takes a `File` and nothing else. It never
 * sees a `TreeNode` and never sees a `FolderSource`; the caller (the resolution
 * effect in `App.tsx`) obtains the `File` through the port.
 */
export async function imageDetail(file: File): Promise<DeepDetail> {
  let tags: ExifReader.ExpandedTags;

  try {
    tags = await ExifReader.load(file, { expanded: true });
  } catch {
    // `ExifReader.load` rejects with `MetadataMissingError` for a file that
    // carries no readable metadata block at all, and with a read error for a
    // file whose bytes are gone. Both are foreseeable, so neither escapes.
    return { status: 'unreadable' };
  }

  const dimensions = readDimensions(tags);
  const exif = readExif(tags);

  // AD-7 — a successful parse that yielded no allowlisted tag is `'ok'` with an
  // empty map, never `'unreadable'`: Width and Height still render and the EXIF
  // block is simply omitted. Only a thrown parse is `'unreadable'`.
  return dimensions === undefined
    ? { status: 'ok', exif }
    : { status: 'ok', dimensions, exif };
}

/**
 * AD-21 — the encoded pixel dimensions, read from the same parse result. EXIF
 * `Orientation` is neither applied nor displayed, and `0` is never a legal
 * dimension, so an unusable pair yields `undefined` and the Width/Height rows
 * are not rendered.
 *
 * Declared deviation from AD-21's wording: for a PNG, `exifreader` 4.44.1 puts
 * `Image Width` / `Image Height` in the `pngFile` group and leaves only
 * `FileType` in `file` (verified against the library's own expanded output), so
 * a strict `file`-only read would make Width and Height unrenderable for every
 * PNG — which Story 2.2 explicitly requires for the no-EXIF PNG case. The
 * `file` group is read first and `pngFile` is the fallback. This is still one
 * parse and one library, which is the prohibition AD-21 actually carries.
 * No tag from either group is ever admitted to the `exif` map.
 */
function readDimensions(
  tags: ExifReader.ExpandedTags,
): { width: number; height: number } | undefined {
  const fileGroup = asTagGroup(tags.file);
  const pngFileGroup = asTagGroup(tags.pngFile);

  const width =
    readPixelValue(fileGroup, 'Image Width') ?? readPixelValue(pngFileGroup, 'Image Width');
  const height =
    readPixelValue(fileGroup, 'Image Height') ?? readPixelValue(pngFileGroup, 'Image Height');

  if (width === undefined || height === undefined) {
    return undefined;
  }

  return { width, height };
}

function readPixelValue(group: TagGroup, tagName: string): number | undefined {
  const value = group?.[tagName]?.value;
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return undefined;
  }
  return value;
}

/**
 * AD-15 — the allowlisted camera fields, drawn only from the `exif` and `gps`
 * groups, each value that tag's `.description` string verbatim. Insertion order
 * is the allowlist order, which is the render order. A tag that is absent from
 * the parse is absent from the map: never `''`, never `"unknown"`.
 *
 * `iptc`, `xmp`, `icc`, `Thumbnail`, `MakerNote`, `file`, `png` and `pngFile`
 * are never consulted here.
 *
 * Declared deviation from AD-15's wording, alongside AD-21's `pngFile` one:
 * AD-15 fixes each value as the tag's `.description` taken verbatim, and for
 * `Make`, `Model` and `DateTimeOriginal` that is exactly what happens. For the
 * two GPS tags it cannot be. `exifreader` 4.44.1 computes their description as
 * a **number** with no hemisphere applied
 * (`tag-names-gps-ifd.js` gives both `getCalculatedGpsValue`), so verbatim
 * means either absent — the string-only guard that used to be here dropped
 * every GPS field from every image, which FR-4 names explicitly — or present
 * and wrong, showing a western longitude as eastern. The sign comes from the
 * matching Ref tag and the value is rounded to six decimals; nothing else about
 * the map changes shape, and the other three tags keep the verbatim string
 * rule untouched.
 */
function readExif(tags: ExifReader.ExpandedTags): Record<string, string> {
  const groups: TagGroup[] = [asTagGroup(tags.exif), asTagGroup(tags.gps)];
  const exif: Record<string, string> = {};

  for (const tagName of EXIF_ALLOWLIST) {
    const sign = GPS_SIGN[tagName];
    for (const group of groups) {
      const description = group?.[tagName]?.description;
      const value =
        sign === undefined
          ? readVerbatim(description)
          : readCoordinate(description, groups, sign);
      if (value !== undefined) {
        exif[tagName] = value;
        break;
      }
    }
  }

  return exif;
}

/** AD-15 unchanged: the description string, verbatim. `''` is absence. */
function readVerbatim(description: unknown): string | undefined {
  if (typeof description !== 'string' || description === '') {
    return undefined;
  }
  return description;
}

/**
 * A GPS coordinate: `exifreader`'s computed magnitude, signed by its Ref tag
 * and rounded. A Ref tag that is absent or unreadable leaves the value
 * unsigned rather than dropping the field — a coordinate without a hemisphere
 * is still the more useful of the two, and dropping it would put us back where
 * this started.
 */
function readCoordinate(
  description: unknown,
  groups: readonly TagGroup[],
  sign: { refTag: string; negativeRef: string },
): string | undefined {
  if (typeof description !== 'number' || !Number.isFinite(description)) {
    return undefined;
  }

  const ref = readRefLetter(groups, sign.refTag);
  const magnitude = Math.abs(description);
  const signed = ref === sign.negativeRef ? -magnitude : magnitude;

  // `toFixed` then trim, so `-122.408700` reads `-122.4087` and `120.000000`
  // reads `120`. The trailing dot only ever appears after the zeros are gone.
  const fixed = signed.toFixed(COORDINATE_DECIMALS);
  return fixed.includes('.') ? fixed.replace(/0+$/, '').replace(/\.$/, '') : fixed;
}

/**
 * The hemisphere letter — `N`, `S`, `E` or `W`. `exifreader` yields the raw
 * ASCII as a one-element array; a plain string is accepted too, since the raw
 * value is the ground truth and its description ("West longitude") is not.
 */
function readRefLetter(groups: readonly TagGroup[], refTag: string): string | undefined {
  for (const group of groups) {
    const value = group?.[refTag]?.value;
    const letter = Array.isArray(value)
      ? value.join('')
      : typeof value === 'string'
        ? value
        : undefined;
    if (letter !== undefined && letter.trim() !== '') {
      return letter.trim().toUpperCase();
    }
  }
  return undefined;
}
