import type { KnowledgeChunk, KnowledgeDocument } from "./types.js";

const MAX_CHUNK_CHARS = 900;

/**
 * Split markdown or long text into retrieval-friendly chunks.
 * Prefers heading boundaries; falls back to paragraph splits.
 */
export function chunkDocument(document: KnowledgeDocument): KnowledgeChunk[] {
  const sections = splitIntoSections(document.content);

  if (sections.length === 0) {
    return [createChunk(document, document.title, document.content, 0)];
  }

  return sections.flatMap((section, index) => {
    if (section.body.length <= MAX_CHUNK_CHARS) {
      return [createChunk(document, section.title, section.body, index)];
    }

    return splitParagraphs(section.body).map((paragraph, paragraphIndex) =>
      createChunk(
        document,
        section.title,
        paragraph,
        index * 100 + paragraphIndex
      )
    );
  });
}

function createChunk(
  document: KnowledgeDocument,
  sectionTitle: string,
  body: string,
  index: number
): KnowledgeChunk {
  const content = body.trim();
  const title =
    sectionTitle === document.title
      ? document.title
      : `${document.title} — ${sectionTitle}`;

  return {
    id: `${document.source}#${index}`,
    source: document.source,
    sourceType: document.sourceType,
    title,
    content,
    metadata: document.metadata,
  };
}

function splitIntoSections(content: string): Array<{ title: string; body: string }> {
  const lines = content.split(/\r?\n/);
  const sections: Array<{ title: string; body: string }> = [];
  let currentTitle = "Overview";
  let currentBody: string[] = [];

  for (const line of lines) {
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      if (currentBody.length > 0) {
        sections.push({
          title: currentTitle,
          body: currentBody.join("\n").trim(),
        });
      }
      currentTitle = headingMatch[2]?.trim() ?? "Section";
      currentBody = [];
      continue;
    }

    currentBody.push(line);
  }

  if (currentBody.length > 0) {
    sections.push({
      title: currentTitle,
      body: currentBody.join("\n").trim(),
    });
  }

  return sections.filter((section) => section.body.length > 0);
}

function splitParagraphs(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}
