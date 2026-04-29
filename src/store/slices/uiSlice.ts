import { createSlice, PayloadAction } from '@reduxjs/toolkit'

interface UIState {
  sidebarOpen: boolean
  toolbarExpanded: boolean
  showGrid: boolean
  showRulers: boolean
  theme: 'light' | 'dark'
  language: string
  notifications: Notification[]
  loading: boolean
  modal: {
    isOpen: boolean
    type: string | null
    data: any
  }
}

interface Notification {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  title: string
  message: string
  timestamp: Date
  autoClose?: boolean
  duration?: number
}

const initialState: UIState = {
  sidebarOpen: true,
  toolbarExpanded: true,
  showGrid: false,
  showRulers: false,
  theme: 'light',
  language: 'en',
  notifications: [],
  loading: false,
  modal: {
    isOpen: false,
    type: null,
    data: null,
  },
}

export const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen
    },
    setSidebarOpen: (state, action: PayloadAction<boolean>) => {
      state.sidebarOpen = action.payload
    },
    toggleToolbar: (state) => {
      state.toolbarExpanded = !state.toolbarExpanded
    },
    setToolbarExpanded: (state, action: PayloadAction<boolean>) => {
      state.toolbarExpanded = action.payload
    },
    toggleGrid: (state) => {
      state.showGrid = !state.showGrid
    },
    setShowGrid: (state, action: PayloadAction<boolean>) => {
      state.showGrid = action.payload
    },
    toggleRulers: (state) => {
      state.showRulers = !state.showRulers
    },
    setShowRulers: (state, action: PayloadAction<boolean>) => {
      state.showRulers = action.payload
    },
    setTheme: (state, action: PayloadAction<'light' | 'dark'>) => {
      state.theme = action.payload
    },
    setLanguage: (state, action: PayloadAction<string>) => {
      state.language = action.payload
    },
    addNotification: (state, action: PayloadAction<Omit<Notification, 'id' | 'timestamp'>>) => {
      const notification: Notification = {
        ...action.payload,
        id: Math.random().toString(36).substr(2, 9),
        timestamp: new Date(),
      }
      state.notifications.push(notification)
    },
    removeNotification: (state, action: PayloadAction<string>) => {
      state.notifications = state.notifications.filter(
        (notification) => notification.id !== action.payload
      )
    },
    clearNotifications: (state) => {
      state.notifications = []
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload
    },
    openModal: (state, action: PayloadAction<{ type: string; data?: any }>) => {
      state.modal.isOpen = true
      state.modal.type = action.payload.type
      state.modal.data = action.payload.data || null
    },
    closeModal: (state) => {
      state.modal.isOpen = false
      state.modal.type = null
      state.modal.data = null
    },
  },
})

export const {
  toggleSidebar,
  setSidebarOpen,
  toggleToolbar,
  setToolbarExpanded,
  toggleGrid,
  setShowGrid,
  toggleRulers,
  setShowRulers,
  setTheme,
  setLanguage,
  addNotification,
  removeNotification,
  clearNotifications,
  setLoading,
  openModal,
  closeModal,
} = uiSlice.actions
