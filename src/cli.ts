#!/usr/bin/env node

import { Command } from 'commander';
import { loadConfigs, ConfigReorganizer } from './dist/index.js';

const program = new Command();

program
  .name('config-manager')
  .description('CLI tool for managing configuration files')
  .version('0.1.0');

// Group command
program
  .command('group')
  .description('Group configuration files into organized folders')
  .option('-d, --dry-run', 'Show what would be moved without actually moving files')
  .option('--no-backup', 'Skip creating backup before reorganization')
  .option('-s, --structure <type>', 'Target structure type (grouped|flat)', 'grouped')
  .action(async (options) => {
    console.log('🔍 Discovering configuration files...');

    try {
      const reorganizer = new ConfigReorganizer({
        dryRun: options.dryRun,
        createBackups: options.backup,
        targetStructure: options.structure
      });

      const result = await reorganizer.groupConfigs();

      if (result.moved.length > 0) {
        console.log('\n✅ Files that would be moved:');
        result.moved.forEach(movement => {
          console.log(`  ${movement}`);
        });
      } else {
        console.log('\n📁 No files to move');
      }

      if (result.errors.length > 0) {
        console.log('\n❌ Errors:');
        result.errors.forEach(error => {
          console.log(`  ${error}`);
        });
      }

      if (!options.dryRun) {
        console.log('\n🎯 File reorganization complete!');
      } else {
        console.log('\n🔍 Dry run complete - no files were moved');
      }
    } catch (error) {
      console.error('❌ Failed to group files:', error);
      process.exit(1);
    }
  });

// Ungroup command
program
  .command('ungroup')
  .description('Restore configuration files to their original positions')
  .option('-f, --force', 'Force ungroup even if backup tracking is missing')
  .action(async (options) => {
    console.log('🔄 Restoring files to original positions...');

    try {
      const reorganizer = new ConfigReorganizer();

      // Check if files are currently grouped
      if (!reorganizer.isGrouped()) {
        console.log('📁 Files are not currently grouped');
        return;
      }

      const result = await reorganizer.ungroupConfigs();

      if (result.restored.length > 0) {
        console.log('\n✅ Files restored:');
        result.restored.forEach(restoration => {
          console.log(`  ${restoration}`);
        });
      }

      if (result.errors.length > 0) {
        console.log('\n❌ Errors:');
        result.errors.forEach(error => {
          console.log(`  ${error}`);
        });
      }

      console.log('\n🎯 File restoration complete!');
    } catch (error) {
      console.error('❌ Failed to ungroup files:', error);
      process.exit(1);
    }
  });

// Status command
program
  .command('status')
  .description('Show current configuration file organization status')
  .action(async () => {
    console.log('📊 Configuration file status...\n');

    try {
      // Load current configurations
      const configs = await loadConfigs();

      console.log('📁 Current organization:');
      Object.entries(configs).forEach(([category, files]) => {
        if (files && typeof files === 'object' && Object.keys(files).length > 0) {
          console.log(`  ${category}/ (${Object.keys(files).length} files)`);
          Object.keys(files).forEach(file => {
            console.log(`    - ${file}`);
          });
        }
      });

      // Check reorganization status
      const reorganizer = new ConfigReorganizer();
      const positions = reorganizer.getTrackedPositions();

      if (positions.length > 0) {
        console.log('\n📋 Tracked positions:');
        positions.forEach(pos => {
          if (pos.originalPath !== pos.currentPath) {
            console.log(`  ${pos.originalPath} → ${pos.currentPath}`);
          }
        });
      } else {
        console.log('\n📋 No file movements tracked');
      }
    } catch (error) {
      console.error('❌ Failed to get status:', error);
      process.exit(1);
    }
  });

// Load command (alias for loading configs)
program
  .command('load')
  .description('Load and display configuration files')
  .action(async () => {
    console.log('🔍 Loading configuration files...\n');

    try {
      const configs = await loadConfigs();

      console.log('📋 Loaded configurations:');
      Object.entries(configs).forEach(([category, files]) => {
        if (files && typeof files === 'object' && Object.keys(files).length > 0) {
          console.log(`\n📁 ${category}/`);
          Object.entries(files).forEach(([file, content]) => {
            console.log(`  ${file}:`, typeof content === 'object' ? 'Object' : 'Other');
          });
        }
      });
    } catch (error) {
      console.error('❌ Failed to load configurations:', error);
      process.exit(1);
    }
  });

program.parse();
