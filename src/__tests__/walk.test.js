import fs from 'fs';
import os from 'os';
import path from 'path';
import { walk } from '../main/util';

describe('walk', () => {
  let root;

  beforeEach(async () => {
    root = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'pile-walk-'));

    const write = async (relativePath) => {
      const fullPath = path.join(root, ...relativePath.split('/'));
      await fs.promises.mkdir(path.dirname(fullPath), { recursive: true });
      await fs.promises.writeFile(fullPath, 'content', 'utf8');
    };

    await write('2026/12月/entry-a.md');
    await write('2026/1月/entry-b.md');
    await write('2026/Sept/entry-c.md');
    await write('2026/Sep/entry-d.md');
    await write('2026/Dec/entry-e.md');
    await write('2026/Dec/media/attachment.md');
    await write('2026/Dec/image.png');
    await write('2026/Dec/notes.txt');
  });

  afterEach(async () => {
    await fs.promises.rm(root, { recursive: true, force: true });
  });

  it('finds markdown entries in localized month folders', async () => {
    const files = await walk(root);
    const relativeFiles = files
      .map((file) => path.relative(root, file).split(path.sep).join('/'))
      .sort();
    const expected = [
      '2026/12月/entry-a.md',
      '2026/1月/entry-b.md',
      '2026/Dec/entry-e.md',
      '2026/Sep/entry-d.md',
      '2026/Sept/entry-c.md',
    ].sort();

    expect(relativeFiles).toEqual(expected);
  });
});
