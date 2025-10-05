import { mkdir, rename, copyFile, unlink } from 'fs/promises';
import { existsSync } from 'fs';
import { join, dirname, basename } from 'path';
import { discoverConfigFiles } from './discover.js';
import { categorizeFile } from './categorize.js';

/**
 * File position tracking for undo functionality
 */
interface FilePosition {
  originalPath: string;
  currentPath: string;
  category: string;
  timestamp: number;
}

/**
 * Backup information for safety
 */
interface BackupInfo {
  timestamp: number;
  originalFiles: FilePosition[];
  backupDir: string;
}

/**
 * Configuration for reorganization
 */
interface ReorganizeConfig {
  baseDir?: string;
  dryRun?: boolean;
  createBackups?: boolean;
  targetStructure?: 'grouped' | 'flat';
}

/**
 * Default configuration for reorganization
 */
const DEFAULT_CONFIG: Required<ReorganizeConfig> = {
  baseDir: process.cwd(),
  dryRun: false,
  createBackups: true,
  targetStructure: 'grouped'
};

/**
 * Tracks original file positions for undo functionality
 */
class PositionTracker {
  private positions: Map<string, FilePosition> = new Map();
  private backupInfo: BackupInfo | null = null;

  /**
   * Records the original position of a file
   */
  recordOriginalPosition(originalPath: string, category: string): void {
    this.positions.set(originalPath, {
      originalPath,
      currentPath: originalPath,
      category,
      timestamp: Date.now()
    });
  }

  /**
   * Updates the current position after moving
   */
  updateCurrentPosition(originalPath: string, newPath: string): void {
    const position = this.positions.get(originalPath);
    if (position) {
      position.currentPath = newPath;
    }
  }

  /**
   * Gets all tracked positions
   */
  getAllPositions(): FilePosition[] {
    return Array.from(this.positions.values());
  }

  /**
   * Creates backup information
   */
  createBackup(backupDir: string): void {
    this.backupInfo = {
      timestamp: Date.now(),
      originalFiles: this.getAllPositions(),
      backupDir
    };
  }

  /**
   * Gets backup information
   */
  getBackupInfo(): BackupInfo | null {
    return this.backupInfo;
  }

  /**
   * Clears all tracking information
   */
  clear(): void {
    this.positions.clear();
    this.backupInfo = null;
  }
}

/**
 * Main reorganizer class
 */
export class ConfigReorganizer {
  private tracker = new PositionTracker();
  private config: Required<ReorganizeConfig>;

  constructor(config: ReorganizeConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Groups configuration files into organized folder structure
   */
  async groupConfigs(): Promise<{ moved: string[]; errors: string[] }> {
    const moved: string[] = [];
    const errors: string[] = [];

    try {
      // Discover all config files
      const files = await discoverConfigFiles(this.config.baseDir);

      // Group files by category
      const filesByCategory = new Map<string, string[]>();

      for (const file of files) {
        const category = categorizeFile(file);
        if (!filesByCategory.has(category)) {
          filesByCategory.set(category, []);
        }
        filesByCategory.get(category)!.push(file);
      }

      // Create backup if requested
      if (this.config.createBackups && !this.config.dryRun) {
        await this.createBackup();
      }

      // Move files to organized structure
      for (const [category, categoryFiles] of filesByCategory) {
        if (category === 'misc') continue; // Skip misc category

        for (const file of categoryFiles) {
          try {
            const originalPath = join(this.config.baseDir, file);
            const newPath = await this.moveToCategory(originalPath, category);

            if (newPath) {
              this.tracker.recordOriginalPosition(originalPath, category);
              this.tracker.updateCurrentPosition(originalPath, newPath);
              moved.push(`${file} → ${category}/${basename(file)}`);
            }
          } catch (error) {
            errors.push(`Failed to move ${file}: ${error}`);
          }
        }
      }

      return { moved, errors };
    } catch (error) {
      errors.push(`Reorganization failed: ${error}`);
      return { moved, errors };
    }
  }

  /**
   * Ungroups configuration files back to original positions
   */
  async ungroupConfigs(): Promise<{ restored: string[]; errors: string[] }> {
    const restored: string[] = [];
    const errors: string[] = [];

    try {
      const positions = this.tracker.getAllPositions();

      for (const position of positions) {
        try {
          if (position.originalPath !== position.currentPath) {
            await this.restoreToOriginal(position.currentPath, position.originalPath);
            restored.push(`${position.currentPath} → ${position.originalPath}`);
          }
        } catch (error) {
          errors.push(`Failed to restore ${position.currentPath}: ${error}`);
        }
      }

      // Clear tracking after successful restore
      if (errors.length === 0) {
        this.tracker.clear();
      }

      return { restored, errors };
    } catch (error) {
      errors.push(`Ungroup failed: ${error}`);
      return { restored, errors };
    }
  }

  /**
   * Moves a file to its category folder
   */
  private async moveToCategory(filePath: string, category: string): Promise<string | null> {
    if (this.config.dryRun) {
      return `${category}/${basename(filePath)}`;
    }

    const categoryDir = join(this.config.baseDir, category);

    // Create category directory if it doesn't exist
    if (!existsSync(categoryDir)) {
      await mkdir(categoryDir, { recursive: true });
    }

    const fileName = basename(filePath);
    const newPath = join(categoryDir, fileName);

    // Don't overwrite existing files
    if (existsSync(newPath)) {
      console.warn(`File ${newPath} already exists, skipping`);
      return null;
    }

    await rename(filePath, newPath);
    return newPath;
  }

  /**
   * Restores a file to its original position
   */
  private async restoreToOriginal(currentPath: string, originalPath: string): Promise<void> {
    if (this.config.dryRun) {
      return;
    }

    // Ensure parent directory exists
    const parentDir = dirname(originalPath);
    if (!existsSync(parentDir)) {
      await mkdir(parentDir, { recursive: true });
    }

    await rename(currentPath, originalPath);
  }

  /**
   * Creates a backup of current state
   */
  private async createBackup(): Promise<void> {
    const timestamp = Date.now();
    const backupDir = join(this.config.baseDir, `.config-backup-${timestamp}`);

    await mkdir(backupDir, { recursive: true });
    this.tracker.createBackup(backupDir);

    // Copy current files to backup
    const positions = this.tracker.getAllPositions();
    for (const position of positions) {
      const backupPath = join(backupDir, 'files', basename(position.currentPath));
      await mkdir(dirname(backupPath), { recursive: true });
      await copyFile(position.currentPath, backupPath);
    }
  }

  /**
   * Lists all tracked file positions
   */
  getTrackedPositions(): FilePosition[] {
    return this.tracker.getAllPositions();
  }

  /**
   * Checks if files are currently grouped
   */
  isGrouped(): boolean {
    return this.tracker.getAllPositions().some(pos => pos.originalPath !== pos.currentPath);
  }
}
