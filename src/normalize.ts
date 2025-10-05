import { ParsedConfigFile } from './parse.js';

/**
 * Normalized configuration structure
 */
export interface NormalizedConfigs {
  env?: Record<string, any>;
  lint?: Record<string, any>;
  build?: Record<string, any>;
  types?: Record<string, any>;
  package?: Record<string, any>;
  test?: Record<string, any>;
  style?: Record<string, any>;
  misc?: Record<string, any>;
  [category: string]: Record<string, any> | undefined;
}

/**
 * Normalizes parsed configuration files into a structured format
 * @param filesData - Array of parsed configuration file data
 * @returns NormalizedConfigs - Structured configuration object
 */
export function normalizeConfigs(filesData: ParsedConfigFile[]): NormalizedConfigs {
  const result: NormalizedConfigs = {};

  for (const fileData of filesData) {
    const { category, name, content, path } = fileData;

    // Skip files that failed to parse
    if (content === null || content === undefined) {
      continue;
    }

    // Initialize category if it doesn't exist
    if (!result[category]) {
      result[category] = {};
    }

    // Add the configuration with a clean name
    const cleanName = name.replace(/\.config$/, '').replace(/\.json$/, '');

    if (category === 'env') {
      // For environment files, merge the key-value pairs
      if (typeof content === 'object' && content !== null) {
        result[category] = {
          ...result[category],
          ...content
        };
      }
    } else {
      // For other files, store the full parsed content
      result[category]![cleanName] = content;
    }
  }

  return result;
}
