import React, { useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { getBoardAsync } from '../store/slices/boardSlice'
import { setCanvas, setCurrentTool, saveToHistory, undo, redo, setStrokeColor } from '../store/slices/canvasSlice'
import { RootState, AppDispatch } from '../store'
import { LoadingSpinner } from '../components/LoadingSpinner'
import { fabric } from 'fabric'
import { jsPDF } from 'jspdf'
import toast from 'react-hot-toast'
import logo from '../assets/logo.png'
import { 
  Type, 
  Square, 
  Circle as CircleIcon, 
  Minus, 
  Eraser, 
  Undo2, 
  Redo2,
  MousePointer2,
  Pencil,
  Share2,
  Download,
  Save,
  Hand,
  ChevronLeft,
  Image as ImageIcon
} from 'lucide-react'

export const Whiteboard: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const dispatch = useDispatch<AppDispatch>()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const fabricCanvasRef = useRef<fabric.Canvas | null>(null)
  
  const { currentBoard, isLoading, error } = useSelector((state: RootState) => state.board)
  const { currentTool, strokeColor, history, historyStep } = useSelector((state: RootState) => state.canvas)

  const drawingStateRef = useRef({
    isMouseDown: false,
    startPoint: { x: 0, y: 0 },
    activeShape: null as fabric.Object | null,
    currentTool: 'select',
    strokeColor: '#000000',
    lastMouseX: 0,
    lastMouseY: 0
  })

  // Sync tool and color to ref for use in listeners without re-renders
  useEffect(() => {
    drawingStateRef.current.currentTool = currentTool
    drawingStateRef.current.strokeColor = strokeColor
    
    if (fabricCanvasRef.current) {
      const canvas = fabricCanvasRef.current
      canvas.isDrawingMode = currentTool === 'pen'
      if (canvas.isDrawingMode) {
        canvas.freeDrawingBrush.width = 3
        canvas.freeDrawingBrush.color = strokeColor
      }
      
      canvas.selection = currentTool === 'select'
      canvas.defaultCursor = currentTool === 'hand' ? 'grab' : 'default'
      
      canvas.forEachObject(obj => {
        obj.selectable = currentTool === 'select'
        obj.evented = true
      })
    }
  }, [currentTool, strokeColor])

  useEffect(() => {
    if (id) {
      dispatch(getBoardAsync(id))
    }
  }, [dispatch, id])

  useEffect(() => {
    if (!isLoading && currentBoard && canvasRef.current && containerRef.current && !fabricCanvasRef.current) {
      const container = containerRef.current
      const canvas = new fabric.Canvas(canvasRef.current, {
        width: container.clientWidth || 800,
        height: container.clientHeight || 600,
        backgroundColor: '#ffffff',
        preserveObjectStacking: true
      })
      
      fabricCanvasRef.current = canvas
      dispatch(setCanvas(canvas))
      
      // Add Logo Watermark to Canvas (Centered)
      fabric.Image.fromURL(logo, (img) => {
        const scale = 0.8
        img.set({
          left: (canvas.width! / 2) - (img.getScaledWidth() / 2),
          top: (canvas.height! / 2) - (img.getScaledHeight() / 2),
          scaleX: scale,
          scaleY: scale,
          opacity: 0.1,
          selectable: false,
          evented: false,
          hoverCursor: 'default',
          name: 'watermark'
        })
        canvas.add(img)
        canvas.sendToBack(img)
      })

      const handleResize = () => {
        if (containerRef.current && fabricCanvasRef.current) {
          const canvas = fabricCanvasRef.current
          canvas.setDimensions({
            width: containerRef.current.clientWidth,
            height: containerRef.current.clientHeight,
          })
          
          // Keep watermark centered on resize
          canvas.forEachObject(obj => {
            if (obj.name === 'watermark') {
              obj.set({
                left: (canvas.width! / 2) - (obj.getScaledWidth() / 2),
                top: (canvas.height! / 2) - (obj.getScaledHeight() / 2)
              })
              obj.setCoords()
            }
          })
          canvas.renderAll()
        }
      }
      window.addEventListener('resize', handleResize)
      
      // Manual history saving to avoid re-renders during active drawing
      const saveHist = () => {
        const state = drawingStateRef.current
        if (!state.isMouseDown) {
          dispatch(saveToHistory())
        }
      }
      
      canvas.on('object:modified', saveHist)
      canvas.on('object:added', (e) => {
        if (!e.target?.type || e.target.type !== 'rect' && e.target.type !== 'circle' && e.target.type !== 'line') {
          saveHist()
        }
      })

      canvas.on('mouse:wheel', (opt) => {
        const delta = opt.e.deltaY
        let zoom = canvas.getZoom()
        zoom *= 0.999 ** delta
        if (zoom > 20) zoom = 20
        if (zoom < 0.01) zoom = 0.01
        canvas.zoomToPoint({ x: opt.e.offsetX, y: opt.e.offsetY }, zoom)
        opt.e.preventDefault()
        opt.e.stopPropagation()
      })

      canvas.on('mouse:down', (options) => {
        const state = drawingStateRef.current
        const evt = options.e as any
        
        if (state.currentTool === 'hand' || evt.altKey || evt.button === 1) {
          state.isMouseDown = true
          state.lastMouseX = evt.clientX
          state.lastMouseY = evt.clientY
          canvas.defaultCursor = 'grabbing'
          return
        }

        if (state.currentTool === 'eraser') {
          if (options.target && (options.target as any).name !== 'watermark') {
            canvas.remove(options.target)
            canvas.renderAll()
            dispatch(saveToHistory())
          }
          return
        }

        if (state.currentTool === 'select' || state.currentTool === 'pen') return

        const pointer = canvas.getPointer(options.e)
        const x = pointer.x
        const y = pointer.y
        
        state.isMouseDown = true
        state.startPoint = { x, y }

        let shape: fabric.Object | null = null

        if (state.currentTool === 'rectangle') {
          shape = new fabric.Rect({
            left: x,
            top: y,
            width: 0,
            height: 0,
            fill: 'transparent',
            stroke: state.strokeColor,
            strokeWidth: 2,
          })
        } else if (state.currentTool === 'circle') {
          shape = new fabric.Circle({
            left: x,
            top: y,
            radius: 0,
            fill: 'transparent',
            stroke: state.strokeColor,
            strokeWidth: 2,
          })
        } else if (state.currentTool === 'line') {
          shape = new fabric.Line([x, y, x, y], {
            stroke: state.strokeColor,
            strokeWidth: 2,
          })
        } else if (state.currentTool === 'text') {
          const text = new fabric.IText('Type here...', {
            left: x,
            top: y,
            fontSize: 24,
            fill: state.strokeColor,
            fontFamily: 'Inter, sans-serif'
          })
          canvas.add(text)
          canvas.setActiveObject(text)
          text.enterEditing()
          state.isMouseDown = false
          return
        }

        if (shape) {
          canvas.add(shape)
          state.activeShape = shape
        }
      })

      canvas.on('mouse:move', (options) => {
        const state = drawingStateRef.current
        const evt = options.e as any

        if (state.isMouseDown && (state.currentTool === 'hand' || evt.altKey || evt.button === 1)) {
          const deltaX = evt.clientX - state.lastMouseX
          const deltaY = evt.clientY - state.lastMouseY
          canvas.relativePan(new fabric.Point(deltaX, deltaY))
          state.lastMouseX = evt.clientX
          state.lastMouseY = evt.clientY
          return
        }

        if (!state.isMouseDown || !state.activeShape) return
        
        const pointer = canvas.getPointer(options.e)
        const x = pointer.x
        const y = pointer.y

        if (state.currentTool === 'rectangle') {
          const rect = state.activeShape as fabric.Rect
          rect.set({
            width: Math.abs(x - state.startPoint.x),
            height: Math.abs(y - state.startPoint.y),
            left: Math.min(x, state.startPoint.x),
            top: Math.min(y, state.startPoint.y),
          })
        } else if (state.currentTool === 'circle') {
          const circle = state.activeShape as fabric.Circle
          const radius = Math.sqrt(Math.pow(x - state.startPoint.x, 2) + Math.pow(y - state.startPoint.y, 2)) / 2
          circle.set({
            radius: radius,
            left: Math.min(x, state.startPoint.x),
            top: Math.min(y, state.startPoint.y),
          })
        } else if (state.currentTool === 'line') {
          const line = state.activeShape as fabric.Line
          line.set({ x2: x, y2: y })
        }
        
        if (state.activeShape && typeof state.activeShape.setCoords === 'function') {
          state.activeShape.setCoords()
        }
        canvas.renderAll()
      })

      canvas.on('mouse:up', () => {
        const state = drawingStateRef.current
        if (state.activeShape) {
          dispatch(saveToHistory())
        }
        state.isMouseDown = false
        state.activeShape = null
        canvas.defaultCursor = state.currentTool === 'hand' ? 'grab' : 'default'
      })

      return () => {
        window.removeEventListener('resize', handleResize)
        canvas.dispose()
        fabricCanvasRef.current = null
      }
    }
  }, [isLoading, currentBoard, dispatch])

  useEffect(() => {
    if (fabricCanvasRef.current && history && history[historyStep]) {
      const canvas = fabricCanvasRef.current
      canvas.off('object:added')
      canvas.off('object:modified')
      canvas.off('object:removed')
      
      canvas.loadFromJSON(history[historyStep], () => {
        canvas.renderAll()
      })
    }
  }, [historyStep, history, dispatch])

  const handleToolSelect = (tool: string) => {
    if (tool === 'image') {
      fileInputRef.current?.click()
      return
    }
    dispatch(setCurrentTool(tool))
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !fabricCanvasRef.current) return

    const reader = new FileReader()
    reader.onload = (f) => {
      const data = f.target?.result as string
      fabric.Image.fromURL(data, (img) => {
        const canvas = fabricCanvasRef.current!
        
        // Scale image to reasonable size (max 50% of viewport)
        const maxDim = Math.min(canvas.width!, canvas.height!) * 0.5
        const scale = Math.min(maxDim / img.width!, maxDim / img.height!)
        
        const center = canvas.getVpCenter()
        
        img.set({
          left: center.x,
          top: center.y,
          originX: 'center',
          originY: 'center',
          scaleX: scale,
          scaleY: scale,
          selectable: true
        })
        
        canvas.add(img)
        canvas.bringToFront(img)
        canvas.setActiveObject(img)
        img.setCoords()
        canvas.renderAll()
        
        // Automatically switch to select tool to allow immediate movement
        dispatch(setCurrentTool('select'))
        dispatch(saveToHistory())
      })
    }
    reader.readAsDataURL(file)
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleClear = () => {
    if (fabricCanvasRef.current && window.confirm('Clear everything on the board?')) {
      fabricCanvasRef.current.clear()
      fabricCanvasRef.current.setBackgroundColor('#ffffff', () => {
        fabricCanvasRef.current?.renderAll()
        dispatch(saveToHistory())
      })
    }
  }

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href)
    toast.success('Link copied!')
  }

  const handleExport = () => {
    if (!fabricCanvasRef.current) return
    const canvas = fabricCanvasRef.current
    const dataURL = canvas.toDataURL({ format: 'png', quality: 1 })
    
    const pdf = new jsPDF({
      orientation: canvas.width! > canvas.height! ? 'l' : 'p',
      unit: 'px',
      format: [canvas.width!, canvas.height!],
    })

    const logoImg = new Image()
    logoImg.src = logo
    logoImg.onload = () => {
      pdf.addImage(dataURL, 'PNG', 0, 0, canvas.width!, canvas.height!)
      
      // Add Center Watermark to PDF
      const waterWidth = 300
      const waterHeight = 80
      pdf.setGState(new (pdf as any).GState({ opacity: 0.1 }))
      pdf.addImage(
        logoImg, 
        'PNG', 
        (canvas.width! / 2) - (waterWidth / 2), 
        (canvas.height! / 2) - (waterHeight / 2), 
        waterWidth, 
        waterHeight
      )
      
      pdf.save(`${currentBoard?.title || 'whiteboard'}.pdf`)
      toast.success('PDF Exported with Center Watermark!')
    }
    
    logoImg.onerror = () => {
      pdf.addImage(dataURL, 'PNG', 0, 0, canvas.width!, canvas.height!)
      pdf.save(`${currentBoard?.title || 'whiteboard'}.pdf`)
      toast.error('Logo failed to load for PDF.')
    }
  }

  if (isLoading) {
    return <div className="h-screen flex items-center justify-center"><LoadingSpinner size="lg" /></div>
  }

  if (error || !currentBoard) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-gray-50 space-y-4">
        <h2 className="text-2xl font-black text-gray-900">Oops! Board not found.</h2>
        <p className="text-gray-500">The board you are looking for doesn't exist or was deleted.</p>
        <button onClick={() => navigate('/dashboard')} className="btn-primary flex items-center gap-2">
          <ChevronLeft size={20} />
          <span>Back to Dashboard</span>
        </button>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-white overflow-hidden">
      <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between z-10 shadow-sm">
        <div className="flex items-center space-x-6">
          <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-900" title="Back to Dashboard">
            <ChevronLeft size={24} />
          </button>
          <div className="flex items-center">
            <img src={logo} alt="Liftuplabs" className="h-10 w-auto object-contain" />
          </div>
          <div className="h-8 w-px bg-gray-100" />
          <div>
            <h1 className="text-xl font-black text-gray-900 tracking-tight">{currentBoard.title}</h1>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Live Collaboration</p>
            </div>
          </div>
        </div>
        
        <div className="flex items-center space-x-6">
          <div className="flex items-center bg-gray-50 rounded-full p-1 border border-gray-100 shadow-inner">
             <button onClick={() => dispatch(undo())} className="p-2 text-gray-400 hover:text-primary transition-all hover:bg-white rounded-full shadow-sm" title="Undo"><Undo2 size={20} /></button>
             <button onClick={() => dispatch(redo())} className="p-2 text-gray-400 hover:text-primary transition-all hover:bg-white rounded-full shadow-sm" title="Redo"><Redo2 size={20} /></button>
          </div>
          <div className="h-6 w-px bg-gray-200" />
          <HeaderBtn icon={<Share2 size={18} />} label="Share" onClick={handleShare} />
          <HeaderBtn icon={<Download size={18} />} label="Export" onClick={handleExport} />
          <button onClick={handleClear} className="text-xs font-black text-red-400 hover:text-red-500 uppercase tracking-widest transition-colors mr-2">
            Clear All
          </button>
          <button className="bg-primary hover:bg-primary/90 text-white px-6 py-2.5 rounded-full font-black text-sm transition-all shadow-xl shadow-primary/20 flex items-center gap-2 transform active:scale-95">
            <Save size={18} />
            <span>Save Changes</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden relative">
        <aside className="w-20 bg-white border-r border-gray-100 flex flex-col items-center py-8 space-y-6 z-10 shadow-lg">
          <ToolBtn id="select" icon={<MousePointer2 size={22} />} active={currentTool === 'select'} onClick={handleToolSelect} label="Select" />
          <ToolBtn id="hand" icon={<Hand size={22} />} active={currentTool === 'hand'} onClick={handleToolSelect} label="Move" />
          <ToolBtn id="pen" icon={<Pencil size={22} />} active={currentTool === 'pen'} onClick={handleToolSelect} label="Draw" />
          <div className="h-px w-10 bg-gray-50" />
          <ToolBtn id="rectangle" icon={<Square size={22} />} active={currentTool === 'rectangle'} onClick={handleToolSelect} label="Rect" />
          <ToolBtn id="circle" icon={<CircleIcon size={22} />} active={currentTool === 'circle'} onClick={handleToolSelect} label="Circle" />
          <ToolBtn id="line" icon={<Minus size={22} />} active={currentTool === 'line'} onClick={handleToolSelect} label="Line" />
          <ToolBtn id="text" icon={<Type size={22} />} active={currentTool === 'text'} onClick={handleToolSelect} label="Text" />
          <ToolBtn id="image" icon={<ImageIcon size={22} />} active={currentTool === 'image'} onClick={handleToolSelect} label="Image" />
          <div className="h-px w-10 bg-gray-50" />
          <ToolBtn id="eraser" icon={<Eraser size={22} />} active={currentTool === 'eraser'} onClick={handleToolSelect} label="Erase" />
          
          <div className="mt-auto flex flex-col items-center pb-4">
            <div className="relative group p-1.5 rounded-2xl border-2 border-gray-50 hover:border-primary transition-all shadow-sm">
              <div className="w-8 h-8 rounded-xl cursor-pointer shadow-inner" style={{ backgroundColor: strokeColor }}>
                <input type="color" value={strokeColor} onChange={(e) => dispatch(setStrokeColor(e.target.value))} className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" />
              </div>
            </div>
          </div>
        </aside>

        <main ref={containerRef} className="flex-1 bg-[#fafafa] relative overflow-hidden">
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*" 
            onChange={handleImageUpload} 
          />
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none z-0" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '30px 30px' }} />
          <canvas ref={canvasRef} className="cursor-crosshair shadow-2xl" />
          
          <div className="absolute bottom-8 right-8 bg-white/90 backdrop-blur-xl rounded-[2rem] shadow-2xl border border-white p-5 flex items-center gap-6 animate-in fade-in slide-in-from-bottom-4 duration-700 z-10">
            <div className="flex -space-x-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="w-12 h-12 rounded-full border-4 border-white bg-gray-200 flex items-center justify-center text-sm font-black shadow-lg transform transition-transform hover:scale-110" style={{ backgroundColor: i === 1 ? '#F97316' : i === 2 ? '#10B981' : '#8B5CF6', color: 'white' }}>
                  {i === 1 ? 'Y' : i === 2 ? 'A' : 'M'}
                </div>
              ))}
              <div className="w-12 h-12 rounded-full border-4 border-white bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-400 shadow-lg">
                +8
              </div>
            </div>
            <div>
              <p className="text-sm font-black text-gray-900 leading-tight">11 Active Users</p>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-0.5">Brainstorming Session</p>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

