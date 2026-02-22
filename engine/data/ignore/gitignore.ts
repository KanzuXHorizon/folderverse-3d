/**
 * Gitignore Parser and Matcher
 * Implements standard gitignore pattern matching
 */

export interface GitignorePattern {
  pattern: string;
  isNegation: boolean;
  isDirectoryOnly: boolean;
  isAbsolute: boolean;
  segments: string[];
  regex: RegExp;
}

export class GitignoreParser {
  private patterns: GitignorePattern[] = [];

  constructor(content: string = '') {
    if (content) {
      this.parse(content);
    }
  }

  /**
   * Parse gitignore content
   */
  parse(content: string): void {
    const lines = content.split(/\r?\n/);
    
    for (const line of lines) {
      const trimmed = line.trim();
      
      // Skip empty lines and comments
      if (!trimmed || trimmed.startsWith('#')) continue;
      
      this.patterns.push(this.parsePattern(trimmed));
    }
  }

  /**
   * Parse a single pattern
   */
  private parsePattern(pattern: string): GitignorePattern {
    let cleanPattern = pattern;
    
    // Check for negation
    const isNegation = cleanPattern.startsWith('!');
    if (isNegation) {
      cleanPattern = cleanPattern.slice(1);
    }
    
    // Check for directory-only
    const isDirectoryOnly = cleanPattern.endsWith('/');
    if (isDirectoryOnly) {
      cleanPattern = cleanPattern.slice(0, -1);
    }
    
    // Check for absolute path
    const isAbsolute = cleanPattern.startsWith('/');
    if (isAbsolute) {
      cleanPattern = cleanPattern.slice(1);
    }
    
    const segments = cleanPattern.split('/').filter(Boolean);
    const regex = this.patternToRegex(cleanPattern, isAbsolute, isDirectoryOnly);
    
    return {
      pattern: cleanPattern,
      isNegation,
      isDirectoryOnly,
      isAbsolute,
      segments,
      regex,
    };
  }

