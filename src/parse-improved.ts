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
 * Safely parses JSON content with better error handling
 * @param content - JSON string content
 * @returns Parsed object or null if invalid
 */
function safeJsonParse(content: string): any {
  try {
    return JSON.parse(content);
  } catch (error) {
    // Log the error but don't throw - return null instead
    console.warn(`Invalid JSON content: ${error}`);
    return null;
  }
}

/**
 * Safely parses YAML content with better error handling
 * @param content - YAML string content
 * @returns Parsed object or null if invalid
 */
function safeYamlParse(content: string): any {
  try {
    return yaml.parse(content);
  } catch (error) {
    console.warn(`Invalid YAML content: ${error}`);
    return null;
  }
}

/**
 * Safely parses JavaScript/TypeScript config files with dependency isolation
 * @param filepath - Path to the config file
 * @returns Parsed content or null if parsing fails
 */
async function safeConfigImport(filepath: string): Promise<any> {
  try {
    // Set minimal environment for config parsing
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = process.env.NODE_ENV || 'development';

    try {
      const fileUrl = pathToFileURL(filepath).href;
      const mod = await import(fileUrl);
      return mod.default || mod;
    } catch (importError: any) {
      // Handle common dependency errors gracefully
      const errorMessage = importError.message || importError.toString();

      if (
        errorMessage.includes('Cannot find module') ||
        errorMessage.includes('Cannot find package') ||
        errorMessage.includes('MODULE_NOT_FOUND') ||
        errorMessage.includes('ERR_MODULE_NOT_FOUND') ||
        errorMessage.includes('is not defined') ||
        errorMessage.includes('NODE_ENV') ||
        errorMessage.includes('__CONFIG__')
      ) {
        console.warn(`Config file ${filepath} has missing dependencies or requires setup:`, errorMessage);
        return null;
      }

      // For other errors, still return null but don't log as warning
      // as these might be expected for some config files
      return null;
    } finally {
      // Restore original NODE_ENV
      if (originalNodeEnv !== undefined) {
        process.env.NODE_ENV = originalNodeEnv;
      } else {
        delete process.env.NODE_ENV;
      }
    }
  } catch (error) {
    console.warn(`Failed to parse config file ${filepath}:`, error);
    return null;
  }
}

/**
 * Parses a configuration file based on its extension and content
 * @param filepath - The absolute path to the file
 * @returns Promise<any> - The parsed content or null if parsing fails
 */
export async function parseFile(filepath: string): Promise<any> {
  try {
    // Handle .env files
    if (filepath.endsWith('.env') || filepath.includes('.env.')) {
      try {
        const result = dotenvParse({ path: filepath });
        return result.parsed || {};
      } catch (error) {
        console.warn(`Failed to parse .env file ${filepath}:`, error);
        return {};
      }
    }

    // Handle JSON files
    if (filepath.endsWith('.json')) {
      try {
        const content = readFileSync(filepath, 'utf8');
        return safeJsonParse(content);
      } catch (error) {
        console.warn(`Failed to read JSON file ${filepath}:`, error);
        return null;
      }
    }

    // Handle YAML files
    if (filepath.endsWith('.yaml') || filepath.endsWith('.yml')) {
      try {
        const content = readFileSync(filepath, 'utf8');
        return safeYamlParse(content);
      } catch (error) {
        console.warn(`Failed to read YAML file ${filepath}:`, error);
        return null;
      }
    }

    // Handle JavaScript/TypeScript config files
    if (/\.(js|mjs|ts|cjs)$/.test(filepath)) {
      return await safeConfigImport(filepath);
    }

    // Handle other config files that might be JSON-like
    if (filepath.endsWith('.config.js') || filepath.endsWith('.config.ts') ||
        filepath.endsWith('.config.mjs') || filepath.endsWith('.config.cjs')) {
      return await safeConfigImport(filepath);
    }

    // Fallback: try to read as JSON for any remaining files
    try {
      const content = readFileSync(filepath, 'utf8');
      return safeJsonParse(content);
    } catch (error) {
      console.warn(`Failed to read file ${filepath}:`, error);
      return null;
    }
  } catch (error) {
    console.warn(`Error parsing file ${filepath}:`, error);
    return null;
  }
}
