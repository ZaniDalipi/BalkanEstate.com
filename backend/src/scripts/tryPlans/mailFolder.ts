import fs from 'fs/promises';
import path from 'path';

interface Mail { to: string; subject: string; html: string; attachments?: { filename: string; content: Buffer }[] }

export const MAIL_FOLDER = path.resolve(__dirname, '../../../.try-mails');

/** Writes an email and what is attached to it into a folder. Returns the names of the files. */
export const keepMail = async ({ to, subject, html, attachments = [] }: Mail): Promise<string[]> => {
  const name = `${new Date().toISOString().replace(/[:.]/g, '-')}-${to.replace(/[^a-z0-9]+/gi, '-')}`;
  await fs.mkdir(MAIL_FOLDER, { recursive: true });
  const files = [{ file: `${name}.html`, content: `<!-- ${subject} -->${html}` as string | Buffer }, ...attachments.map(({ filename, content }) => ({ file: `${name}-${path.basename(filename)}`, content }))];
  await Promise.all(files.map(({ file, content }) => fs.writeFile(path.join(MAIL_FOLDER, file), content)));
  return files.map(({ file }) => file);
};
