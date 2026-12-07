import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const outputDir = fileURLToPath(new URL('../src/site/previews', import.meta.url));
const PALETTE = '[0:v]split[a][b];[a]palettegen=max_colors=160[p];[b][p]paletteuse=dither=none:diff_mode=rectangle';

function encode(frames: Buffer, file: string, width: string, height: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const args = ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${width}x${height}`];
    const ffmpeg = spawn('ffmpeg', [...args, '-r', '100/3', '-i', 'pipe:0', '-filter_complex', PALETTE, '-loop', '0', file]);
    let problem = '';
    ffmpeg.stderr.on('data', (chunk: Buffer) => (problem += chunk.toString()));
    ffmpeg.on('error', reject);
    ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(problem || `ffmpeg exited with ${code}`))));
    ffmpeg.stdin.on('error', () => undefined);
    ffmpeg.stdin.end(frames);
  });
}

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  resolve: {
    alias: {
      pua: fileURLToPath(new URL('../src/pua', import.meta.url))
    }
  },
  server: {
    port: 3220,
    strictPort: true,
    fs: { allow: ['..'] }
  },
  plugins: [
    {
      name: 'previews-save',
      configureServer(server) {
        server.middlewares.use('/__gif', (request, response) => {
          const query = new URL(request.url ?? '', 'http://localhost').searchParams;
          const id = (query.get('id') ?? '').replace(/[^\w]/g, '');
          const scheme = query.get('scheme') === 'dark' ? 'dark' : 'light';
          const folder = `${outputDir}/${scheme}`;
          const chunks: Buffer[] = [];
          request.on('data', (chunk: Buffer) => chunks.push(chunk));
          request.on('end', () => {
            mkdir(folder, { recursive: true })
              .then(() =>
                encode(Buffer.concat(chunks), `${folder}/${id}.gif`, query.get('width') ?? '', query.get('height') ?? '')
              )
              .then(() => response.end('saved'))
              .catch((error: Error) => {
                response.statusCode = 500;
                response.end(error.message);
              });
          });
        });
      }
    }
  ]
});
