# VizBeat

**[Live demo →](https://vizbeat.wannietto.workers.dev/)**

<div>
<img src="https://github.com/WooWan/VizBeats/assets/47740690/c75e6556-3e8f-4052-902e-2d5fd8bf4a68" />
</div>

VizBeat takes a song, splits it into separate stems (vocals, guitar, bass, piano, and drums), and turns each one into a 3D visualization driven by its frequency data.

The stem separation runs on a Python server using an AI model ([Spleeter](https://github.com/deezer/spleeter)).

## A quick tour

<img src="https://github.com/depromeet/jalingobi-client/assets/47740690/ad466044-4388-4aed-bc19-242469d30e4a" />

### Musics

#### Playlist

The playlist in the top-left corner has everything you'd expect: play/pause, a seek bar, and previous/next track. It stays in sync with the Three.js album shelf on the right, so picking a song in one place updates the other, as you can see in the GIF above.

#### Adding songs

| Uploading | Done |
| :---: | :---: |
| ![Uploading a song](https://github.com/WooWan/VizBeats/assets/47740690/20d44646-48ae-4bd1-bada-1ece85f441ed) | ![Upload complete](https://github.com/WooWan/VizBeats/assets/47740690/c5ae543b-1cf1-4bd1-aced-47f9a841ed4d) |

Click **Add music** in the left sidebar to add a new song. There are two ways to do it:

- **Upload a file.** Drop in an audio file from your computer. VizBeat reads its metadata and fills in the artist and title for you.
- **Search YouTube.** Find a track through the YouTube search API.

#### Stem separation

Once you submit a song, it's sent to the Python server, which uses the AI model to split it into individual instrument tracks.

### Stage

<div>
<img src="https://github.com/WooWan/VizBeats/assets/47740690/c75e6556-3e8f-4052-902e-2d5fd8bf4a68" />
</div>

#### Visualizer

Bars are placed in concentric rings around a center point using `sin` and `cos`. Each bar's height and width scale with the square of the track's frequency amplitude, so louder parts of the song hit noticeably harder.

#### Multitrack player

| | |
| --- | --- |
| ![Multitrack player](https://github.com/depromeet/jalingobi-client/assets/47740690/41950ac8-03af-407a-aa4a-d072b8c758d8) | ![Multitrack player](https://github.com/depromeet/jalingobi-client/assets/47740690/41950ac8-03af-407a-aa4a-d072b8c758d8) |

Stage playback requires a browser with WebCodecs `AudioDecoder` support for the song’s audio codec. You can still preview the original song on the Musics page.

The multitrack player lets you:

- Play and pause, and adjust the master volume or each track's volume on its own
- Download the original song or any individual stem

## Development

| Path | What it is |
| --- | --- |
| `apps/web` | React SPA (Vite, TanStack Router) |
| `apps/api` | Cloudflare Worker (Hono, Drizzle + D1). Serves the SPA, `/api/*`, and Open Graph tags for `/stage/:id` |
| `apps/server` | FastAPI server that runs stem separation |

```sh
pnpm install
cp apps/api/.dev.vars.example apps/api/.dev.vars   # optional: API_SERVER_URL, IP_ADDRESS_SALT
pnpm dev   # applies local D1 migrations/seeds, web on :5173 (proxies /api to the Worker on :8787)
```

To deploy, apply D1 migrations (and default seed on initial setup) and run `pnpm deploy`. Set `API_SERVER_URL` / `IP_ADDRESS_SALT` in the Cloudflare dashboard or via `wrangler secret put` (`keep_vars: true` preserves dashboard variables across deploys).

```sh
pnpm --filter api db:migrate:remote
pnpm --filter api db:seed:remote
pnpm deploy
```
