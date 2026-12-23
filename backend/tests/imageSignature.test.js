const test = require("node:test");
const assert = require("node:assert/strict");
const { isSupportedImage } = require("../utils/imageSignature.js");

test("recognizes JPEG file signatures", () => {
  assert.equal(isSupportedImage(Buffer.from([0xff, 0xd8, 0xff, 0x00]), "image/jpeg"), true);
});

test("recognizes PNG file signatures", () => {
  assert.equal(
    isSupportedImage(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), "image/png"),
    true,
  );
});

test("recognizes WEBP file signatures", () => {
  assert.equal(
    isSupportedImage(Buffer.from("RIFF0000WEBP", "ascii"), "image/webp"),
    true,
  );
});

test("rejects mismatched or unsupported file signatures", () => {
  assert.equal(isSupportedImage(Buffer.from("not an image"), "image/png"), false);
  assert.equal(isSupportedImage(Buffer.from("RIFF0000WEBP"), "image/jpeg"), false);
  assert.equal(isSupportedImage(Buffer.from("anything"), "image/svg+xml"), false);
});
