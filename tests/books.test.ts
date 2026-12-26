import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as fc from "fast-check";
import { readShelves, resolve, safeAddress, shelves } from "../src/lib/books.ts";

test("the shelves are Read, Currently reading and Queued, in that order", () => {
  assert.deepEqual(shelves.map((s) => s.label), ["Read", "Currently reading", "Queued"]);
});

test("the site's own books.json is valid and every book in it survives the checks", () => {
  const raw = JSON.parse(readFileSync(new URL("../public/books/books.json", import.meta.url), "utf8"));
  const books = readShelves(raw);
  const listed = shelves.reduce((n, s) => n + (raw[s.id]?.length ?? 0), 0);
  assert.equal(books.length, listed);
  for (const b of books) assert.ok(b.title && (!b.link || b.link.startsWith("https://")));
});

test("only https addresses and files inside the books folder are ever used", () => {
  assert.equal(safeAddress("https://openlibrary.org/x"), "https://openlibrary.org/x");
  assert.equal(safeAddress("books/Moby Dick.pdf"), "books/Moby Dick.pdf");
  assert.equal(safeAddress("/books/covers/a.jpg"), "books/covers/a.jpg");
  assert.equal(safeAddress("covers/a.jpg"), "books/covers/a.jpg");
  for (const bad of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,<b>", "http://plain.example", "books/../../secret", "../x.pdf", "//evil.example/x", "https://a.example/\"><script>", "books/a.pdf?x=<y>"]) assert.equal(safeAddress(bad), "", bad);
});

test("whatever books.json holds, reading it never throws and never lets an unsafe address through", async () => {
  await fc.assert(
    fc.property(fc.jsonValue(), fc.dictionary(fc.constantFrom("read", "reading", "queued", "other"), fc.array(fc.record({ title: fc.string(), author: fc.anything(), cover: fc.string(), file: fc.oneof(fc.string(), fc.constant("javascript:x")), link: fc.string() }, { requiredKeys: [] }))), (a, b) => {
      for (const raw of [a, b]) {
        const books = readShelves(raw);
        assert.ok(books.length <= 200);
        for (const book of books) {
          assert.ok(book.title.length > 0 && book.title.length <= 160);
          for (const address of [book.cover, book.file, book.link]) assert.ok(address === "" || address.startsWith("https://") || address.startsWith("books/"), address);
        }
      }
    }),
  );
});

test("a file in the books folder is read from the same place as the list", () => {
  assert.equal(resolve("books/a.pdf", "https://raw.githubusercontent.com/o/r/main/public/"), "https://raw.githubusercontent.com/o/r/main/public/books/a.pdf");
  assert.equal(resolve("books/a b.pdf", "http://localhost:3000"), "http://localhost:3000/books/a%20b.pdf");
  assert.equal(resolve("https://x.example/a.pdf", "http://localhost:3000/"), "https://x.example/a.pdf");
  assert.equal(resolve("", "http://localhost:3000/"), "");
});
