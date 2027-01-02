import { AppError } from '../../../shared/http/coded';

export interface ScannedFile { kind: string; type: string }
export type ScanResult = { clean: true } | { clean: false; finding?: string };

/** A virus scanner: says whether a file is clean. */
export type UploadScanner = (file: Buffer, about: ScannedFile) => Promise<ScanResult>;

const SCAN_TIMEOUT_MS = 20_000;
let scanner: UploadScanner | null = null;

/** Connects a scanner at start-up; there is none by default. Once connected, a file it cannot check is refused. */
export const setUploadScanner = (next: UploadScanner | null): void => { scanner = next; };

const inTime = async (work: Promise<ScanResult>): Promise<ScanResult> => {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('The scanner took too long')), SCAN_TIMEOUT_MS); });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
};

/** What a scanner found in the file, or null when it is clean or no scanner is connected. */
export const scanUpload = async (file: Buffer, about: ScannedFile): Promise<string | null> => {
  if (!scanner) return null;
  const result = await inTime(scanner(file, about)).catch(() => null);
  if (result === null) throw new AppError(503, 'FILE_CHECK_UNAVAILABLE', 'The file could not be checked. Please try again later.');
  return result.clean ? null : result.finding ?? 'unnamed';
};
