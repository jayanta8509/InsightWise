import { db } from '@/lib/db'
import { TextExtractor, chunkText, cleanText } from '@/lib/text-extractor'
import { join } from 'path'
import ZAI from 'z-ai-web-dev-sdk'

export interface ProcessingOptions {
  chunkSize?: number
  overlap?: number
  generateEmbeddings?: boolean
  generateInsights?: boolean
}

export class DocumentProcessor {
  static async processDocument(
    documentId: string, 
    options: ProcessingOptions = {}
  ): Promise<void> {
    const {
      chunkSize = 1000,
      overlap = 200,
      generateEmbeddings = true,
      generateInsights = true
    } = options
    
    try {
      // Get document from database
      const document = await db.document.findUnique({
        where: { id: documentId }
      })
      
      if (!document) {
        throw new Error(`Document not found: ${documentId}`)
      }
      
      // Update status to processing
      await db.document.update({
        where: { id: documentId },
        data: { status: 'processing' }
      })
      
      // Extract text from file
      const filePath = join(process.cwd(), 'uploads', document.filename)
      const extractedText = await TextExtractor.extractText(filePath, document.mimeType)
      
      // Clean the extracted text
      const cleanedText = cleanText(extractedText.text)
      
      // Update document with extracted content
      await db.document.update({
        where: { id: documentId },
        data: { 
          content: cleanedText,
          status: 'processed'
        }
      })
      
      // Create text chunks
      const chunks = chunkText(cleanedText, chunkSize, overlap)
      
      // Save chunks to database
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i]
        
        let embedding = null
        if (generateEmbeddings) {
          // Generate embedding for this chunk
          embedding = await this.generateEmbedding(chunk)
        }
        
        await db.documentChunk.create({
          data: {
            documentId,
            content: chunk,
            embedding: embedding ? JSON.stringify(embedding) : null,
            chunkIndex: i,
          }
        })
      }
      
      // Generate insights if requested
      if (generateInsights) {
        await this.generateInsightsForDocument(documentId, cleanedText)
      }
      
      console.log(`Successfully processed document: ${document.originalName}`)
      
    } catch (error) {
      console.error('Error processing document:', error)
      
      // Update document status to error
      await db.document.update({
        where: { id: documentId },
        data: { status: 'error' }
      })
      
      throw error
    }
  }
  
  private static async generateEmbedding(text: string): Promise<number[]> {
    try {
      const zai = await ZAI.create()
      
      // For now, we'll use a simple approach
      // In a real implementation, you'd use a proper embedding model
      const response = await zai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'Generate a numerical embedding representation of the following text. Return only a JSON array of numbers.'
          },
          {
            role: 'user',
            content: text
          }
        ],
      })
      
      const embeddingText = response.choices[0]?.message?.content || '[]'
      return JSON.parse(embeddingText)
      
    } catch (error) {
      console.error('Error generating embedding:', error)
      // Return a simple hash-based embedding as fallback
      return this.simpleHashEmbedding(text)
    }
  }
  
  private static simpleHashEmbedding(text: string): number[] {
    // Simple hash-based embedding for fallback
    const embedding = new Array(384).fill(0) // Standard embedding size
    
    for (let i = 0; i < text.length; i++) {
      const charCode = text.charCodeAt(i)
      const index = charCode % embedding.length
      embedding[index] += (charCode / 255) // Normalize to 0-1 range
    }
    
    // Normalize the embedding
    const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0))
    return embedding.map(val => val / magnitude)
  }
  
  private static async generateInsightsForDocument(documentId: string, content: string): Promise<void> {
    try {
      const zai = await ZAI.create()
      
      // Generate themes
      const themesPrompt = `Analyze the following document content and extract the main themes and patterns. Return a JSON array of themes with title and description for each theme:\n\n${content}`
      
      const themesCompletion = await zai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are an expert at analyzing qualitative data and extracting meaningful themes. Always respond with valid JSON.'
          },
          {
            role: 'user',
            content: themesPrompt
          }
        ],
      })
      
      const themesData = JSON.parse(themesCompletion.choices[0]?.message?.content || '[]')
      
      for (const theme of themesData) {
        await db.insight.create({
          data: {
            title: theme.title,
            type: 'theme',
            content: theme.description,
            confidence: 0.85,
            documentId,
            createdBy: 'default-user',
          },
        })
      }
      
      // Generate summary
      const summaryPrompt = `Create a comprehensive summary of the following document content:\n\n${content}`
      
      const summaryCompletion = await zai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are an expert at creating concise, informative summaries of qualitative data.'
          },
          {
            role: 'user',
            content: summaryPrompt
          }
        ],
      })
      
      const summaryContent = summaryCompletion.choices[0]?.message?.content || ''
      
      await db.insight.create({
        data: {
          title: 'Document Summary',
          type: 'summary',
          content: summaryContent,
          confidence: 0.95,
          documentId,
          createdBy: 'default-user',
        },
      })
      
      // Generate recommendations
      const recommendationsPrompt = `Based on the following document content, provide actionable recommendations and insights:\n\n${content}`
      
      const recommendationsCompletion = await zai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are an expert business analyst providing actionable recommendations based on qualitative data.'
          },
          {
            role: 'user',
            content: recommendationsPrompt
          }
        ],
      })
      
      const recommendationsContent = recommendationsCompletion.choices[0]?.message?.content || ''
      
      await db.insight.create({
        data: {
          title: 'Recommendations',
          type: 'recommendation',
          content: recommendationsContent,
          confidence: 0.87,
          documentId,
          createdBy: 'default-user',
        },
      })
      
    } catch (error) {
      console.error('Error generating insights:', error)
      // Don't throw error here, as insights are optional
    }
  }
  
  static async searchSimilarDocuments(query: string, limit: number = 5): Promise<any[]> {
    try {
      // Generate embedding for query
      const queryEmbedding = await this.generateEmbedding(query)
      
      // Get all chunks with embeddings
      const chunks = await db.documentChunk.findMany({
        where: {
          embedding: {
            not: null
          }
        },
        include: {
          document: {
            select: {
              id: true,
              originalName: true,
              content: true,
            }
          }
        }
      })
      
      // Calculate similarity scores
      const similarities = chunks.map(chunk => {
        const chunkEmbedding = JSON.parse(chunk.embedding || '[]')
        const similarity = this.cosineSimilarity(queryEmbedding, chunkEmbedding)
        
        return {
          chunk,
          similarity
        }
      })
      
      // Sort by similarity and return top results
      const results = similarities
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, limit)
      
      return results
      
    } catch (error) {
      console.error('Error searching similar documents:', error)
      return []
    }
  }
  
  private static cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) return 0
    
    let dotProduct = 0
    let magnitudeA = 0
    let magnitudeB = 0
    
    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i]
      magnitudeA += a[i] * a[i]
      magnitudeB += b[i] * b[i]
    }
    
    magnitudeA = Math.sqrt(magnitudeA)
    magnitudeB = Math.sqrt(magnitudeB)
    
    if (magnitudeA === 0 || magnitudeB === 0) return 0
    
    return dotProduct / (magnitudeA * magnitudeB)
  }
}