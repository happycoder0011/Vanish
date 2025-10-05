import fg from 'fast-glob';

/**
 * Discovers configuration files in the specified directory
 * @param baseDir - The base directory to search in (defaults to process.cwd())
 * @returns Promise<string[]> - Array of file paths relative to baseDir
 */
export async function discoverConfigFiles(baseDir: string = process.cwd()): Promise<string[]> {
  return fg([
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
    '*.config.yml',
    '!node_modules/**',
    '!dist/**',
    '!.git/**',
    '!coverage/**'
  ], {
    cwd: baseDir,
    dot: true,
    followSymbolicLinks: false
  });
}
