import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const { type, projectId, documentIds, insightIds, format } = await request.json()
    
    if (!type || !format) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 })
    }
    
    let data = []
    
    switch (type) {
      case 'documents':
        data = await exportDocuments(projectId, documentIds)
        break
      case 'insights':
        data = await exportInsights(projectId, insightIds)
        break
      case 'chat':
        data = await exportChat(projectId)
        break
      case 'project':
        data = await exportProject(projectId)
        break
      default:
        return NextResponse.json({ error: 'Invalid export type' }, { status: 400 })
    }
    
    let exportContent = ''
    let contentType = ''
    let filename = ''
    
    switch (format) {
      case 'json':
        exportContent = JSON.stringify(data, null, 2)
        contentType = 'application/json'
        filename = `insightwise-export-${type}-${new Date().toISOString().split('T')[0]}.json`
        break
      case 'csv':
        exportContent = convertToCSV(data)
        contentType = 'text/csv'
        filename = `insightwise-export-${type}-${new Date().toISOString().split('T')[0]}.csv`
        break
      case 'markdown':
        exportContent = convertToMarkdown(data, type)
        contentType = 'text/markdown'
        filename = `insightwise-export-${type}-${new Date().toISOString().split('T')[0]}.md`
        break
      default:
        return NextResponse.json({ error: 'Invalid export format' }, { status: 400 })
    }
    
    return new NextResponse(exportContent, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    })
    
  } catch (error) {
    console.error('Export error:', error)
    return NextResponse.json({ error: 'Failed to export data' }, { status: 500 })
  }
}