  /**
   * Convert gitignore pattern to regex
   */
  private patternToRegex(pattern: string, isAbsolute: boolean, isDirectoryOnly: boolean): RegExp {
    let regexStr = '';
    
    // Handle absolute patterns
    if (isAbsolute) {
      regexStr = '^';
    } else {
      // Pattern can match at any level
      regexStr = '(^|/)';
    }
    
    // Escape special regex characters except * and ?
    const escaped = pattern
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      .replace(/\*\*/g, '###GLOBSTAR###')
      .replace(/\*/g, '[^/]*')
      .replace(/\?/g, '[^/]')
      .replace(/###GLOBSTAR###/g, '.*');
    
    regexStr += escaped;
    
    // Directory-only patterns should match directories (end with /)
    if (isDirectoryOnly) {
      regexStr += '(/|$)';
    } else {
      // File patterns can match files or as part of path
      regexStr += '($|/)';
    }
    
    return new RegExp(regexStr, 'i');
  }

  /**
   * Check if a path should be ignored
   */
  shouldIgnore(filePath: string, isDirectory: boolean = false): boolean {
    const normalizedPath = filePath.replace(/\\/g, '/').replace(/^\//, '');
    let ignored = false;
    
    for (const pattern of this.patterns) {
      const matches = this.matchesPattern(normalizedPath, pattern, isDirectory);
      
      if (matches) {
        if (pattern.isNegation) {
          ignored = false;
        } else {
          ignored = true;
        }
      }
    }
    
    return ignored;
  }

  /**
   * Check if path matches a specific pattern
   */
  private matchesPattern(filePath: string, pattern: GitignorePattern, isDirectory: boolean): boolean {
    // Directory-only patterns only match directories
    if (pattern.isDirectoryOnly && !isDirectory) {
      return false;
    }
    
    // Test against the regex
    return pattern.regex.test(filePath);
  }

  /**
   * Get all patterns
   */
  getPatterns(): GitignorePattern[] {
    return [...this.patterns];
  }

  /**
   * Add a pattern programmatically
   */
  addPattern(pattern: string): void {
    this.patterns.push(this.parsePattern(pattern));
  }

  /**
   * Clear all patterns
   */
  clear(): void {
    this.patterns = [];
  }
}

/**
 * Simple glob matcher for exclude patterns
 */
export class GlobMatcher {
  private patterns: { pattern: string; regex: RegExp }[] = [];

  constructor(patterns: string[] = []) {
    for (const pattern of patterns) {
      this.addPattern(pattern);
    }
  }

  addPattern(pattern: string): void {
    const regex = this.globToRegex(pattern);
    this.patterns.push({ pattern, regex });
  }

  private globToRegex(pattern: string): RegExp {
    // Handle special cases
    if (pattern === '**') return /.*/;
    if (pattern === '*') return /[^/]*/;
    
    let regexStr = '^';
    let i = 0;
    
    while (i < pattern.length) {
      const c = pattern[i];
      
      if (c === '*') {
        if (pattern[i + 1] === '*') {
          // ** matches any path segments
          regexStr += '.*';
          i += 2;
        } else {
          // * matches anything except /
          regexStr += '[^/]*';
          i++;
        }
      } else if (c === '?') {
        regexStr += '[^/]';
        i++;
      } else if (c === '[') {
        // Character class
        const end = pattern.indexOf(']', i);
        if (end === -1) {
          regexStr += '\\[';
          i++;
        } else {
          regexStr += pattern.slice(i, end + 1);
          i = end + 1;
        }
      } else if (c === '{') {
        // Brace expansion
        const end = pattern.indexOf('}', i);
        if (end === -1) {
          regexStr += '\\{';
          i++;
        } else {
          const options = pattern.slice(i + 1, end).split(',');
          regexStr += '(' + options.map(o => o.trim().replace(/[.+^${}()|[\]\\]/g, '\\$&')).join('|') + ')';
          i = end + 1;
        }
      } else {
        // Escape regex special characters
        regexStr += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
        i++;
      }
    }
    
    regexStr += '$';
    return new RegExp(regexStr, 'i');
  }

  matches(filePath: string): boolean {
    const normalizedPath = filePath.replace(/\\/g, '/');
    return this.patterns.some(p => p.regex.test(normalizedPath) || p.regex.test(normalizedPath.split('/').pop() || ''));
  }

  shouldExclude(filePath: string): boolean {
    return this.matches(filePath);
  }
}

/**
 * Combined ignore checker that handles both gitignore and custom patterns
 */
export class IgnoreChecker {
  private gitignoreParser: GitignoreParser;
  private globMatcher: GlobMatcher;
  private customExcludePatterns: GlobMatcher;

  constructor(options: {
    gitignoreContent?: string;
    customPatterns?: string[];
    useDefaultExcludes?: boolean;
  } = {}) {
    this.gitignoreParser = new GitignoreParser(options.gitignoreContent || '');
    this.globMatcher = new GlobMatcher();
    this.customExcludePatterns = new GlobMatcher(options.customPatterns || []);
    
    if (options.useDefaultExcludes !== false) {
      // Add default excludes
      const defaults = [
        'node_modules', '.git', 'dist', 'build', '.next', 'out',
        'coverage', '.cache', '.turbo', '.vercel', '*.log', '.DS_Store'
      ];
      defaults.forEach(d => this.globMatcher.addPattern(d));
    }
  }

  shouldIgnore(filePath: string, isDirectory: boolean = false, respectGitignore: boolean = true): boolean {
    // Check custom patterns first
    if (this.customExcludePatterns.shouldExclude(filePath)) {
      return true;
    }
    
    // Check default patterns
    if (this.globMatcher.shouldExclude(filePath)) {
      return true;
    }
    
    // Check gitignore
    if (respectGitignore && this.gitignoreParser.shouldIgnore(filePath, isDirectory)) {
      return true;
    }
    
    return false;
  }

  setGitignoreContent(content: string): void {
    this.gitignoreParser.clear();
    this.gitignoreParser.parse(content);
  }

  addCustomPattern(pattern: string): void {
    this.customExcludePatterns.addPattern(pattern);
  }
}
