import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: { projectId: string } }
) {
  try {
    const { projectId } = params
    
    const collaborators = await db.projectCollaborator.findMany({
      where: { projectId },
      include: {
        user: {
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

    return NextResponse.json({ collaborators })

  } catch (error) {
    console.error('Error fetching collaborators:', error)
    return NextResponse.json({ error: 'Failed to fetch collaborators' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { projectId: string } }
) {
  try {
    const { projectId } = params
    const { email, role } = await request.json()
    
    // Find user by email
    const user = await db.user.findUnique({
      where: { email }
    })
    
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }
    
    // Check if user is already a collaborator
    const existingCollaborator = await db.projectCollaborator.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId: user.id
        }
      }
    })
    
    if (existingCollaborator) {
      return NextResponse.json({ error: 'User is already a collaborator' }, { status: 400 })
    }
    
    const collaborator = await db.projectCollaborator.create({
      data: {
        projectId,
        userId: user.id,
        role: role || 'viewer',
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })

    return NextResponse.json({ collaborator })

  } catch (error) {
    console.error('Error adding collaborator:', error)
    return NextResponse.json({ error: 'Failed to add collaborator' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { projectId: string } }
) {
  try {
    const { projectId } = params
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    
    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 })
    }
    
    await db.projectCollaborator.delete({
      where: {
        projectId_userId: {
          projectId,
          userId
        }
      }
    })

    return NextResponse.json({ success: true })

  } catch (error) {
    console.error('Error removing collaborator:', error)
    return NextResponse.json({ error: 'Failed to remove collaborator' }, { status: 500 })
  }
}