async function exportDocuments(projectId?: string, documentIds?: string[]) {
  const documents = await db.document.findMany({
    where: {
      ...(projectId && { projectId }),
      ...(documentIds && { id: { in: documentIds } }),
    },
    include: {
      project: {
        select: {
          name: true,
        },
      },
      uploader: {
        select: {
          name: true,
          email: true,
        },
      },
      chunks: {
        select: {
          content: true,
          chunkIndex: true,
        },
        orderBy: {
          chunkIndex: 'asc',
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  })
  
  return documents.map(doc => ({
    id: doc.id,
    filename: doc.originalName,
    fileSize: doc.fileSize,
    mimeType: doc.mimeType,
    status: doc.status,
    content: doc.content,
    project: doc.project?.name,
    uploadedBy: doc.uploader?.name || doc.uploader?.email,
    uploadedAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    chunks: doc.chunks.map(chunk => ({
      index: chunk.chunkIndex,
      content: chunk.content,
    })),
  }))
}

async function exportInsights(projectId?: string, insightIds?: string[]) {
  const insights = await db.insight.findMany({
    where: {
      ...(projectId && { projectId }),
      ...(insightIds && { id: { in: insightIds } }),
    },
    include: {
      project: {
        select: {
          name: true,
        },
      },
      document: {
        select: {
          originalName: true,
        },
      },
      creator: {
        select: {
          name: true,
          email: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  })
  
  return insights.map(insight => ({
    id: insight.id,
    title: insight.title,
    type: insight.type,
    content: insight.content,
    confidence: insight.confidence,
    project: insight.project?.name,
    document: insight.document?.originalName,
    createdBy: insight.creator?.name || insight.creator?.email,
    createdAt: insight.createdAt,
    updatedAt: insight.updatedAt,
  }))
}

async function exportChat(projectId?: string) {
  const sessions = await db.chatSession.findMany({
    where: {
      ...(projectId && { projectId }),
    },
    include: {
      project: {
        select: {
          name: true,
        },
      },
      messages: {
        orderBy: {
          createdAt: 'asc',
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  })
  
  return sessions.map(session => ({
    id: session.id,
    title: session.title,
    project: session.project?.name,
    messageCount: session.messages.length,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
    messages: session.messages.map(msg => ({
      role: msg.role,
      content: msg.content,
      timestamp: msg.createdAt,
    })),
  }))
}

async function exportProject(projectId: string) {
  const project = await db.project.findUnique({
    where: { id: projectId },
    include: {
      owner: {
        select: {
          name: true,
          email: true,
        },
      },
      collaborators: {
        include: {
          user: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      },
      documents: {
        include: {
          chunks: true,
        },
      },
      insights: true,
      chatSessions: {
        include: {
          messages: true,
        },
      },
    },
  })
  
  if (!project) {
    throw new Error('Project not found')
  }
  
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    owner: project.owner,
    collaborators: project.collaborators,
    documents: await exportDocuments(projectId),
    insights: await exportInsights(projectId),
    chatSessions: await exportChat(projectId),
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  }
}

function convertToCSV(data: any[]): string {
  if (!data || data.length === 0) {
    return ''
  }
  
  const headers = Object.keys(data[0])
  const csvHeaders = headers.join(',')
  
  const csvRows = data.map(item => {
    return headers.map(header => {
      const value = item[header]
      if (value === null || value === undefined) {
        return ''
      }
      if (typeof value === 'object') {
        return `"${JSON.stringify(value).replace(/"/g, '""')}"`
      }
      return `"${String(value).replace(/"/g, '""')}"`
    }).join(',')
  })
  
  return [csvHeaders, ...csvRows].join('\n')
}

function convertToMarkdown(data: any[], type: string): string {
  const date = new Date().toLocaleDateString()
  let markdown = `# InsightWise Export - ${type.charAt(0).toUpperCase() + type.slice(1)}\n\n`
  markdown += `Generated on: ${date}\n\n`
  
  switch (type) {
    case 'documents':
      data.forEach((doc: any) => {
        markdown += `## ${doc.filename}\n\n`
        markdown += `- **Status**: ${doc.status}\n`
        markdown += `- **Size**: ${doc.fileSize} bytes\n`
        markdown += `- **Type**: ${doc.mimeType}\n`
        markdown += `- **Uploaded**: ${new Date(doc.uploadedAt).toLocaleDateString()}\n`
        if (doc.project) {
          markdown += `- **Project**: ${doc.project}\n`
        }
        markdown += `- **Uploaded by**: ${doc.uploadedBy}\n\n`
        
        if (doc.content) {
          markdown += `### Content\n\n${doc.content}\n\n`
        }
        
        if (doc.chunks && doc.chunks.length > 0) {
          markdown += `### Chunks\n\n`
          doc.chunks.forEach((chunk: any, index: number) => {
            markdown += `#### Chunk ${index + 1}\n\n${chunk.content}\n\n`
          })
        }
        
        markdown += '---\n\n'
      })
      break
      
    case 'insights':
      data.forEach((insight: any) => {
        markdown += `## ${insight.title}\n\n`
        markdown += `- **Type**: ${insight.type}\n`
        markdown += `- **Confidence**: ${Math.round(insight.confidence * 100)}%\n`
        markdown += `- **Created**: ${new Date(insight.createdAt).toLocaleDateString()}\n`
        if (insight.project) {
          markdown += `- **Project**: ${insight.project}\n`
        }
        if (insight.document) {
          markdown += `- **Document**: ${insight.document}\n`
        }
        markdown += `- **Created by**: ${insight.createdBy}\n\n`
        
        markdown += `### Content\n\n${insight.content}\n\n`
        markdown += '---\n\n'
      })
      break
      
    case 'chat':
      data.forEach((session: any) => {
        markdown += `## ${session.title}\n\n`
        markdown += `- **Messages**: ${session.messageCount}\n`
        markdown += `- **Created**: ${new Date(session.createdAt).toLocaleDateString()}\n`
        if (session.project) {
          markdown += `- **Project**: ${session.project}\n`
        }
        markdown += '\n'
        
        session.messages.forEach((msg: any) => {
          const role = msg.role === 'user' ? '👤 User' : '🤖 Assistant'
          markdown += `### ${role} - ${new Date(msg.timestamp).toLocaleString()}\n\n`
          markdown += `${msg.content}\n\n`
        })
        
        markdown += '---\n\n'
      })
      break
      
    default:
      markdown += '```json\n' + JSON.stringify(data, null, 2) + '\n```\n'
  }
  
  return markdown
}