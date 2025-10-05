import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { categorizeFile } from './categorize.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TRACKING_FILE = '.vanish/original_paths.json';
const CONFIGS_DIR = 'configs';

interface OriginalPaths {
  [originalPath: string]: string; // originalPath: categorizedPath
}

async function ensureDir(dir: string) {
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch (error: any) {
    if (error.code !== 'EEXIST') throw error;
  }
}

export async function categorizeFiles(baseDir: string = process.cwd()) {
  const trackingPath = path.join(baseDir, TRACKING_FILE);
  const configsDir = path.join(baseDir, CONFIGS_DIR);
  
  // Initialize tracking file if it doesn't exist
  let originalPaths: OriginalPaths = {};
  try {
    const data = await fs.readFile(trackingPath, 'utf8');
    originalPaths = JSON.parse(data);
  } catch (error: any) {
    if (error.code !== 'ENOENT') throw error;
  }

  // Ensure configs directory exists
  await ensureDir(path.dirname(trackingPath));
  await ensureDir(configsDir);

  // Find all config files
  const files = await fs.readdir(baseDir, { withFileTypes: true });
  
  for (const file of files) {
    if (!file.isFile()) continue;
    
    const fileName = file.name;
    const filePath = path.join(baseDir, fileName);
    const category = categorizeFile(fileName);
    
    // Skip if already categorized or not a config file we want to move
    if (category === 'misc' || originalPaths[filePath]) continue;
    
    const categoryDir = path.join(configsDir, category);
    const newPath = path.join(categoryDir, fileName);
    
    try {
      await ensureDir(categoryDir);
      await fs.rename(filePath, newPath);
      originalPaths[filePath] = newPath;
      console.log(`Moved: ${filePath} -> ${newPath}`);
    } catch (error) {
      console.error(`Error moving ${filePath}:`, error);
    }
  }
  
  // Save the updated tracking file
  await fs.writeFile(trackingPath, JSON.stringify(originalPaths, null, 2));
  return originalPaths;
}

export async function decategorizeFiles(baseDir: string = process.cwd()) {
  const trackingPath = path.join(baseDir, TRACKING_FILE);
  
  try {
    const data = await fs.readFile(trackingPath, 'utf8');
    const originalPaths: OriginalPaths = JSON.parse(data);
    
    for (const [originalPath, categorizedPath] of Object.entries(originalPaths)) {
      try {
        await fs.rename(categorizedPath, originalPath);
        console.log(`Restored: ${categorizedPath} -> ${originalPath}`);
      } catch (error) {
        console.error(`Error restoring ${categorizedPath}:`, error);
      }
    }
    
    // Clean up empty directories
    await fs.rm(path.join(baseDir, CONFIGS_DIR), { recursive: true, force: true });
    await fs.rm(path.dirname(trackingPath), { recursive: true, force: true });
    
    return { restored: Object.keys(originalPaths).length };
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      console.log('No categorized files found to restore');
      return { restored: 0 };
    }
    throw error;
  }
}

export async function listCategorizedFiles(baseDir: string = process.cwd()) {
  const trackingPath = path.join(baseDir, TRACKING_FILE);
  
  try {
    const data = await fs.readFile(trackingPath, 'utf8');
    return JSON.parse(data) as OriginalPaths;
  } catch (error: any) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}
