/**
 * @fileoverview Tests for MemFileSystem (Async) - In-Memory Filesystem Adapter
 * 
 * Tests comprehensive async filesystem operations for the promises-based memory adapter:
 * - Basic async file operations (read, write, delete)
 * - Directory operations (create, delete, list)
 * - File stats and metadata
 * - Error handling and edge cases
 * - Memory isolation between tests
 * - Promise-based async patterns
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { MemFileSystem } from '../src/promises/memory';

describe('MemFileSystem (Async)', () => {
  let memFs: MemFileSystem;

  beforeEach(() => {
    memFs = new MemFileSystem();
  });

  afterEach(async () => {
    // Clean up in-memory filesystem after each test
    try {
      await memFs.clear('/');
    } catch {
      // Ignore cleanup errors
    }
  });

  describe('Async File Operations', () => {
    it('should write and read a file asynchronously', async () => {
      const filePath = '/test.txt';
      const content = 'Hello, Async World!';

      await memFs.writeFile(filePath, content);
      const readContent = await memFs.readFile(filePath);

      expect(readContent).toBe(content);
    });

    it('should check if file exists asynchronously', async () => {
      const filePath = '/exists.txt';
      
      expect(await memFs.exists(filePath)).toBe(false);
      
      await memFs.writeFile(filePath, 'content');
      expect(await memFs.exists(filePath)).toBe(true);
    });

    it('should delete a file asynchronously', async () => {
      const filePath = '/delete-me.txt';
      
      await memFs.writeFile(filePath, 'temporary content');
      expect(await memFs.exists(filePath)).toBe(true);
      
      await memFs.deleteFile(filePath);
      expect(await memFs.exists(filePath)).toBe(false);
    });

    it('should handle UTF-8 content correctly', async () => {
      const filePath = '/unicode.txt';
      const content = 'Hello 🌍! Καλησπέρα! こんにちは! Async version!';

      await memFs.writeFile(filePath, content);
      const readContent = await memFs.readFile(filePath);

      expect(readContent).toBe(content);
    });

    it('should handle empty files', async () => {
      const filePath = '/empty.txt';
      const content = '';

      await memFs.writeFile(filePath, content);
      const readContent = await memFs.readFile(filePath);

      expect(readContent).toBe(content);
    });

    it('should handle large content asynchronously', async () => {
      const filePath = '/large.txt';
      const content = 'x'.repeat(10000); // 10KB of content

      await memFs.writeFile(filePath, content);
      const readContent = await memFs.readFile(filePath);

      expect(readContent).toBe(content);
      expect(readContent.length).toBe(10000);
    });
  });

  describe('Async Directory Operations', () => {
    it('should create directories automatically when writing files', async () => {
      const filePath = '/nested/deep/file.txt';
      const content = 'nested async content';

      await memFs.writeFile(filePath, content);
      
      expect(await memFs.exists('/nested')).toBe(true);
      expect(await memFs.exists('/nested/deep')).toBe(true);
      expect(await memFs.exists(filePath)).toBe(true);
      expect(await memFs.readFile(filePath)).toBe(content);
    });

    it('should ensure directory exists asynchronously', async () => {
      const dirPath = '/test/directory';
      
      expect(await memFs.exists(dirPath)).toBe(false);
      
      await memFs.ensureDir(dirPath);
      expect(await memFs.exists(dirPath)).toBe(true);
    });

    it('should delete directory recursively', async () => {
      // Create nested structure
      await memFs.writeFile('/dir/subdir/file1.txt', 'content1');
      await memFs.writeFile('/dir/subdir/file2.txt', 'content2');
      await memFs.writeFile('/dir/file3.txt', 'content3');

      expect(await memFs.exists('/dir')).toBe(true);
      expect(await memFs.exists('/dir/subdir')).toBe(true);
      
      await memFs.deleteDir('/dir');
      expect(await memFs.exists('/dir')).toBe(false);
    });

    it('should read directory contents asynchronously', async () => {
      // Create test files
      await memFs.writeFile('/testdir/file1.txt', 'content1');
      await memFs.writeFile('/testdir/file2.txt', 'content2');
      await memFs.ensureDir('/testdir/subdir');

      const entries = await memFs.readDir('/testdir');
      
      expect(entries).toHaveLength(3);
      expect(entries).toContain('file1.txt');
      expect(entries).toContain('file2.txt');
      expect(entries).toContain('subdir');
    });

    it('should handle empty directories', async () => {
      await memFs.ensureDir('/empty-dir');
      const entries = await memFs.readDir('/empty-dir');
      
      expect(entries).toHaveLength(0);
    });
  });

  describe('Async File Stats and Metadata', () => {
    it('should get file stats asynchronously', async () => {
      const filePath = '/stats-test.txt';
      const content = 'test content for async stats';

      await memFs.writeFile(filePath, content);
      const stats = await memFs.stat(filePath);

      expect(stats.isFile()).toBe(true);
      expect(stats.isDirectory()).toBe(false);
      expect(stats.size).toBeGreaterThan(0);
      expect(stats.mtime).toBeInstanceOf(Date);
      expect(stats.ctime).toBeInstanceOf(Date);
      expect(stats.atime).toBeInstanceOf(Date);
    });

    it('should get directory stats asynchronously', async () => {
      const dirPath = '/stats-dir';
      
      await memFs.ensureDir(dirPath);
      const stats = await memFs.stat(dirPath);

      expect(stats.isFile()).toBe(false);
      expect(stats.isDirectory()).toBe(true);
    });

    it('should change file permissions asynchronously', async () => {
      const filePath = '/chmod-test.txt';
      
      await memFs.writeFile(filePath, 'content');
      
      // This should not throw
      await expect(memFs.chmod(filePath, 0o644)).resolves.toBeUndefined();
    });
  });

  describe('Async Error Handling', () => {
    it('should reject when reading non-existent file', async () => {
      await expect(memFs.readFile('/non-existent.txt'))
        .rejects.toThrow('Failed to read file');
    });

    it('should reject when getting stats for non-existent path', async () => {
      await expect(memFs.stat('/non-existent'))
        .rejects.toThrow();
    });

    it('should reject when reading non-existent directory', async () => {
      await expect(memFs.readDir('/non-existent-dir'))
        .rejects.toThrow('Failed to read directory');
    });

    it('should reject when deleting non-existent file', async () => {
      await expect(memFs.deleteFile('/non-existent.txt'))
        .rejects.toThrow('Failed to delete file');
    });

    it('should not reject when deleting non-existent directory', async () => {
      // This should not throw (idempotent operation)
      await expect(memFs.deleteDir('/non-existent-dir'))
        .resolves.toBeUndefined();
    });
  });

  describe('Memory Isolation', () => {
    it('should share memory space across instances (memfs global behavior)', async () => {
      const memFs1 = new MemFileSystem();
      const memFs2 = new MemFileSystem();

      await memFs1.writeFile('/instance1.txt', 'first instance');
      await memFs2.writeFile('/instance2.txt', 'second instance');

      // memfs shares global state across instances
      expect(await memFs1.exists('/instance1.txt')).toBe(true);
      expect(await memFs1.exists('/instance2.txt')).toBe(true);
      
      expect(await memFs2.exists('/instance1.txt')).toBe(true);
      expect(await memFs2.exists('/instance2.txt')).toBe(true);
    });

    it('should clear specific directory paths', async () => {
      await memFs.writeFile('/keep/file1.txt', 'keep this');
      await memFs.writeFile('/clear/file2.txt', 'clear this');
      await memFs.writeFile('/clear/nested/file3.txt', 'clear this too');

      await memFs.clear('/clear');

      expect(await memFs.exists('/keep/file1.txt')).toBe(true);
      expect(await memFs.exists('/clear')).toBe(false);
    });
  });

  describe('Concurrent Operations', () => {
    it('should handle concurrent file writes', async () => {
      const promises: Promise<void>[] = [];
      
      for (let i = 0; i < 10; i++) {
        promises.push(
          memFs.writeFile(`/concurrent-${i}.txt`, `content-${i}`)
        );
      }

      await Promise.all(promises);

      // Verify all files were written
      for (let i = 0; i < 10; i++) {
        expect(await memFs.exists(`/concurrent-${i}.txt`)).toBe(true);
        expect(await memFs.readFile(`/concurrent-${i}.txt`)).toBe(`content-${i}`);
      }
    });

    it('should handle concurrent directory operations', async () => {
      const promises: Promise<void>[] = [];
      
      for (let i = 0; i < 5; i++) {
        promises.push(memFs.ensureDir(`/concurrent-dir-${i}`));
      }

      await Promise.all(promises);

      // Verify all directories were created
      for (let i = 0; i < 5; i++) {
        expect(await memFs.exists(`/concurrent-dir-${i}`)).toBe(true);
      }
    });

    it('should handle mixed concurrent operations', async () => {
      const operations = [
        memFs.writeFile('/mixed1.txt', 'content1'),
        memFs.ensureDir('/mixed-dir'),
        memFs.writeFile('/mixed-dir/nested.txt', 'nested content'),
        memFs.writeFile('/mixed2.txt', 'content2'),
      ];

      await Promise.all(operations);

      expect(await memFs.readFile('/mixed1.txt')).toBe('content1');
      expect(await memFs.exists('/mixed-dir')).toBe(true);
      expect(await memFs.readFile('/mixed-dir/nested.txt')).toBe('nested content');
      expect(await memFs.readFile('/mixed2.txt')).toBe('content2');
    });
  });

  describe('Path Handling', () => {
    it('should handle root-level files', async () => {
      await memFs.writeFile('/root-file.txt', 'root async content');
      expect(await memFs.readFile('/root-file.txt')).toBe('root async content');
    });

    it('should handle deeply nested paths', async () => {
      const deepPath = '/level1/level2/level3/level4/deep-async-file.txt';
      await memFs.writeFile(deepPath, 'deep async content');
      expect(await memFs.readFile(deepPath)).toBe('deep async content');
    });

    it('should handle paths with special characters', async () => {
      const specialPath = '/special async chars!@#$%^&()_+-={}[]|;:\'",.<>?/file.txt';
      await memFs.writeFile(specialPath, 'special async content');
      expect(await memFs.readFile(specialPath)).toBe('special async content');
    });
  });

  describe('Content Types', () => {
    it('should handle JSON content asynchronously', async () => {
      const filePath = '/async-data.json';
      const jsonData = { 
        name: 'async test', 
        value: 42, 
        nested: { array: [1, 2, 3] },
        timestamp: new Date().toISOString()
      };
      const content = JSON.stringify(jsonData, null, 2);

      await memFs.writeFile(filePath, content);
      const readContent = await memFs.readFile(filePath);
      const parsedData = JSON.parse(readContent);

      expect(parsedData).toEqual(jsonData);
    });

    it('should handle multiline content', async () => {
      const filePath = '/async-multiline.txt';
      const content = `Async Line 1
Async Line 2
Async Line 3
With some tabs	and spaces in async mode`;

      await memFs.writeFile(filePath, content);
      const readContent = await memFs.readFile(filePath);

      expect(readContent).toBe(content);
    });

    it('should handle binary-like content', async () => {
      const filePath = '/async-binary.txt';
      const content = '\x00\x01\x02\x03\xFF\xFE\xFD';

      await memFs.writeFile(filePath, content);
      const readContent = await memFs.readFile(filePath);

      expect(readContent).toBe(content);
    });
  });

  describe('Promise Patterns', () => {
    it('should work with async/await', async () => {
      const filePath = '/async-await.txt';
      const content = 'Testing async/await pattern';

      await memFs.writeFile(filePath, content);
      const result = await memFs.readFile(filePath);

      expect(result).toBe(content);
    });

    it('should work with Promise.then()', () => {
      const filePath = '/promise-then.txt';
      const content = 'Testing Promise.then() pattern';

      return memFs.writeFile(filePath, content)
        .then(() => memFs.readFile(filePath))
        .then((result) => {
          expect(result).toBe(content);
        });
    });

    it('should work with Promise.all() for batch operations', async () => {
      const files = [
        { path: '/batch1.txt', content: 'batch content 1' },
        { path: '/batch2.txt', content: 'batch content 2' },
        { path: '/batch3.txt', content: 'batch content 3' },
      ];

      // Write all files concurrently
      await Promise.all(
        files.map(file => memFs.writeFile(file.path, file.content))
      );

      // Read all files concurrently
      const results = await Promise.all(
        files.map(file => memFs.readFile(file.path))
      );

      expect(results).toEqual(['batch content 1', 'batch content 2', 'batch content 3']);
    });

    it('should handle Promise rejection chains', async () => {
      await expect(
        memFs.readFile('/non-existent.txt')
          .catch(error => {
            expect(error.message).toContain('Failed to read file');
            throw new Error('Handled and re-thrown');
          })
      ).rejects.toThrow('Handled and re-thrown');
    });
  });
});
