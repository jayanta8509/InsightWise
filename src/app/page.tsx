'use client'

import { useState, useEffect } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import DocumentUpload from '@/components/DocumentUpload'
import { 
  Upload, 
  FileText, 
  MessageSquare, 
  Lightbulb, 
  Users, 
  Download,
  Plus,
  Search,
  Filter,
  Clock,
  CheckCircle,
  AlertCircle,
  BarChart3,
  Brain,
  FileUp,
  Send,
  Trash2,
  RefreshCw,
  LogOut,
  User
} from 'lucide-react'

interface Document {
  id: string
  filename: string
  originalName: string
  fileSize: number
  mimeType: string
  status: string
  createdAt: string
  project?: {
    id: string
    name: string
  }
}

interface Insight {
  id: string
  title: string
  type: string
  content: string
  confidence: number
  createdAt: string
  project?: {
    id: string
    name: string
  }
}

interface ChatSession {
  id: string
  title: string
  messages: ChatMessage[]
  createdAt: string
  updatedAt: string
}

interface ChatMessage {
  id: string
  role: string
  content: string
  createdAt: string
}

interface Project {
  id: string
  name: string
  description?: string
  owner: {
    id: string
    name: string
    email: string
  }
  collaborators: {
    id: string
    role: string
    user: {
      id: string
      name: string
      email: string
    }
  }[]
  _count: {
    documents: number
    insights: number
    chatSessions: number
  }
}

