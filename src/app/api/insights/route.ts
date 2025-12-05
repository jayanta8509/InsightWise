import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import ZAI from 'z-ai-web-dev-sdk'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get('projectId')
    const type = searchParams.get('type')
    
    const insights = await db.insight.findMany({
      where: {
        ...(projectId && { projectId }),
        ...(type && { type }),
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
          },
        },
        document: {
          select: {
            id: true,
            originalName: true,
          },
        },
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return NextResponse.json({ insights })

  } catch (error) {
    console.error('Error fetching insights:', error)
    return NextResponse.json({ error: 'Failed to fetch insights' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { projectId, documentId, type, title, content } = await request.json()
    
    const insight = await db.insight.create({
      data: {
        title,
        type,
        content,
        confidence: 0.85, // TODO: Calculate real confidence
        projectId,
        documentId,
        createdBy: 'default-user', // TODO: Get from auth session
      },
    })

    return NextResponse.json({ insight })

  } catch (error) {
    console.error('Error creating insight:', error)
    return NextResponse.json({ error: 'Failed to create insight' }, { status: 500 })
  }
}