import { discoverConfigFiles } from './discover.js';
import { categorizeFile } from './categorize.js';
import { parseFile, ParsedConfigFile } from './parse.js';
import { normalizeConfigs, NormalizedConfigs } from './normalize.js';
import { categorizeFiles as _categorizeFiles, decategorizeFiles as _decategorizeFiles, listCategorizedFiles as _listCategorizedFiles } from './file-ops.js';

// File operations functions will be exported at the bottom
import chokidar from 'chokidar';

// Cache for storing loaded configurations
let CONFIG_CACHE: NormalizedConfigs = {};

/**
 * Load all configuration files from the specified directory
 * @param baseDir - The base directory to search in (defaults to process.cwd())
 * @returns Promise<NormalizedConfigs> - All discovered and parsed configurations
 */
async function loadConfigs(baseDir: string = process.cwd()): Promise<NormalizedConfigs> {
  try {
    const files = await discoverConfigFiles(baseDir);
    const parsed: ParsedConfigFile[] = [];

    for (const file of files) {
      const absolutePath = `${baseDir}/${file}`;
      const name = file.split('/').pop()?.replace(/\.\w+$/, '') || 'unknown';
      const category = categorizeFile(file);

      try {
        const content = await parseFile(absolutePath);
        parsed.push({ path: file, name, category, content });
      } catch (error) {
        console.warn(`Failed to parse ${file}:`, error);
      }
    }

    CONFIG_CACHE = normalizeConfigs(parsed);
    return CONFIG_CACHE;
  } catch (error) {
    console.error('Error loading configurations:', error);
    return {};
  }
}

/**
 * Get configurations for a specific category or all configurations
 * @param category - Optional category name (e.g., 'env', 'build', 'lint')
 * @returns NormalizedConfigs or category-specific configs
 */
function getConfig(category?: string): NormalizedConfigs | Record<string, any> {
  if (category) {
    return CONFIG_CACHE[category] || {};
  }
  return CONFIG_CACHE;
}

/**
 * Get a specific configuration file by name
 * @param filename - The name of the configuration file
 * @returns The parsed configuration or null if not found
 */
function getConfigFile(filename: string): any {
  for (const category of Object.values(CONFIG_CACHE)) {
    if (category && typeof category === 'object') {
      for (const [name, config] of Object.entries(category)) {
        if (name === filename || `${name}.json` === filename || `${name}.config.js` === filename) {
          return config;
        }
      }
    }
  }
  return null;
}

/**
 * Get all configuration files in a specific category
 * @param category - The category name
 * @returns Record of configuration files in the category
 */
function getCategoryFiles(category: string): Record<string, any> {
  return CONFIG_CACHE[category] || {};
}

/**
 * Watch for configuration file changes and reload when files are modified
 * @param callback - Function called when configurations are updated
 * @param baseDir - Base directory to watch (defaults to process.cwd())
 * @returns chokidar.FSWatcher - The file watcher instance
 */
function watchConfigs(
  callback: (configs: NormalizedConfigs) => void,
  baseDir: string = process.cwd()
): chokidar.FSWatcher {
  const watcher = chokidar.watch([
    '**/*.{config.js,config.mjs,config.ts,config.json}',
    '**/*.{env,env.local,env.development,env.production}',
    'tsconfig*.json',
    'package.json',
    'eslint.config.*',
    'prettier.config.*',
    'webpack.config.*',
    'babel.config.*',
    'next.config.*',
    'vite.config.*',
    'rollup.config.*',
    'jest.config.*',
    'tailwind.config.*',
    'postcss.config.*',
    'stylelint.config.*',
    '*.config.yaml',
    '*.config.yml'
  ], {
    cwd: baseDir,
    ignored: ['**/node_modules/**', '**/dist/**', '**/.git/**', '**/coverage/**'],
    persistent: true,
    ignoreInitial: true
  });

  watcher.on('change', async (changedPath) => {
    try {
      console.log(`Configuration file changed: ${changedPath}`);
      await loadConfigs(baseDir);
      callback(CONFIG_CACHE);
    } catch (error) {
      console.error('Error reloading configurations after file change:', error);
    }
  });

  watcher.on('add', async (addedPath) => {
    try {
      console.log(`Configuration file added: ${addedPath}`);
      await loadConfigs(baseDir);
      callback(CONFIG_CACHE);
    } catch (error) {
      console.error('Error reloading configurations after file addition:', error);
    }
  });

  watcher.on('unlink', async (removedPath) => {
    try {
      console.log(`Configuration file removed: ${removedPath}`);
      await loadConfigs(baseDir);
      callback(CONFIG_CACHE);
    } catch (error) {
      console.error('Error reloading configurations after file removal:', error);
    }
  });

  return watcher;
}

/**
 * Export configuration tree in different formats
 * @param format - The output format ('json' or 'yaml')
 * @returns string - Formatted configuration string
 */
function exportConfigTree(format: 'json' | 'yaml' = 'json'): string {
  if (format === 'yaml') {
    const yaml = require('yaml');
    return yaml.stringify(CONFIG_CACHE);
  }
  return JSON.stringify(CONFIG_CACHE, null, 2);
}

// Export all functions
export {
  loadConfigs,
  getConfig,
  watchConfigs,
  exportConfigTree,
  getConfigFile,
  getCategoryFiles,
  _categorizeFiles as categorizeFiles,
  _decategorizeFiles as decategorizeFiles,
  _listCategorizedFiles as listCategorizedFiles
};