import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import ZAI from 'z-ai-web-dev-sdk'

export async function POST(request: NextRequest) {
  try {
    const { projectId, documentId } = await request.json()
    
    // Get documents to analyze
    const documents = await db.document.findMany({
      where: {
        ...(projectId && { projectId }),
        ...(documentId && { id: documentId }),
        status: 'processed',
      },
    })

    if (documents.length === 0) {
      return NextResponse.json({ error: 'No processed documents found' }, { status: 404 })
    }

    // Initialize ZAI SDK
    const zai = await ZAI.create()

    // Generate insights using AI
    const documentContent = documents.map(doc => doc.content).join('\n\n')
    
    const insights = []
    
    // Generate themes
    const themesPrompt = `Analyze the following document content and extract the main themes and patterns. Return a JSON array of themes with title and description for each theme:\n\n${documentContent}`
    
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
      const insight = await db.insight.create({
        data: {
          title: theme.title,
          type: 'theme',
          content: theme.description,
          confidence: 0.85,
          projectId,
          createdBy: 'default-user',
        },
      })
      insights.push(insight)
    }

    // Generate summary
    const summaryPrompt = `Create a comprehensive summary of the following document content:\n\n${documentContent}`
    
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
    
    const summaryInsight = await db.insight.create({
      data: {
        title: 'Document Summary',
        type: 'summary',
        content: summaryContent,
        confidence: 0.95,
        projectId,
        createdBy: 'default-user',
      },
    })
    insights.push(summaryInsight)

    // Generate recommendations
    const recommendationsPrompt = `Based on the following document content, provide actionable recommendations and insights:\n\n${documentContent}`
    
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
    
    const recommendationInsight = await db.insight.create({
      data: {
        title: 'Recommendations',
        type: 'recommendation',
        content: recommendationsContent,
        confidence: 0.87,
        projectId,
        createdBy: 'default-user',
      },
    })
    insights.push(recommendationInsight)

    return NextResponse.json({ insights })

  } catch (error) {
    console.error('Error generating insights:', error)
    return NextResponse.json({ error: 'Failed to generate insights' }, { status: 500 })
  }
}