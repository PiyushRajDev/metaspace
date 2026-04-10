export default {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.ts'],
  moduleNameMapper: {
    '^@metaspace/shared$': '<rootDir>/../../packages/shared/src/index.ts'
  }
}
