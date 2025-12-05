import * as fs from 'fs'
import * as path from 'path'
import pdf from 'pdf-parse'
import mammoth from 'mammoth'

export interface ExtractedText {
  text: string
  metadata?: {
    pageCount?: number
    title?: string
    author?: string
    subject?: string
    creator?: string
    producer?: string
    creationDate?: Date
    modificationDate?: Date
  }
}

export class TextExtractor {
  static async extractText(filePath: string, mimeType: string): Promise<ExtractedText> {
    try {
      const fileBuffer = fs.readFileSync(filePath)
      
      switch (mimeType) {
        case 'application/pdf':
          return await this.extractFromPDF(fileBuffer)
        
        case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
          return await this.extractFromDOCX(fileBuffer)
        
        case 'text/plain':
          return await this.extractFromTXT(fileBuffer)
        
        default:
          throw new Error(`Unsupported file type: ${mimeType}`)
      }
    } catch (error) {
      console.error('Error extracting text:', error)
      throw new Error(`Failed to extract text: ${error.message}`)
    }
  }
  
  private static async extractFromPDF(buffer: Buffer): Promise<ExtractedText> {
    try {
      const data = await pdf(buffer)
      
      return {
        text: data.text,
        metadata: {
          pageCount: data.numpages,
          title: data.info?.Title,
          author: data.info?.Author,
          subject: data.info?.Subject,
          creator: data.info?.Creator,
          producer: data.info?.Producer,
          creationDate: data.info?.CreationDate ? new Date(data.info.CreationDate) : undefined,
          modificationDate: data.info?.ModDate ? new Date(data.info.ModDate) : undefined,
        }
      }
    } catch (error) {
      console.error('Error extracting PDF text:', error)
      throw new Error(`PDF extraction failed: ${error.message}`)
    }
  }
  
  private static async extractFromDOCX(buffer: Buffer): Promise<ExtractedText> {
    try {
      const result = await mammoth.extractRawText({ buffer })
      
      return {
        text: result.value,
        metadata: {
          // DOCX metadata extraction would require additional processing
          // For now, we'll return the raw text
        }
      }
    } catch (error) {
      console.error('Error extracting DOCX text:', error)
      throw new Error(`DOCX extraction failed: ${error.message}`)
    }
  }
  
  private static async extractFromTXT(buffer: Buffer): Promise<ExtractedText> {
    try {
      const text = buffer.toString('utf-8')
      
      return {
        text,
        metadata: {
          // TXT files don't have structured metadata
        }
      }
    } catch (error) {
      console.error('Error extracting TXT text:', error)
      throw new Error(`TXT extraction failed: ${error.message}`)
    }
  }
}

export function chunkText(text: string, chunkSize: number = 1000, overlap: number = 200): string[] {
  if (!text || text.length === 0) {
    return []
  }
  
  const chunks: string[] = []
  let start = 0
  
  while (start < text.length) {
    let end = start + chunkSize
    
    // If we're not at the end, try to break at a sentence or paragraph
    if (end < text.length) {
      // Look for sentence endings (., !, ?)
      const lastSentenceEnd = Math.max(
        text.lastIndexOf('.', end),
        text.lastIndexOf('!', end),
        text.lastIndexOf('?', end)
      )
      
      // Look for paragraph endings (double newline)
      const lastParagraphEnd = text.lastIndexOf('\n\n', end)
      
      // Choose the best break point
      const bestBreak = Math.max(lastSentenceEnd, lastParagraphEnd)
      
      if (bestBreak > start) {
        end = bestBreak + 1
      }
    }
    
    chunks.push(text.slice(start, end))
    start = Math.max(start + 1, end - overlap)
  }
  
  return chunks
}

export function cleanText(text: string): string {
  if (!text) return ''
  
  return text
    // Remove excessive whitespace
    .replace(/\s+/g, ' ')
    // Remove special characters that might cause issues
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, '')
    // Remove extra newlines
    .replace(/\n\s*\n/g, '\n\n')
    // Trim whitespace
    .trim()
}