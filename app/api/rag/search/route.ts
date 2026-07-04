// app/api/rag/search/route.ts
// ─────────────────────────────────────────────────────────────────
// PURPOSE: Server-side GET endpoint called by useGeminiLive when
// Gemini fires the search_knowledge_base tool call.
//
// WHY NEEDED: retriever.ts uses Pinecone + Jina (secret server keys)
// so it CANNOT run in the browser. This route is the bridge:
//   browser hook → GET /api/rag/search?query=... → retriever.ts → Pinecone
// ─────────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from 'next/server';
import { retrieveRelevantChunks, formatChunksForPrompt } from '../../../lib/rag/retriever';

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get('query')?.trim() ?? '';

  if (!query) {
    return NextResponse.json({ result: '' });
  }

  try {
    // Use a slightly lower threshold (0.4) so Gemini gets more context
    const chunks = await retrieveRelevantChunks(query, 4, 0.4);
    const result = formatChunksForPrompt(chunks);

    return NextResponse.json({
      result: result || 'No specific SLT Mobitel information found for this query. Use your general knowledge about the company.',
      chunkCount: chunks.length,
    });
  } catch (err) {
    console.error('RAG search error:', err);
    return NextResponse.json(
      { result: 'Knowledge base search failed. Use general knowledge.', chunkCount: 0 },
      { status: 200 }, // return 200 so Gemini still gets a tool response
    );
  }
}