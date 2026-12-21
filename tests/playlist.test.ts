import test from "node:test";
import assert from "node:assert/strict";
import * as fc from "fast-check";
import { playlistFrame } from "../src/lib/playlist.ts";

test("playlist: Spotify and YouTube links play in the page, anything else does not", async () => {
  assert.equal(playlistFrame("https://open.spotify.com/playlist/37i9dQZF1DX4?si=abc"), "https://open.spotify.com/embed/playlist/37i9dQZF1DX4");
  assert.equal(playlistFrame("https://music.youtube.com/playlist?list=PL_a-1"), "https://www.youtube-nocookie.com/embed/videoseries?list=PL_a-1");
  for (const link of ["", "my playlist", "https://music.apple.com/in/playlist/x", "https://open.spotify.com.evil.example/playlist/abc", "javascript:alert(1)"]) assert.equal(playlistFrame(link), null);
  await fc.assert(fc.property(fc.webUrl({ withQueryParameters: true }), (link) => {
    const frame = playlistFrame(link);
    assert.ok(frame === null || /^https:\/\/(open\.spotify\.com\/embed|www\.youtube-nocookie\.com\/embed)\//.test(frame));
  }));
});
