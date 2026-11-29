# VizBeat

**[Live demo →](https://viz-beats.vercel.app/)**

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

The multitrack player lets you:

- Play and pause, and adjust the master volume or each track's volume on its own
- Download the original song, any individual stem, or your own mix

## Development

| Path | What it is |
| --- | --- |
| `apps/web` | React SPA (Vite, TanStack Router) |
| `apps/api` | Cloudflare Worker (Hono, Drizzle). Serves the SPA, `/api/*`, and Open Graph tags for `/stage/:id` |
| `apps/server` | FastAPI server that runs stem separation |

```sh
pnpm install
cp apps/api/.dev.vars.example apps/api/.dev.vars   # fill in the values
echo "VITE_API_SERVER_URL=https://your-fastapi-server" > apps/web/.env.local
export CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE=postgres://user:password@host:5432/db
pnpm dev   # web on :5173 (proxies /api to the Worker on :8787)
```

To deploy, create the Hyperdrive config with caching disabled (otherwise the music list can lag behind deletes for up to 60 seconds), put its id in `apps/api/wrangler.jsonc`, set `API_SERVER_URL` as a Worker variable in the dashboard (`keep_vars` keeps it across deploys), and set the `IP_ADDRESS_SALT` secret to the same value as before so existing users keep their songs. `VITE_API_SERVER_URL` must be set when building the web app.

```sh
pnpm --filter api exec wrangler hyperdrive create vizbeat-db --connection-string="postgres://..." --caching-disabled
pnpm --filter api exec wrangler secret put IP_ADDRESS_SALT
pnpm deploy
```
