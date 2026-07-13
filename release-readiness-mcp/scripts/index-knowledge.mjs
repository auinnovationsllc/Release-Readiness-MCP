import {
  buildKnowledgeIndex,
  loadKnowledgeIndex,
} from "../dist/rag/indexKnowledge.js";
import {
  formatKnowledgeSearchResults,
  searchKnowledge,
} from "../dist/rag/searchKnowledge.js";

const args = process.argv.slice(2);
const searchFlagIndex = args.indexOf("--search");
const isSearch = searchFlagIndex !== -1;

if (isSearch) {
  const query = args[searchFlagIndex + 1];
  if (!query) {
    console.error("Usage: node scripts/index-knowledge.mjs --search \"your query\"");
    process.exit(1);
  }

  const index = await loadKnowledgeIndex().catch(async () => buildKnowledgeIndex());
  const results = await searchKnowledge({ query, index, limit: 5 });
  console.log(formatKnowledgeSearchResults(query, results));
  process.exit(0);
}

const index = await buildKnowledgeIndex();
console.log(
  `knowledge index built: chunks=${index.chunkCount} model=${index.model} path=resources/knowledge-index.json`
);
