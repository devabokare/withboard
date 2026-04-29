import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { fabric } from 'fabric'

interface CanvasState {
  fabricCanvas: fabric.Canvas | null
  activeObject: fabric.Object | null
  selectedObjects: fabric.Object[]
  zoom: number
  pan: { x: number; y: number }
  isDrawing: boolean
  currentTool: string
  strokeWidth: number
  strokeColor: string
  fillColor: string
  history: fabric.Canvas[][][]
  historyStep: number
  isDirty: boolean
}

const initialState: CanvasState = {
  fabricCanvas: null,
  activeObject: null,
  selectedObjects: [],
  zoom: 1,
  pan: { x: 0, y: 0 },
  isDrawing: false,
  currentTool: 'select',
  strokeWidth: 2,
  strokeColor: '#000000',
  fillColor: '#ffffff',
  history: [],
  historyStep: 0,
  isDirty: false,
}

export const canvasSlice = createSlice({
  name: 'canvas',
  initialState,
  reducers: {
    setCanvas: (state, action: PayloadAction<fabric.Canvas | null>) => {
      state.fabricCanvas = action.payload
    },
    setActiveObject: (state, action: PayloadAction<fabric.Object | null>) => {
      state.activeObject = action.payload
    },
    setSelectedObjects: (state, action: PayloadAction<fabric.Object[]>) => {
      state.selectedObjects = action.payload
    },
    setZoom: (state, action: PayloadAction<number>) => {
      state.zoom = action.payload
    },
    setPan: (state, action: PayloadAction<{ x: number; y: number }>) => {
      state.pan = action.payload
    },
    setIsDrawing: (state, action: PayloadAction<boolean>) => {
      state.isDrawing = action.payload
    },
    setCurrentTool: (state, action: PayloadAction<string>) => {
      state.currentTool = action.payload
    },
    setStrokeWidth: (state, action: PayloadAction<number>) => {
      state.strokeWidth = action.payload
    },
    setStrokeColor: (state, action: PayloadAction<string>) => {
      state.strokeColor = action.payload
    },
    setFillColor: (state, action: PayloadAction<string>) => {
      state.fillColor = action.payload
    },
    saveToHistory: (state) => {
      if (state.fabricCanvas) {
        const canvasData = JSON.stringify(state.fabricCanvas.toJSON())
        const newHistory = state.history.slice(0, state.historyStep + 1)
        newHistory.push(JSON.parse(canvasData))
        
        if (newHistory.length > 50) {
          newHistory.shift()
        }
        
        state.history = newHistory
        state.historyStep = newHistory.length - 1
      }
    },
    undo: (state) => {
      if (state.historyStep > 0) {
        state.historyStep -= 1
        state.isDirty = true
      }
    },
    redo: (state) => {
      if (state.historyStep < state.history.length - 1) {
        state.historyStep += 1
        state.isDirty = true
      }
    },
    clearCanvas: (state) => {
      if (state.fabricCanvas) {
        state.fabricCanvas.clear()
        state.isDirty = true
      }
    },
    setIsDirty: (state, action: PayloadAction<boolean>) => {
      state.isDirty = action.payload
    },
    resetCanvas: (state) => {
      return {
        ...initialState,
        fabricCanvas: state.fabricCanvas,
      }
    },
  },
})

export const {
  setCanvas,
  setActiveObject,
  setSelectedObjects,
  setZoom,
  setPan,
  setIsDrawing,
  setCurrentTool,
  setStrokeWidth,
  setStrokeColor,
  setFillColor,
  saveToHistory,
  undo,
  redo,
  clearCanvas,
  setIsDirty,
  resetCanvas,
} = canvasSlice.actions
