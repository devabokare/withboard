import { Board, User } from '@/types'

const GUEST_USER: User = {
  id: 'guest',
  name: 'Guest User',
  email: 'guest@example.com',
}

const STORAGE_KEY = 'withboard_boards'

const getStoredBoards = (): Board[] => {
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored ? JSON.parse(stored) : []
}

const setStoredBoards = (boards: Board[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(boards))
}

export const boardService = {
  async getBoards(): Promise<{ boards: Board[] }> {
    return { boards: getStoredBoards() }
  },

  async getBoard(boardId: string): Promise<{ board: Board }> {
    const boards = getStoredBoards()
    const board = boards.find(b => b.id === boardId)
    if (!board) throw new Error('Board not found')
    return { board }
  },

  async createBoard(boardData: { title: string; description?: string; isPublic?: boolean }): Promise<{ board: Board }> {
    const boards = getStoredBoards()
    const newBoard: Board = {
      id: Math.random().toString(36).substr(2, 9),
      ...boardData,
      isPublic: boardData.isPublic ?? false,
      ownerId: GUEST_USER.id,
      owner: GUEST_USER,
      collaborators: [],
      elements: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    boards.push(newBoard)
    setStoredBoards(boards)
    return { board: newBoard }
  },

  async updateBoard(boardId: string, boardData: Partial<Board>): Promise<{ board: Board }> {
    const boards = getStoredBoards()
    const index = boards.findIndex(b => b.id === boardId)
    if (index === -1) throw new Error('Board not found')
    
    const updatedBoard = {
      ...boards[index],
      ...boardData,
      updatedAt: new Date().toISOString(),
    }
    boards[index] = updatedBoard
    setStoredBoards(boards)
    return { board: updatedBoard }
  },

  async deleteBoard(boardId: string): Promise<void> {
    const boards = getStoredBoards()
    const filtered = boards.filter(b => b.id !== boardId)
    setStoredBoards(filtered)
  },

  async addCollaborator(boardId: string, _collaboratorData: { userId: string; role: any }): Promise<{ board: Board }> {
    // Mocking collaborator addition
    return this.getBoard(boardId)
  },

  async removeCollaborator(boardId: string, _userId: string): Promise<{ board: Board }> {
    // Mocking collaborator removal
    return this.getBoard(boardId)
  },
}

