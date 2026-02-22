import { describe, it, expect } from 'vitest';
import { GitignoreParser, GlobMatcher, IgnoreChecker } from '@/engine/data/ignore/gitignore';

describe('GitignoreParser', () => {
  it('should parse simple patterns', () => {
    const parser = new GitignoreParser('node_modules\n*.log');
    const patterns = parser.getPatterns();
    
    expect(patterns.length).toBe(2);
    expect(patterns[0].pattern).toBe('node_modules');
    expect(patterns[1].pattern).toBe('*.log');
  });

  it('should handle negation patterns', () => {
    const parser = new GitignoreParser('*.log\n!important.log');
    const patterns = parser.getPatterns();
    
    expect(patterns[0].isNegation).toBe(false);
    expect(patterns[1].isNegation).toBe(true);
  });

  it('should handle directory-only patterns', () => {
    const parser = new GitignoreParser('build/');
    const patterns = parser.getPatterns();
    
    expect(patterns[0].isDirectoryOnly).toBe(true);
  });

  it('should ignore comments and empty lines', () => {
    const parser = new GitignoreParser('# This is a comment\n\n*.log');
    const patterns = parser.getPatterns();
    
    expect(patterns.length).toBe(1);
  });

  it('should match simple patterns', () => {
    const parser = new GitignoreParser('node_modules');
    
    expect(parser.shouldIgnore('node_modules', true)).toBe(true);
    expect(parser.shouldIgnore('node_modules/package.json', false)).toBe(true);
    expect(parser.shouldIgnore('src/index.ts', false)).toBe(false);
  });

  it('should match glob patterns', () => {
    const parser = new GitignoreParser('*.log');
    
    expect(parser.shouldIgnore('debug.log', false)).toBe(true);
    expect(parser.shouldIgnore('error.log', false)).toBe(true);
    expect(parser.shouldIgnore('app.ts', false)).toBe(false);
  });

  it('should handle negation correctly', () => {
    const parser = new GitignoreParser('*.log\n!important.log');
    
    expect(parser.shouldIgnore('debug.log', false)).toBe(true);
    expect(parser.shouldIgnore('important.log', false)).toBe(false);
  });
});

describe('GlobMatcher', () => {
  it('should match simple globs', () => {
    const matcher = new GlobMatcher(['*.log', 'temp/*']);
    
    expect(matcher.matches('debug.log')).toBe(true);
    expect(matcher.matches('temp/file.txt')).toBe(true);
    expect(matcher.matches('app.ts')).toBe(false);
  });

  it('should match double-star patterns', () => {
    const matcher = new GlobMatcher(['node_modules/**']);
    
    expect(matcher.matches('node_modules/package.json')).toBe(true);
    expect(matcher.matches('node_modules/.bin/eslint')).toBe(true);
  });

  it('should match brace expansion', () => {
    const matcher = new GlobMatcher(['*.{js,ts}']);
    
    expect(matcher.matches('app.js')).toBe(true);
    expect(matcher.matches('app.ts')).toBe(true);
    expect(matcher.matches('app.css')).toBe(false);
  });
});

describe('IgnoreChecker', () => {
  it('should combine multiple ignore sources', () => {
    const checker = new IgnoreChecker({
      gitignoreContent: '*.log',
      customPatterns: ['temp'],
      useDefaultExcludes: false,
    });
    
    expect(checker.shouldIgnore('debug.log', false, true)).toBe(true);
    expect(checker.shouldIgnore('temp/file.txt', false, true)).toBe(true);
    expect(checker.shouldIgnore('app.ts', false, true)).toBe(false);
  });

  it('should respect respectGitignore flag', () => {
    const checker = new IgnoreChecker({
      gitignoreContent: '*.log',
      useDefaultExcludes: false,
    });
    
    expect(checker.shouldIgnore('debug.log', false, true)).toBe(true);
    expect(checker.shouldIgnore('debug.log', false, false)).toBe(false);
  });

  it('should use default excludes when enabled', () => {
    const checker = new IgnoreChecker({
      useDefaultExcludes: true,
    });
    
    expect(checker.shouldIgnore('node_modules', true, false)).toBe(true);
    expect(checker.shouldIgnore('.git', true, false)).toBe(true);
  });
});
