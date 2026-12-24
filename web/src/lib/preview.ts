import type { CatalogDocument } from '../types/catalog';

/** The catalog lists a jsDelivr link for every file, but jsDelivr refuses files over 20 MB. */
export const PREVIEW_LIMIT = 20 * 1024 * 1024;

/** Public Google Drive files with the same bytes. Drive can preview large PDFs. Keyed by repository path. */
export const DRIVE_COPIES: Record<string, string> = {
  '03_Microelectronics_Circuits_and_Applications_EAEPC304/downloaded_notes/Unit_3/op amp full chapter.pdf': '1-XCE-I0y7kKiqoB8yhGVnnFmZ7BLv7aN',
  'Semester_04_ECAM/EAEPC401_Machine_Learning_and_AI/downloaded_notes/Unit_3_to_5_Class_Notes.pdf': '1Q6rgR3tk5uAp1ElfXwHfX0ZtdY-YOo4P',
  'Semester_05_ECAM/EAEPC501_Digital_Communication/downloaded_notes/Digital_Communication_Units_1_to_5.pdf': '1L25EhoutKwLMAwxYk420fe_c-mmnmMwu',
};

/** Where a document can be previewed, or null when it can only be downloaded. */
export function previewUrl(document: Pick<CatalogDocument, 'preview_url' | 'relative_path' | 'size_bytes'>): string | null {
  if (document.size_bytes <= PREVIEW_LIMIT) return document.preview_url;
  const driveId = DRIVE_COPIES[document.relative_path];
  return driveId ? `https://drive.google.com/file/d/${driveId}/preview` : null;
}
