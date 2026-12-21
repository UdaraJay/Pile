/* eslint import/prefer-default-export: off */
import { URL } from 'url';
import path from 'path';
const fs = require('fs');
const readdir = fs.promises.readdir;
const stat = fs.promises.stat;

export function resolveHtmlPath(htmlFileName: string) {
  if (process.env.NODE_ENV === 'development') {
    const port = process.env.PORT || 1212;
    const url = new URL(`http://localhost:${port}`);
    url.pathname = htmlFileName;
    return url.href;
  }
  return `file://${path.resolve(__dirname, '../renderer/', htmlFileName)}`;
}

export function convertHTMLToPlainText(html: string) {
  // Replace <a> tags with the value of their href attribute
  html = html.replace(
    /<a [^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/gi,
    (match, href, anchorText) => {
      return href; // Replace with the href content
    }
  );

  // Strip out remaining <p>, <strong> tags
  html = html.replace(/<\/?p>|<\/?strong>/gi, '');

  return html;
}

export async function walk(dir: string, depth = 0) {
  let files = await readdir(dir);
  files = await Promise.all(
    files.map(async (file: any) => {
      const filePath = path.join(dir, file);
      const stats = await stat(filePath);
      if (stats.isDirectory()) {
        // Entries live under year/month directories. Month names are
        // locale-dependent ("12月", "Sept", "Sep"), so don't validate them.
        // Stop at the month level so attachment folders (e.g. media) are
        // not scanned.
        if (depth >= 2) return null;
        return walk(filePath, depth + 1);
      } else if (stats.isFile() && filePath.endsWith('.md')) {
        return filePath;
      }
    })
  );

  return files.flat().filter(Boolean);
}
