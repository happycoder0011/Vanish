/**
 * Configuration file category patterns
 */
const CATEGORY_PATTERNS: Record<string, RegExp[]> = {
  env: [
    /\.env(\..*)?$/,
    /^env\./
  ],
  lint: [
    /eslint/i,
    /prettier/i,
    /stylelint/i,
    /\.eslintrc/i,
    /prettier\.config/i,
    /stylelint\.config/i
  ],
  build: [
    /webpack/i,
    /babel/i,
    /next/i,
    /vite/i,
    /rollup/i,
    /parcel/i,
    /gulp/i,
    /grunt/i,
    /webpack\.config/i,
    /babel\.config/i,
    /next\.config/i,
    /vite\.config/i,
    /rollup\.config/i,
    /gulpfile/i,
    /gruntfile/i
  ],
  types: [
    /tsconfig/i,
    /jsconfig/i,
    /tsconfig\.json/i,
    /jsconfig\.json/i
  ],
  package: [
    /package\.json/i
  ],
  test: [
    /jest/i,
    /vitest/i,
    /mocha/i,
    /karma/i,
    /cypress/i,
    /playwright/i,
    /jest\.config/i,
    /vitest\.config/i,
    /mocha\.opts/i,
    /karma\.config/i,
    /cypress\.config/i,
    /playwright\.config/i
  ],
  style: [
    /tailwind/i,
    /postcss/i,
    /sass/i,
    /scss/i,
    /less/i,
    /tailwind\.config/i,
    /postcss\.config/i
  ]
};

/**
 * Categorizes a configuration file based on its path and filename
 * @param filepath - The file path to categorize
 * @returns string - The category name
 */
export function categorizeFile(filepath: string): string {
  // Extract filename for pattern matching
  const filename = filepath.split('/').pop() || '';

  for (const [category, patterns] of Object.entries(CATEGORY_PATTERNS)) {
    // Check both filepath and filename against patterns
    const targetString = `${filepath}:${filename}`;

    if (patterns.some((pattern) => pattern.test(targetString))) {
      return category;
    }
  }

  return 'misc';
}
