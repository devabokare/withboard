import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import { boardService } from '../../services/boardService'
import { Board } from '@/types'

interface BoardState {
  boards: Board[]
  currentBoard: Board | null
  isLoading: boolean
  error: string | null
}

const initialState: BoardState = {
  boards: [],
  currentBoard: null,
  isLoading: false,
  error: null,
}

export const getBoardsAsync = createAsyncThunk(
  'board/getBoards',
  async () => {
    const response = await boardService.getBoards()
    return response.boards
  }
)

export const getBoardAsync = createAsyncThunk(
  'board/getBoard',
  async (boardId: string) => {
    const response = await boardService.getBoard(boardId)
    return response.board
  }
)

export const createBoardAsync = createAsyncThunk(
  'board/createBoard',
  async (boardData: { title: string; description?: string; isPublic?: boolean }) => {
    const response = await boardService.createBoard(boardData)
    return response.board
  }
)

export const updateBoardAsync = createAsyncThunk(
  'board/updateBoard',
  async ({ boardId, boardData }: { boardId: string; boardData: Partial<Board> }) => {
    const response = await boardService.updateBoard(boardId, boardData)
    return response.board
  }
)

export const deleteBoardAsync = createAsyncThunk(
  'board/deleteBoard',
  async (boardId: string) => {
    await boardService.deleteBoard(boardId)
    return boardId
  }
)

export const addCollaboratorAsync = createAsyncThunk(
  'board/addCollaborator',
  async ({ boardId, userId, role }: { boardId: string; userId: string; role: string }) => {
    const response = await boardService.addCollaborator(boardId, { userId, role })
    return response.board
  }
)

export const removeCollaboratorAsync = createAsyncThunk(
  'board/removeCollaborator',
  async ({ boardId, userId }: { boardId: string; userId: string }) => {
    const response = await boardService.removeCollaborator(boardId, userId)
    return response.board
  }
)

export const boardSlice = createSlice({
  name: 'board',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
    setCurrentBoard: (state, action: PayloadAction<Board | null>) => {
      state.currentBoard = action.payload
    },
    updateBoardOptimistic: (state, action: PayloadAction<Partial<Board>>) => {
      if (state.currentBoard) {
        state.currentBoard = { ...state.currentBoard, ...action.payload }
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getBoardsAsync.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(getBoardsAsync.fulfilled, (state, action) => {
        state.isLoading = false
        state.boards = action.payload
      })
      .addCase(getBoardsAsync.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.error.message || 'Failed to fetch boards'
      })
      .addCase(getBoardAsync.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(getBoardAsync.fulfilled, (state, action) => {
        state.isLoading = false
        state.currentBoard = action.payload
      })
      .addCase(getBoardAsync.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.error.message || 'Failed to fetch board'
      })
      .addCase(createBoardAsync.fulfilled, (state, action) => {
        state.boards.unshift(action.payload)
      })
      .addCase(updateBoardAsync.fulfilled, (state, action) => {
        const index = state.boards.findIndex(board => board.id === action.payload.id)
        if (index !== -1) {
          state.boards[index] = action.payload
        }
        if (state.currentBoard?.id === action.payload.id) {
          state.currentBoard = action.payload
        }
      })
      .addCase(deleteBoardAsync.fulfilled, (state, action) => {
        state.boards = state.boards.filter(board => board.id !== action.payload)
        if (state.currentBoard?.id === action.payload) {
          state.currentBoard = null
        }
      })
      .addCase(addCollaboratorAsync.fulfilled, (state, action) => {
        const index = state.boards.findIndex(board => board.id === action.payload.id)
        if (index !== -1) {
          state.boards[index] = action.payload
        }
        if (state.currentBoard?.id === action.payload.id) {
          state.currentBoard = action.payload
        }
      })
      .addCase(removeCollaboratorAsync.fulfilled, (state, action) => {
        const index = state.boards.findIndex(board => board.id === action.payload.id)
        if (index !== -1) {
          state.boards[index] = action.payload
        }
        if (state.currentBoard?.id === action.payload.id) {
          state.currentBoard = action.payload
        }
      })
  },
})

export const { clearError, setCurrentBoard, updateBoardOptimistic } = boardSlice.actions
