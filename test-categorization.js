import { 
  categorizeFiles, 
  listCategorizedFiles 
} from './dist/index.js';

async function testCategorization() {
  console.log('🚀 Testing file categorization...\n');
  
  // 1. Categorize files
  console.log('📂 Categorizing files...');
  const result = await categorizeFiles('./test-configs');
  console.log(`✅ Categorized ${Object.keys(result).length} files.`);
  
  // 2. List categorized files
  console.log('\n📋 Categorized files:');
  const categorized = await listCategorizedFiles('./test-configs');
  console.log(JSON.stringify(categorized, null, 2));
  
  console.log('\n✅ Categorization complete! Files have been moved to their respective category directories.');
}

testCategorization().catch(console.error);