export default function InsightWiseDashboard() {
  const { data: session, status } = useSession()
  const [activeTab, setActiveTab] = useState('overview')
  const [documents, setDocuments] = useState<Document[]>([])
  const [insights, setInsights] = useState<Insight[]>([])
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [selectedSession, setSelectedSession] = useState<ChatSession | null>(null)
  const [chatMessage, setChatMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  
  // Fetch data on component mount
  useEffect(() => {
    if (session) {
      fetchDocuments()
      fetchInsights()
      fetchChatSessions()
      fetchProjects()
    }
  }, [session])
  
  // Redirect to sign in if not authenticated
  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }
  
  if (!session) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <Brain className="h-12 w-12 text-blue-600 mx-auto mb-4" />
            <CardTitle className="text-2xl font-bold">InsightWise</CardTitle>
            <CardDescription>
              Please sign in to access your AI-powered document analysis platform
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={() => window.location.href = '/auth/signin'}
              className="w-full"
            >
              <User className="h-4 w-4 mr-2" />
              Sign In
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }
  
  const fetchDocuments = async () => {
    try {
      const response = await fetch('/api/documents')
      const data = await response.json()
      setDocuments(data.documents || [])
    } catch (error) {
      console.error('Error fetching documents:', error)
    }
  }
  
  const fetchInsights = async () => {
    try {
      const response = await fetch('/api/insights')
      const data = await response.json()
      setInsights(data.insights || [])
    } catch (error) {
      console.error('Error fetching insights:', error)
    }
  }
  
  const fetchChatSessions = async () => {
    try {
      const response = await fetch('/api/chat')
      const data = await response.json()
      setChatSessions(data.sessions || [])
    } catch (error) {
      console.error('Error fetching chat sessions:', error)
    }
  }
  
  const fetchProjects = async () => {
    try {
      const response = await fetch('/api/projects')
      const data = await response.json()
      setProjects(data.projects || [])
    } catch (error) {
      console.error('Error fetching projects:', error)
    }
  }
  
  const createProject = async () => {
    const name = prompt('Enter project name:')
    if (!name) return
    
    const description = prompt('Enter project description (optional):')
    
    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          description,
        }),
      })
      
      if (response.ok) {
        fetchProjects()
      }
    } catch (error) {
      console.error('Error creating project:', error)
    }
  }
  
  const generateInsights = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/insights/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      })
      const data = await response.json()
      if (response.ok) {
        fetchInsights()
      }
    } catch (error) {
      console.error('Error generating insights:', error)
    }
    setIsLoading(false)
  }
  
  const exportData = async (type: string, format: string) => {
    try {
      const response = await fetch('/api/export', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type,
          format,
        }),
      })
      
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = response.headers.get('Content-Disposition')?.split('filename=')[1]?.replace(/"/g, '') || `export.${format}`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      }
    } catch (error) {
      console.error('Error exporting data:', error)
    }
  }
  
  const createChatSession = async () => {
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: `Chat ${new Date().toLocaleString()}`,
        }),
      })
      const data = await response.json()
      if (response.ok) {
        fetchChatSessions()
      }
    } catch (error) {
      console.error('Error creating chat session:', error)
    }
  }
  
  const sendMessage = async () => {
    if (!chatMessage.trim() || !selectedSession) return
    
    const userMessage = chatMessage
    setChatMessage('')
    
    // Optimistically add user message
    const updatedSession = {
      ...selectedSession,
      messages: [
        ...selectedSession.messages,
        {
          id: Date.now().toString(),
          role: 'user',
          content: userMessage,
          createdAt: new Date().toISOString(),
        },
      ],
    }
    setSelectedSession(updatedSession)
    
    try {
      const response = await fetch('/api/chat/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionId: selectedSession.id,
          message: userMessage,
        }),
      })
      const data = await response.json()
      if (response.ok) {
        // Add assistant message
        setSelectedSession(prev => ({
          ...prev!,
          messages: [
            ...prev!.messages,
            {
              id: Date.now().toString(),
              role: 'assistant',
              content: data.message,
              createdAt: new Date().toISOString(),
            },
          ],
        }))
        fetchChatSessions()
      }
    } catch (error) {
      console.error('Error sending message:', error)
    }
  }
  
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'processed':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'processing':
        return <Clock className="h-4 w-4 text-yellow-500" />
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-500" />
      default:
        return <Clock className="h-4 w-4 text-gray-500" />
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'theme':
        return 'bg-blue-100 text-blue-800'
      case 'recommendation':
        return 'bg-green-100 text-green-800'
      case 'summary':
        return 'bg-purple-100 text-purple-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }
  
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Brain className="h-8 w-8 text-blue-600 mr-3" />
              <h1 className="text-2xl font-bold text-gray-900">InsightWise</h1>
            </div>
            <div className="flex items-center space-x-4">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Export
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => exportData('documents', 'json')}>
                    Export Documents as JSON
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => exportData('documents', 'csv')}>
                    Export Documents as CSV
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => exportData('insights', 'json')}>
                    Export Insights as JSON
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => exportData('insights', 'markdown')}>
                    Export Insights as Markdown
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => exportData('chat', 'json')}>
                    Export Chat as JSON
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button variant="outline" size="sm">
                <Users className="h-4 w-4 mr-2" />
                Collaborate
              </Button>
              <Button size="sm" onClick={createProject}>
                <Plus className="h-4 w-4 mr-2" />
                New Project
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={session.user?.image || ''} alt={session.user?.name || ''} />
                      <AvatarFallback>
                        {session.user?.name?.charAt(0) || session.user?.email?.charAt(0) || 'U'}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <div className="flex items-center justify-start gap-2 p-2">
                    <div className="flex flex-col space-y-1 leading-none">
                      {session.user?.name && (
                        <p className="font-medium">{session.user.name}</p>
                      )}
                      {session.user?.email && (
                        <p className="w-[200px] truncate text-sm text-muted-foreground">
                          {session.user.email}
                        </p>
                      )}
                    </div>
                  </div>
                  <DropdownMenuItem onClick={() => signOut()}>
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Documents</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{documents.length}</div>
              <p className="text-xs text-muted-foreground">+3 from last week</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">AI Insights</CardTitle>
              <Lightbulb className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{insights.length}</div>
              <p className="text-xs text-muted-foreground">+5 from last week</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Chat Sessions</CardTitle>
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{chatSessions.length}</div>
              <p className="text-xs text-muted-foreground">+2 from last week</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Team Members</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">6</div>
              <p className="text-xs text-muted-foreground">2 active now</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="projects">Projects</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="insights">Insights</TabsTrigger>
            <TabsTrigger value="chat">Chat</TabsTrigger>
            <TabsTrigger value="upload">Upload</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Recent Documents</CardTitle>
                  <CardDescription>Latest uploaded and processed documents</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {documents.slice(0, 5).map((doc) => (
                      <div key={doc.id} className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          {getStatusIcon(doc.status)}
                          <div>
                            <p className="font-medium">{doc.originalName}</p>
                            <p className="text-sm text-gray-500">{formatFileSize(doc.fileSize)} • {formatDate(doc.createdAt)}</p>
                          </div>
                        </div>
                        <Badge variant="outline">{doc.status}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Insights</CardTitle>
                  <CardDescription>AI-generated themes and recommendations</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {insights.slice(0, 5).map((insight) => (
                      <div key={insight.id} className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{insight.title}</p>
                          <div className="flex items-center space-x-2 mt-1">
                            <Badge className={getTypeColor(insight.type)}>{insight.type}</Badge>
                            <span className="text-sm text-gray-500">
                              {Math.round(insight.confidence * 100)}% confidence
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Projects Tab */}
          <TabsContent value="projects" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Projects</CardTitle>
                    <CardDescription>Manage your projects and collaborate with team members</CardDescription>
                  </div>
                  <Button onClick={createProject}>
                    <Plus className="h-4 w-4 mr-2" />
                    New Project
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {projects.map((project) => (
                    <Card key={project.id}>
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="text-lg">{project.name}</CardTitle>
                            <CardDescription className="text-sm">
                              {project.description || 'No description'}
                            </CardDescription>
                          </div>
                          <Badge variant="outline">
                            {project.owner.email === session?.user?.email ? 'Owner' : 'Collaborator'}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <div className="flex justify-between text-sm">
                            <span>Documents</span>
                            <span className="font-medium">{project._count.documents}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span>Insights</span>
                            <span className="font-medium">{project._count.insights}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span>Chat Sessions</span>
                            <span className="font-medium">{project._count.chatSessions}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span>Collaborators</span>
                            <span className="font-medium">{project.collaborators.length + 1}</span>
                          </div>
                        </div>
                        <div className="mt-4">
                          <div className="flex -space-x-2">
                            <Avatar className="h-6 w-6 border-2 border-background">
                              <AvatarFallback className="text-xs">
                                {project.owner.name?.charAt(0) || project.owner.email?.charAt(0) || 'O'}
                              </AvatarFallback>
                            </Avatar>
                            {project.collaborators.slice(0, 3).map((collaborator) => (
                              <Avatar key={collaborator.id} className="h-6 w-6 border-2 border-background">
                                <AvatarFallback className="text-xs">
                                  {collaborator.user.name?.charAt(0) || collaborator.user.email?.charAt(0) || 'C'}
                                </AvatarFallback>
                              </Avatar>
                            ))}
                            {project.collaborators.length > 3 && (
                              <div className="h-6 w-6 rounded-full bg-gray-200 border-2 border-background flex items-center justify-center">
                                <span className="text-xs text-gray-600">+{project.collaborators.length - 3}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Documents Tab */}
          <TabsContent value="documents" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Document Library</CardTitle>
                    <CardDescription>Manage and organize your documents</CardDescription>
                  </div>
                  <div className="flex space-x-2">
                    <Button variant="outline" size="sm">
                      <Search className="h-4 w-4 mr-2" />
                      Search
                    </Button>
                    <Button variant="outline" size="sm">
                      <Filter className="h-4 w-4 mr-2" />
                      Filter
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {documents.map((doc) => (
                    <div key={doc.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <FileText className="h-8 w-8 text-blue-500" />
                          <div>
                            <p className="font-medium">{doc.originalName}</p>
                            <p className="text-sm text-gray-500">{formatFileSize(doc.fileSize)} • {formatDate(doc.createdAt)}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {getStatusIcon(doc.status)}
                          <Badge variant="outline">{doc.status}</Badge>
                        </div>
                      </div>
                      {doc.status === 'processing' && (
                        <div className="mt-3">
                          <Progress value={65} className="h-2" />
                          <p className="text-xs text-gray-500 mt-1">Processing... 65%</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Insights Tab */}
          <TabsContent value="insights" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>AI Insights</CardTitle>
                    <CardDescription>Themes, summaries, and recommendations from your documents</CardDescription>
                  </div>
                  <Button onClick={generateInsights} disabled={isLoading}>
                    {isLoading ? (
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Lightbulb className="h-4 w-4 mr-2" />
                    )}
                    Generate Insights
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {insights.map((insight) => (
                    <Card key={insight.id}>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <Badge className={getTypeColor(insight.type)}>{insight.type}</Badge>
                          <span className="text-sm text-gray-500">
                            {Math.round(insight.confidence * 100)}%
                          </span>
                        </div>
                        <CardTitle className="text-lg">{insight.title}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-gray-600 line-clamp-3">
                          {insight.content}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Chat Tab */}
          <TabsContent value="chat" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Chat with Your Data</CardTitle>
                    <CardDescription>Ask questions and get insights from your documents</CardDescription>
                  </div>
                  <Button onClick={createChatSession}>
                    <Plus className="h-4 w-4 mr-2" />
                    New Chat
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-1">
                    <h3 className="font-medium mb-4">Chat Sessions</h3>
                    <div className="space-y-2">
                      {chatSessions.map((session) => (
                        <div 
                          key={session.id} 
                          className={`border rounded-lg p-3 cursor-pointer hover:bg-gray-50 ${
                            selectedSession?.id === session.id ? 'bg-blue-50 border-blue-200' : ''
                          }`}
                          onClick={() => setSelectedSession(session)}
                        >
                          <p className="font-medium">{session.title}</p>
                          <p className="text-sm text-gray-500">{session.messages.length} messages</p>
                          <p className="text-xs text-gray-400">
                            {new Date(session.updatedAt).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="lg:col-span-2">
                    {selectedSession ? (
                      <div className="border rounded-lg h-96 flex flex-col">
                        <div className="flex-1 p-4 overflow-y-auto">
                          <div className="space-y-4">
                            {selectedSession.messages.map((message) => (
                              <div
                                key={message.id}
                                className={`flex ${
                                  message.role === 'user' ? 'justify-end' : 'justify-start'
                                }`}
                              >
                                <div
                                  className={`max-w-xs px-4 py-2 rounded-lg ${
                                    message.role === 'user'
                                      ? 'bg-blue-500 text-white'
                                      : 'bg-gray-100 text-gray-900'
                                  }`}
                                >
                                  {message.content}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="border-t p-4">
                          <div className="flex space-x-2">
                            <Input
                              value={chatMessage}
                              onChange={(e) => setChatMessage(e.target.value)}
                              placeholder="Ask a question about your documents..."
                              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                            />
                            <Button onClick={sendMessage}>
                              <Send className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="border rounded-lg h-96 flex items-center justify-center">
                        <div className="text-center">
                          <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                          <p className="text-gray-500">Select a chat session to start talking with your data</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Upload Tab */}
          <TabsContent value="upload" className="space-y-6">
            <DocumentUpload onUploadComplete={fetchDocuments} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}