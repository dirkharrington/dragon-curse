import { readFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, normalize } from 'node:path';

const FOLDER = '/dragon-curse/';
const TYPES: Readonly<Record<string, string>> = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml',
};

/**
 * A small web server that behaves like GitHub Pages: the game is in a folder of
 * the site, files may be reused for ten minutes, and what is missing is missing.
 * It can be switched off, and it can be given another version of the game.
 */
export class Site {
  /** Where the game is. Stays the same when the site is switched off. */
  address = '';
  readonly #server: Server;

  private constructor(public folder: string) {
    this.#server = createServer((request, response) => {
      const { pathname } = new URL(request.url as string, 'http://localhost');
      const path = normalize(pathname.slice(FOLDER.length) || 'index.html');
      const file = pathname.startsWith(FOLDER) && !path.startsWith('..') ? join(this.folder, path) : '';
      readFile(file).then(
        (content) => {
          response.setHeader('content-type', TYPES[extname(file)] ?? 'application/octet-stream');
          response.setHeader('cache-control', 'max-age=600');
          response.end(content);
        },
        () => {
          response.writeHead(404).end();
        },
      );
    });
  }

  /** Puts a finished game online. */
  static async open(folder: string): Promise<Site> {
    const site = new Site(folder);
    await new Promise<void>((resolve) => site.#server.listen(0, resolve));
    site.address = `http://localhost:${(site.#server.address() as AddressInfo).port}${FOLDER}`;
    return site;
  }

  /** Switches the site off. Whoever asks now gets no answer at all. */
  async close(): Promise<void> {
    this.#server.closeAllConnections();
    await new Promise((resolve) => this.#server.close(resolve));
  }
}
