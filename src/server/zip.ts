import JSZip from 'jszip';
import { isSafePackagePath, scanForSecrets } from '../lib/security';
import type { GeneratedFile } from '../lib/types';

export interface ZipBuildResult {
  buffer: Buffer;
  fileCount: number;
  rootFolder: string;
}

export async function buildSecureZip(
  rootFolderRaw: string,
  files: GeneratedFile[]
): Promise<ZipBuildResult> {
  const safeRoot = rootFolderRaw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'generated-mcp-server';

  if (!isSafePackagePath(safeRoot) || safeRoot.includes('/')) {
    throw new Error('Invalid root folder name for ZIP export.');
  }

  const zip = new JSZip();
  const seenPaths = new Set<string>();

  for (const file of files) {
    const cleanRel = file.path.replace(/\\/g, '/').replace(/^\.\//, '');
    if (!isSafePackagePath(cleanRel)) {
      throw new Error(`Unsafe file path rejected during ZIP generation: "${file.path}"`);
    }

    const findings = scanForSecrets(file.content);
    if (findings.length > 0) {
      throw new Error(
        `Export blocked: potential credential detected in "${cleanRel}". Remove secrets before exporting.`
      );
    }

    const fullPath = `${safeRoot}/${cleanRel}`;
    if (seenPaths.has(fullPath)) continue;
    seenPaths.add(fullPath);

    zip.file(fullPath, file.content, {
      unixPermissions: cleanRel.endsWith('.py') && cleanRel.includes('wizard') ? '755' : '644',
    });
  }

  const buffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  return {
    buffer,
    fileCount: seenPaths.size,
    rootFolder: safeRoot,
  };
}
