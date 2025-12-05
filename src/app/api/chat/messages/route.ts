import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import ZAI from 'z-ai-web-dev-sdk'
import { DocumentProcessor } from '@/lib/document-processor'

export async function POST(request: NextRequest) {
  try {
    const { sessionId, message } = await request.json()
    
    // Save user message
    await db.chatMessage.create({
      data: {
        sessionId,
        role: 'user',
        content: message,
      },
    })

    // Get relevant documents for context
    const session = await db.chatSession.findUnique({
      where: { id: sessionId },
      include: {
        project: {
          include: {
            documents: {
              where: {
                status: 'processed',
              },
            },
          },
        },
      },
    })

    // Get chat history
    const messages = await db.chatMessage.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' },
    })

    // Initialize ZAI SDK
    const zai = await ZAI.create()

    // Search for relevant document chunks using semantic search
    let relevantContext = ''
    if (session?.project?.documents?.length > 0) {
      const searchResults = await DocumentProcessor.searchSimilarDocuments(message, 5)
      
      if (searchResults.length > 0) {
        relevantContext = searchResults.map(result => 
          `From document "${result.chunk.document.originalName}":\n${result.chunk.content}`
        ).join('\n\n')
      }
    }

    // Get chat history for context
    const chatHistory = messages.map(msg => ({
      role: msg.role,
      content: msg.content,
    }))

    // Create system prompt with context
    const systemPrompt = relevantContext 
      ? `You are an AI assistant helping users analyze their documents. Use the following relevant information from the documents to answer the user's question:\n\n${relevantContext}\n\nBased on this information, provide helpful, accurate answers. If the information doesn't fully answer the question, say so and provide what you can from the context. Always cite which documents you're referencing.`
      : 'You are an AI assistant helping users analyze their documents. I don\'t have specific document context for this question, but I can help with general guidance and ask you to provide more specific information.'

    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: systemPrompt,
        },
        ...chatHistory,
      ],
    })

    const assistantMessage = completion.choices[0]?.message?.content || 'Sorry, I could not process your request.'

    // Save assistant message
    await db.chatMessage.create({
      data: {
        sessionId,
        role: 'assistant',
        content: assistantMessage,
      },
    })

    // Update session timestamp
    await db.chatSession.update({
      where: { id: sessionId },
      data: { updatedAt: new Date() },
    })

    return NextResponse.json({ 
      message: assistantMessage,
      sessionId,
      contextUsed: relevantContext.length > 0,
    })

  } catch (error) {
    console.error('Error sending chat message:', error)
    return NextResponse.json({ error: 'Failed to send message' }, { status: 500 })
  }
}