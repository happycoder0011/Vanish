import { readFileSync } from 'fs';
import { config as dotenvParse } from 'dotenv';
import yaml from 'yaml';
import { pathToFileURL } from 'url';

/**
 * Parsed configuration file data
 */
export interface ParsedConfigFile {
  path: string;
  name: string;
  category: string;
  content: any;
}

/**
 * Parses a configuration file based on its extension and content
 * @param filepath - The absolute path to the file
 * @returns Promise<any> - The parsed content
 */
export async function parseFile(filepath: string): Promise<any> {
  try {
    // Handle .env files
    if (filepath.endsWith('.env') || filepath.includes('.env.')) {
      const result = dotenvParse({ path: filepath });
      return result.parsed || {};
    }

    // Handle JSON files
    if (filepath.endsWith('.json')) {
      const content = readFileSync(filepath, 'utf8');
      return JSON.parse(content);
    }

    // Handle YAML files
    if (filepath.endsWith('.yaml') || filepath.endsWith('.yml')) {
      const content = readFileSync(filepath, 'utf8');
      return yaml.parse(content);
    }

    // Handle JavaScript/TypeScript config files
    if (/\.(js|mjs|ts|cjs)$/.test(filepath)) {
      try {
        const fileUrl = pathToFileURL(filepath).href;
        const mod = await import(fileUrl);

        // Support both default export and named exports
        return mod.default || mod;
      } catch (importError) {
        // If import fails, try to read as plain text or JSON
        console.warn(`Failed to import ${filepath}, falling back to text parsing:`, importError);
        const content = readFileSync(filepath, 'utf8');
        try {
          return JSON.parse(content);
        } catch {
          return { raw: content };
        }
      }
    }

    // Handle other text-based config files
    if (filepath.endsWith('.config.js') || filepath.endsWith('.config.ts') ||
        filepath.endsWith('.config.mjs') || filepath.endsWith('.config.cjs')) {
      try {
        const fileUrl = pathToFileURL(filepath).href;
        const mod = await import(fileUrl);
        return mod.default || mod;
      } catch (importError) {
        console.warn(`Failed to parse config file ${filepath}:`, importError);
        return null;
      }
    }

    // Fallback: try to read as JSON
    try {
      const content = readFileSync(filepath, 'utf8');
      return JSON.parse(content);
    } catch {
      return null;
    }
  } catch (error) {
    console.warn(`Error parsing file ${filepath}:`, error);
    return null;
  }
}
