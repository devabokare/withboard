import { configureStore } from '@reduxjs/toolkit'
import { authSlice } from './slices/authSlice'
import { boardSlice } from './slices/boardSlice'
import { canvasSlice } from './slices/canvasSlice'
import { uiSlice } from './slices/uiSlice'

export const store = configureStore({
  reducer: {
    auth: authSlice.reducer,
    board: boardSlice.reducer,
    canvas: canvasSlice.reducer,
    ui: uiSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['canvas/setCanvas', 'canvas/setActiveObject'],
        ignoredPaths: ['canvas.fabricCanvas', 'canvas.activeObject'],
      },
    }),
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