const ToolBtn = ({ id, icon, active, onClick, label }: any) => (
  <button
    onClick={() => onClick(id)}
    className={`group flex flex-col items-center gap-1.5 transition-all duration-300 ${active ? 'scale-110' : 'hover:scale-105'}`}
  >
    <div className={`w-12 h-12 flex items-center justify-center rounded-2xl transition-all duration-300 ${
      active ? 'bg-primary text-white shadow-2xl shadow-primary/40 rotate-2' : 'bg-white text-gray-400 hover:text-primary hover:shadow-xl hover:shadow-gray-200 border border-transparent hover:border-gray-100'
    }`}>
      {icon}
    </div>
    <span className={`text-[10px] font-black uppercase tracking-tighter transition-colors ${active ? 'text-primary' : 'text-gray-300 group-hover:text-gray-400'}`}>
      {label}
    </span>
  </button>
)

const HeaderBtn = ({ icon, label, onClick }: any) => (
  <button onClick={onClick} className="flex items-center gap-2 px-5 py-2.5 rounded-full text-gray-500 hover:bg-gray-50 hover:text-primary transition-all font-black text-sm group">
    <div className="transition-transform group-hover:scale-110 group-active:scale-95">
      {icon}
    </div>
    <span className="tracking-tight">{label}</span>
  </button>
)




