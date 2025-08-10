/**
 * @fileoverview Tests for MemFileSystem (Sync) - In-Memory Filesystem Adapter
 * 
 * Tests comprehensive filesystem operations for the synchronous memory adapter:
 * - Basic file operations (read, write, delete)
 * - Directory operations (create, delete, list)
 * - File stats and metadata
 * - Error handling and edge cases
 * - Memory isolation between tests
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { MemFileSystem } from '../src/memory';

describe('MemFileSystem (Sync)', () => {
  let memFs: MemFileSystem;

  beforeEach(() => {
    memFs = new MemFileSystem();
  });

  afterEach(() => {
    // Clean up in-memory filesystem after each test
    try {
      memFs.clear('/');
    } catch {
      // Ignore cleanup errors
    }
  });

  describe('File Operations', () => {
    it('should write and read a file', () => {
      const filePath = '/test.txt';
      const content = 'Hello, World!';

      memFs.writeFileSync(filePath, content);
      const readContent = memFs.readFileSync(filePath);

      expect(readContent).toBe(content);
    });

    it('should check if file exists', () => {
      const filePath = '/exists.txt';
      
      expect(memFs.existsSync(filePath)).toBe(false);
      
      memFs.writeFileSync(filePath, 'content');
      expect(memFs.existsSync(filePath)).toBe(true);
    });

    it('should delete a file', () => {
      const filePath = '/delete-me.txt';
      
      memFs.writeFileSync(filePath, 'temporary content');
      expect(memFs.existsSync(filePath)).toBe(true);
      
      memFs.deleteFileSync(filePath);
      expect(memFs.existsSync(filePath)).toBe(false);
    });

    it('should handle UTF-8 content correctly', () => {
      const filePath = '/unicode.txt';
      const content = 'Hello 🌍! Καλησπέρα! こんにちは!';

      memFs.writeFileSync(filePath, content);
      const readContent = memFs.readFileSync(filePath);

      expect(readContent).toBe(content);
    });

    it('should handle empty files', () => {
      const filePath = '/empty.txt';
      const content = '';

      memFs.writeFileSync(filePath, content);
      const readContent = memFs.readFileSync(filePath);

      expect(readContent).toBe(content);
    });

    it('should handle large content', () => {
      const filePath = '/large.txt';
      const content = 'x'.repeat(10000); // 10KB of content

      memFs.writeFileSync(filePath, content);
      const readContent = memFs.readFileSync(filePath);

      expect(readContent).toBe(content);
      expect(readContent.length).toBe(10000);
    });
  });

  describe('Directory Operations', () => {
    it('should create directories automatically when writing files', () => {
      const filePath = '/nested/deep/file.txt';
      const content = 'nested content';

      memFs.writeFileSync(filePath, content);
      
      expect(memFs.existsSync('/nested')).toBe(true);
      expect(memFs.existsSync('/nested/deep')).toBe(true);
      expect(memFs.existsSync(filePath)).toBe(true);
      expect(memFs.readFileSync(filePath)).toBe(content);
    });

    it('should ensure directory exists', () => {
      const dirPath = '/test/directory';
      
      expect(memFs.existsSync(dirPath)).toBe(false);
      
      memFs.ensureDirSync(dirPath);
      expect(memFs.existsSync(dirPath)).toBe(true);
    });

    it('should delete directory recursively', () => {
      // Create nested structure
      memFs.writeFileSync('/dir/subdir/file1.txt', 'content1');
      memFs.writeFileSync('/dir/subdir/file2.txt', 'content2');
      memFs.writeFileSync('/dir/file3.txt', 'content3');

      expect(memFs.existsSync('/dir')).toBe(true);
      expect(memFs.existsSync('/dir/subdir')).toBe(true);
      
      memFs.deleteDirSync('/dir');
      expect(memFs.existsSync('/dir')).toBe(false);
    });

    it('should read directory contents', () => {
      // Create test files
      memFs.writeFileSync('/testdir/file1.txt', 'content1');
      memFs.writeFileSync('/testdir/file2.txt', 'content2');
      memFs.ensureDirSync('/testdir/subdir');

      const entries = memFs.readDirSync('/testdir');
      
      expect(entries).toHaveLength(3);
      expect(entries).toContain('file1.txt');
      expect(entries).toContain('file2.txt');
      expect(entries).toContain('subdir');
    });

    it('should handle empty directories', () => {
      memFs.ensureDirSync('/empty-dir');
      const entries = memFs.readDirSync('/empty-dir');
      
      expect(entries).toHaveLength(0);
    });
  });

  describe('File Stats and Metadata', () => {
    it('should get file stats', () => {
      const filePath = '/stats-test.txt';
      const content = 'test content for stats';

      memFs.writeFileSync(filePath, content);
      const stats = memFs.stat(filePath);

      expect(stats.isFile()).toBe(true);
      expect(stats.isDirectory()).toBe(false);
      expect(stats.size).toBeGreaterThan(0);
      expect(stats.mtime).toBeInstanceOf(Date);
      expect(stats.ctime).toBeInstanceOf(Date);
      expect(stats.atime).toBeInstanceOf(Date);
    });

    it('should get directory stats', () => {
      const dirPath = '/stats-dir';
      
      memFs.ensureDirSync(dirPath);
      const stats = memFs.stat(dirPath);

      expect(stats.isFile()).toBe(false);
      expect(stats.isDirectory()).toBe(true);
    });

    it('should change file permissions', () => {
      const filePath = '/chmod-test.txt';
      
      memFs.writeFileSync(filePath, 'content');
      
      // This should not throw
      expect(() => memFs.chmodSync(filePath, 0o644)).not.toThrow();
    });
  });

  describe('Error Handling', () => {
    it('should throw error when reading non-existent file', () => {
      expect(() => {
        memFs.readFileSync('/non-existent.txt');
      }).toThrow('Failed to read file');
    });

    it('should throw error when getting stats for non-existent path', () => {
      expect(() => {
        memFs.stat('/non-existent');
      }).toThrow();
    });

    it('should throw error when reading non-existent directory', () => {
      expect(() => {
        memFs.readDirSync('/non-existent-dir');
      }).toThrow('Failed to read directory');
    });

    it('should not throw when deleting non-existent file', () => {
      // This should not throw (idempotent operation)
      expect(() => {
        memFs.deleteFileSync('/non-existent.txt');
      }).not.toThrow();
    });

    it('should not throw when deleting non-existent directory', () => {
      // This should not throw (idempotent operation)
      expect(() => {
        memFs.deleteDirSync('/non-existent-dir');
      }).not.toThrow();
    });
  });

  describe('Memory Isolation', () => {
    it('should share memory space across instances (memfs global behavior)', () => {
      const memFs1 = new MemFileSystem();
      const memFs2 = new MemFileSystem();

      memFs1.writeFileSync('/instance1.txt', 'first instance');
      memFs2.writeFileSync('/instance2.txt', 'second instance');

      // memfs shares global state across instances
      expect(memFs1.existsSync('/instance1.txt')).toBe(true);
      expect(memFs1.existsSync('/instance2.txt')).toBe(true);
      
      expect(memFs2.existsSync('/instance1.txt')).toBe(true);
      expect(memFs2.existsSync('/instance2.txt')).toBe(true);
    });

    it('should clear specific directory paths', () => {
      memFs.writeFileSync('/keep/file1.txt', 'keep this');
      memFs.writeFileSync('/clear/file2.txt', 'clear this');
      memFs.writeFileSync('/clear/nested/file3.txt', 'clear this too');

      memFs.clear('/clear');

      expect(memFs.existsSync('/keep/file1.txt')).toBe(true);
      expect(memFs.existsSync('/clear')).toBe(false);
    });
  });

  describe('Path Handling', () => {
    it('should handle root-level files', () => {
      memFs.writeFileSync('/root-file.txt', 'root content');
      expect(memFs.readFileSync('/root-file.txt')).toBe('root content');
    });

    it('should handle deeply nested paths', () => {
      const deepPath = '/level1/level2/level3/level4/deep-file.txt';
      memFs.writeFileSync(deepPath, 'deep content');
      expect(memFs.readFileSync(deepPath)).toBe('deep content');
    });

    it('should handle paths with special characters', () => {
      const specialPath = '/special chars!@#$%^&()_+-={}[]|;:\'",.<>?/file.txt';
      memFs.writeFileSync(specialPath, 'special content');
      expect(memFs.readFileSync(specialPath)).toBe('special content');
    });
  });

  describe('Content Types', () => {
    it('should handle JSON content', () => {
      const filePath = '/data.json';
      const jsonData = { name: 'test', value: 42, nested: { array: [1, 2, 3] } };
      const content = JSON.stringify(jsonData, null, 2);

      memFs.writeFileSync(filePath, content);
      const readContent = memFs.readFileSync(filePath);
      const parsedData = JSON.parse(readContent);

      expect(parsedData).toEqual(jsonData);
    });

    it('should handle multiline content', () => {
      const filePath = '/multiline.txt';
      const content = `Line 1
Line 2
Line 3
With some tabs	and spaces`;

      memFs.writeFileSync(filePath, content);
      const readContent = memFs.readFileSync(filePath);

      expect(readContent).toBe(content);
    });

    it('should handle binary-like content', () => {
      const filePath = '/binary.txt';
      const content = '\x00\x01\x02\x03\xFF\xFE\xFD';

      memFs.writeFileSync(filePath, content);
      const readContent = memFs.readFileSync(filePath);

      expect(readContent).toBe(content);
    });
  });
});
