module.exports = {
  testEnvironment: '<rootDir>/tests/browser.cjs',
  setupFilesAfterEnv: ['<rootDir>/tests/setup.cjs'],
  roots: ['<rootDir>/src'],
  testMatch: ['**/*.test.ts', '**/*.test.tsx'],
  clearMocks: true,
  restoreMocks: true,
  transform: { '^.+\\.tsx?$': '<rootDir>/tests/transform.cjs' },
  moduleNameMapper: { '^<context>$': '<rootDir>/tests/context.cjs', '\\.(jpe?g|png|avif|webp|woff2|mp4)$': '<rootDir>/tests/asset.cjs' },
  coverageProvider: 'v8',
  coverageThreshold: { global: { lines: 80, statements: 80, functions: 60, branches: 60 } },
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.test.{ts,tsx}', '!src/**/*.d.ts'],
  coverageReporters: ['text', 'html', 'json-summary', 'lcovonly'],
}
