import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { User } from '@/types'

interface AuthState {
  user: User | null
  accessToken: string | null
  isLoading: boolean
  error: string | null
}

const initialState: AuthState = {
  user: {
    id: 'guest',
    name: 'Guest User',
    email: 'guest@example.com',
  },
  accessToken: 'guest-token',
  isLoading: false,
  error: null,
}

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
    setUser: (state, action: PayloadAction<User | null>) => {
      state.user = action.payload
    },
  },
})

export const { clearError, setUser } = authSlice.actions
export default authSlice.reducer

