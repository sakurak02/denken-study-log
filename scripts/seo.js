const fs = require("node:fs");
const { execFileSync } = require("node:child_process");

// Git history, rather than build time or filesystem mtime, survives CI checkouts.
const modifiedCache = new Map();
function lastModified(root, paths) {
  const key = JSON.stringify([root, ...paths]);
  if (!modifiedCache.has(key)) {
    let value = "";
    try {
      value = execFileSync("git", ["log", "-1", "--format=%cI", "--", ...paths], {
        cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"]
      }).trim();
    } catch { /* Archives and test fixtures may not contain Git history. */ }
    modifiedCache.set(key, /^\d{4}-\d{2}-\d{2}T/.test(value) ? value : "");
  }
  return modifiedCache.get(key);
}

// Read only WebP headers. No image conversion or new image dependency is needed.
function webpSize(file) {
  const fd = fs.openSync(file, "r");
  const bytes = Buffer.alloc(30);
  let count;
  try { count = fs.readSync(fd, bytes, 0, bytes.length, 0); }
  finally { fs.closeSync(fd); }
  if (count < 25 || bytes.toString("ascii", 0, 4) !== "RIFF" || bytes.toString("ascii", 8, 12) !== "WEBP") return null;
  const kind = bytes.toString("ascii", 12, 16);
  if (kind === "VP8X" && count >= 30) return { width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1 };
  if (kind === "VP8 " && count >= 30 && bytes.toString("hex", 23, 26) === "9d012a") return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
  if (kind === "VP8L" && bytes[20] === 0x2f) {
    const value = bytes.readUInt32LE(21);
    return { width: (value & 0x3fff) + 1, height: ((value >>> 14) & 0x3fff) + 1 };
  }
  return null;
}

function imageSize(file) {
  if (!fs.existsSync(file)) return null;
  if (/\.webp$/i.test(file)) return webpSize(file);
  if (/\.png$/i.test(file)) {
    const bytes = Buffer.alloc(24);
    const fd = fs.openSync(file, "r");
    try {
      if (fs.readSync(fd, bytes, 0, 24, 0) === 24 && bytes.toString("hex", 0, 8) === "89504e470d0a1a0a") return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
    } finally { fs.closeSync(fd); }
  }
  return null;
}

function decode(value = "") {
  return value.replace(/&#(x[0-9a-f]+|[0-9]+);/gi, (_, n) => String.fromCodePoint(n[0].toLowerCase() === "x" ? parseInt(n.slice(1), 16) : Number(n)))
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}

function attr(tag, name) {
  const attributes = /\s([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  for (const match of tag.matchAll(attributes)) {
    if (match[1].toLowerCase() === name.toLowerCase()) return decode(match[2] ?? match[3] ?? match[4] ?? "");
  }
}

function tags(html, name) {
  return html.replace(/<!--[\s\S]*?-->/g, "").match(new RegExp(`<${name}\\b[^>]*>`, "gi")) || [];
}

function isNoindex(html) {
  return tags(html, "meta").some((tag) => /^(robots|googlebot)$/i.test(attr(tag, "name") || "") && /\b(noindex|none)\b/i.test(attr(tag, "content") || ""));
}

module.exports = { lastModified, webpSize, imageSize, decode, attr, tags, isNoindex };
