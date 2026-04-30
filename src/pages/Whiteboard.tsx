import React, { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { getBoardAsync } from '../store/slices/boardSlice'
import { setCanvas, setCurrentTool, saveToHistory, undo, redo, setStrokeColor, setZoom } from '../store/slices/canvasSlice'
import { RootState } from '../store'
import { LoadingSpinner } from '../components/LoadingSpinner'
import { fabric } from 'fabric'
import { jsPDF } from 'jspdf'
import toast from 'react-hot-toast'
import logo from '../assets/logo.png'
import { useSocket } from '../hooks/useSocket'
import { motion, AnimatePresence } from 'framer-motion'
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
  Image as ImageIcon,
  Users,
  StickyNote,
  MessageSquare,
  Maximize2
} from 'lucide-react'

interface RemoteCursor {
  userId: string;
  userName: string;
  position: { x: number, y: number };
}

export const Whiteboard: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const dispatch = useDispatch() as any
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const fabricCanvasRef = useRef<fabric.Canvas | null>(null)
  const socket = useSocket(id)
  
  const { currentBoard, isLoading } = useSelector((state: RootState) => state.board)
  const { currentTool, strokeColor, history, historyStep } = useSelector((state: RootState) => state.canvas)
  const { user } = useSelector((state: RootState) => state.auth)
  const [remoteCursors, setRemoteCursors] = useState<Record<string, RemoteCursor>>({})
  const GRID_SIZE = 20;

  const drawingStateRef = useRef({
    isMouseDown: false,
    startPoint: { x: 0, y: 0 },
    activeShape: null as fabric.Object | null,
    currentTool: 'select',
    strokeColor: '#000000',
    lastMouseX: 0,
    lastMouseY: 0
  })

  // Socket listeners for real-time collaboration
  useEffect(() => {
    if (!socket || !fabricCanvasRef.current) return;

    socket.on('cursor-update', ({ userId, userName, position }) => {
      if (userId === user?.id) return;
      setRemoteCursors(prev => ({
        ...prev,
        [userId]: { userId, userName, position }
      }));
    });

    socket.on('elements-sync', (elements) => {
      const canvas = fabricCanvasRef.current;
      if (!canvas) return;
      canvas.loadFromJSON(elements, () => {
        canvas.renderAll();
      });
    });

    return () => {
      socket.off('cursor-update');
      socket.off('elements-sync');
    };
  }, [socket, user]);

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

  const saveHist = () => {
    const state = drawingStateRef.current
    if (!state.isMouseDown && fabricCanvasRef.current) {
      dispatch(saveToHistory())
      if (socket) {
        socket.emit('element-update', {
          boardId: id,
          elements: fabricCanvasRef.current.toJSON()
        });
      }
    }
  }

  useEffect(() => {
    if (!isLoading && currentBoard && canvasRef.current && containerRef.current && !fabricCanvasRef.current) {
      const container = containerRef.current
      const canvas = new fabric.Canvas(canvasRef.current, {
        width: container.clientWidth || 800,
        height: container.clientHeight || 600,
        backgroundColor: '#ffffff',
        preserveObjectStacking: true,
        stopContextMenu: true,
        fireRightClick: true,
      })
      
      fabricCanvasRef.current = canvas
      dispatch(setCanvas(canvas))

      // Load initial elements
      if (currentBoard.elements) {
        canvas.loadFromJSON(currentBoard.elements, () => {
          canvas.renderAll();
        });
      }

      // Zoom logic
      canvas.on('mouse:wheel', (opt) => {
        const delta = opt.e.deltaY;
        let zoom = canvas.getZoom();
        zoom *= 0.999 ** delta;
        if (zoom > 20) zoom = 20;
        if (zoom < 0.01) zoom = 0.01;
        canvas.zoomToPoint({ x: opt.e.offsetX, y: opt.e.offsetY }, zoom);
        opt.e.preventDefault();
        opt.e.stopPropagation();
        dispatch(setZoom(zoom));
      });

      // Snapping logic
      canvas.on('object:moving', (options) => {
        if (!options.target) return;
        options.target.set({
          left: Math.round(options.target.left! / GRID_SIZE) * GRID_SIZE,
          top: Math.round(options.target.top! / GRID_SIZE) * GRID_SIZE
        });
      });

      canvas.on('object:modified', saveHist)
      canvas.on('object:added', (e) => {
        if (!e.target?.type || (e.target.type !== 'rect' && e.target.type !== 'circle' && e.target.type !== 'line' && e.target.type !== 'group')) {
          saveHist()
        }
      })

      canvas.on('mouse:move', (options) => {
        const state = drawingStateRef.current
        const evt = options.e as any
        const pointer = canvas.getPointer(options.e)

        if (socket && id && user) {
          socket.emit('cursor-move', {
            boardId: id,
            position: { x: pointer.x, y: pointer.y },
            userId: user.id,
            userName: user.name
          });
        }

        if (state.isMouseDown && (state.currentTool === 'hand' || evt.altKey || evt.button === 1)) {
          const deltaX = evt.clientX - state.lastMouseX
          const deltaY = evt.clientY - state.lastMouseY
          canvas.relativePan(new fabric.Point(deltaX, deltaY))
          state.lastMouseX = evt.clientX
          state.lastMouseY = evt.clientY
          return
        }

        if (!state.isMouseDown || !state.activeShape) return
        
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
          if (options.target) {
            canvas.remove(options.target)
            canvas.renderAll()
            saveHist()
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
        } else if (state.currentTool === 'sticky') {
          const rect = new fabric.Rect({
            width: 150,
            height: 150,
            fill: '#fef3c7',
            shadow: new fabric.Shadow({ color: 'rgba(0,0,0,0.1)', blur: 10, offsetX: 5, offsetY: 5 }),
          });
          const text = new fabric.IText('Sticky Note', {
            fontSize: 16,
            left: 75,
            top: 75,
            originX: 'center',
            originY: 'center',
            fontFamily: 'Inter, sans-serif'
          });
          const group = new fabric.Group([rect, text], {
            left: x,
            top: y,
          });
          canvas.add(group);
          canvas.setActiveObject(group);
          state.isMouseDown = false;
          saveHist();
          return;
        }

        if (shape) {
          canvas.add(shape)
          state.activeShape = shape
        }
      })

      canvas.on('mouse:up', () => {
        const state = drawingStateRef.current
        if (state.activeShape) {
          saveHist()
        }
        state.isMouseDown = false
        state.activeShape = null
        canvas.defaultCursor = state.currentTool === 'hand' ? 'grab' : 'default'
      })

      const handleResize = () => {
        if (containerRef.current && fabricCanvasRef.current) {
          fabricCanvasRef.current.setDimensions({
            width: containerRef.current.clientWidth,
            height: containerRef.current.clientHeight,
          })
          fabricCanvasRef.current.renderAll()
        }
      }
      window.addEventListener('resize', handleResize)

      return () => {
        window.removeEventListener('resize', handleResize)
        canvas.dispose()
        fabricCanvasRef.current = null
      }
    }
  }, [isLoading, currentBoard, dispatch, id, socket, user])

  useEffect(() => {
    if (fabricCanvasRef.current && history && history[historyStep]) {
      const canvas = fabricCanvasRef.current
      canvas.off('object:added')
      canvas.off('object:modified')
      canvas.off('object:removed')
      
      canvas.loadFromJSON(history[historyStep], () => {
        canvas.renderAll()
        canvas.on('object:modified', saveHist)
        canvas.on('object:added', (e) => {
          if (!e.target?.type || (e.target.type !== 'rect' && e.target.type !== 'circle' && e.target.type !== 'line' && e.target.type !== 'group')) {
            saveHist()
          }
        })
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
        
        dispatch(setCurrentTool('select'))
        saveHist()
      })
    }
    reader.readAsDataURL(file)
    if (fileInputRef.current) fileInputRef.current.value = ''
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
    pdf.addImage(dataURL, 'PNG', 0, 0, canvas.width!, canvas.height!)
    pdf.save(`${currentBoard?.title || 'whiteboard'}.pdf`)
    toast.success('PDF Exported!')
  }

  if (isLoading) return <div className="h-screen flex items-center justify-center bg-white"><LoadingSpinner size="lg" /></div>

  return (
    <div className="h-screen flex flex-col bg-white overflow-hidden font-sans selection:bg-primary/20">
      {/* Remote Cursors Container */}
      <div className="absolute inset-0 pointer-events-none z-50 overflow-hidden">
        {Object.values(remoteCursors).map((cursor) => (
          <motion.div
            key={cursor.userId}
            initial={false}
            animate={{ x: cursor.position.x, y: cursor.position.y }}
            transition={{ type: "spring", damping: 25, stiffness: 200, mass: 0.5 }}
            className="absolute flex flex-col items-center"
          >
            <MousePointer2 className="text-primary fill-primary drop-shadow-sm" size={18} />
            <div className="bg-primary text-white text-[10px] font-black px-2 py-1 rounded-lg shadow-xl whitespace-nowrap mt-1 border border-white/20">
              {cursor.userName}
            </div>
          </motion.div>
        ))}
      </div>

      <motion.header 
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className="bg-white/80 backdrop-blur-xl border-b border-gray-100 px-6 py-4 flex items-center justify-between z-20 shadow-sm"
      >
        <div className="flex items-center space-x-6">
          <button onClick={() => navigate('/dashboard')} className="p-2.5 hover:bg-gray-50 rounded-2xl transition-all text-gray-400 hover:text-gray-900 group">
            <ChevronLeft size={24} className="group-hover:-translate-x-0.5 transition-transform" />
          </button>
          <div className="h-10 w-10 bg-primary rounded-xl flex items-center justify-center text-white font-black text-xs shadow-lg shadow-primary/20 rotate-3">
            LU
          </div>
          <div className="h-8 w-px bg-gray-100" />
          <div>
            <h1 className="text-xl font-black text-gray-900 tracking-tight leading-none">{currentBoard?.title}</h1>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              <p className="text-[10px] text-gray-400 font-black uppercase tracking-[0.15em]">Live Collaboration</p>
            </div>
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="flex items-center bg-gray-50/50 rounded-2xl p-1 border border-gray-100">
             <button onClick={() => dispatch(undo())} className="p-2.5 text-gray-400 hover:text-primary transition-all hover:bg-white rounded-xl hover:shadow-sm" title="Undo"><Undo2 size={18} /></button>
             <button onClick={() => dispatch(redo())} className="p-2.5 text-gray-400 hover:text-primary transition-all hover:bg-white rounded-xl hover:shadow-sm" title="Redo"><Redo2 size={18} /></button>
          </div>
          <HeaderBtn icon={<Share2 size={18} />} label="Share" onClick={handleShare} />
          <HeaderBtn icon={<Download size={18} />} label="Export" onClick={handleExport} />
          <button className="bg-primary hover:bg-primary/90 text-white px-6 py-3 rounded-2xl font-black text-sm transition-all shadow-xl shadow-primary/20 flex items-center gap-2 active:scale-95">
            <Save size={18} />
            <span>Save</span>
          </button>
        </div>
      </motion.header>

      <div className="flex-1 flex overflow-hidden relative">
        <motion.aside 
          initial={{ x: -100 }}
          animate={{ x: 0 }}
          className="w-24 bg-white border-r border-gray-100 flex flex-col items-center py-8 space-y-4 z-20"
        >
          <ToolBtn id="select" icon={<MousePointer2 size={20} />} active={currentTool === 'select'} onClick={handleToolSelect} label="Select" />
          <ToolBtn id="hand" icon={<Hand size={20} />} active={currentTool === 'hand'} onClick={handleToolSelect} label="Move" />
          <ToolBtn id="pen" icon={<Pencil size={20} />} active={currentTool === 'pen'} onClick={handleToolSelect} label="Draw" />
          <div className="h-px w-10 bg-gray-100 my-2" />
          <ToolBtn id="sticky" icon={<StickyNote size={20} />} active={currentTool === 'sticky'} onClick={handleToolSelect} label="Sticky" />
          <ToolBtn id="rectangle" icon={<Square size={20} />} active={currentTool === 'rectangle'} onClick={handleToolSelect} label="Rect" />
          <ToolBtn id="circle" icon={<CircleIcon size={20} />} active={currentTool === 'circle'} onClick={handleToolSelect} label="Circle" />
          <ToolBtn id="line" icon={<Minus size={20} />} active={currentTool === 'line'} onClick={handleToolSelect} label="Line" />
          <ToolBtn id="text" icon={<Type size={20} />} active={currentTool === 'text'} onClick={handleToolSelect} label="Text" />
          <ToolBtn id="image" icon={<ImageIcon size={20} />} active={currentTool === 'image'} onClick={handleToolSelect} label="Image" />
          <div className="h-px w-10 bg-gray-100 my-2" />
          <ToolBtn id="eraser" icon={<Eraser size={20} />} active={currentTool === 'eraser'} onClick={handleToolSelect} label="Erase" />
          
          <div className="mt-auto pb-4">
            <div className="relative group p-1.5 rounded-2xl border-2 border-gray-50 hover:border-primary transition-all shadow-sm">
              <div className="w-8 h-8 rounded-xl cursor-pointer shadow-inner" style={{ backgroundColor: strokeColor }}>
                <input type="color" value={strokeColor} onChange={(e) => dispatch(setStrokeColor(e.target.value))} className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" />
              </div>
            </div>
          </div>
        </motion.aside>

        <main ref={containerRef} className="flex-1 bg-[#fafafa] relative overflow-hidden">
          <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
          <div className="absolute inset-0 opacity-[0.05] pointer-events-none z-0" style={{ backgroundImage: 'radial-gradient(#000 1.5px, transparent 1.5px)', backgroundSize: '40px 40px' }} />
          <canvas ref={canvasRef} className="cursor-crosshair" />
          
          {/* Presence Indicator */}
          <AnimatePresence>
            <motion.div 
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="absolute bottom-8 right-8 bg-white/90 backdrop-blur-2xl rounded-[2.5rem] shadow-2xl border border-white p-6 flex items-center gap-6 z-20 shadow-primary/5"
            >
              <div className="flex -space-x-4">
                <div className="w-14 h-14 rounded-full border-4 border-white bg-primary flex items-center justify-center text-lg font-black text-white shadow-xl rotate-3">
                  {user?.name[0]}
                </div>
                {Object.values(remoteCursors).slice(0, 2).map((c, i) => (
                  <div key={c.userId} className={`w-14 h-14 rounded-full border-4 border-white bg-indigo-500 flex items-center justify-center text-lg font-black text-white shadow-xl ${i % 2 === 0 ? '-rotate-3' : 'rotate-6'}`}>
                    {c.userName[0]}
                  </div>
                ))}
                {Object.keys(remoteCursors).length > 2 && (
                  <div className="w-14 h-14 rounded-full border-4 border-white bg-gray-100 flex items-center justify-center text-xs font-black text-gray-400 shadow-xl">
                    +{Object.keys(remoteCursors).length - 2}
                  </div>
                )}
              </div>
              <div>
                <p className="text-base font-black text-gray-900 leading-tight">
                  {Object.keys(remoteCursors).length + 1} People
                </p>
                <p className="text-[11px] text-gray-400 font-black uppercase tracking-widest mt-1">Editing Now</p>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Quick Controls */}
          <div className="absolute bottom-8 left-8 flex items-center gap-3 z-20">
            <button className="w-14 h-14 bg-white rounded-2xl shadow-xl border border-gray-100 flex items-center justify-center text-gray-400 hover:text-primary transition-all active:scale-95 group">
              <MessageSquare size={24} className="group-hover:scale-110 transition-transform" />
            </button>
            <button className="w-14 h-14 bg-white rounded-2xl shadow-xl border border-gray-100 flex items-center justify-center text-gray-400 hover:text-primary transition-all active:scale-95 group">
              <Maximize2 size={24} className="group-hover:scale-110 transition-transform" />
            </button>
          </div>
        </main>
      </div>
    </div>
  )
}

const ToolBtn = ({ id, icon, active, onClick, label }: any) => (
  <button
    onClick={() => onClick(id)}
    className="group flex flex-col items-center gap-2"
  >
    <div className={`w-14 h-14 flex items-center justify-center rounded-2xl transition-all duration-300 relative ${
      active ? 'bg-primary text-white shadow-2xl shadow-primary/40 scale-105' : 'bg-white text-gray-400 hover:text-primary hover:bg-gray-50'
    }`}>
      {icon}
      {active && <motion.div layoutId="active-tool" className="absolute -inset-1 rounded-[1.25rem] border-2 border-primary/20" />}
    </div>
    <span className={`text-[10px] font-black uppercase tracking-widest transition-colors ${active ? 'text-primary' : 'text-gray-300'}`}>
      {label}
    </span>
  </button>
)

const HeaderBtn = ({ icon, label, onClick }: any) => (
  <button onClick={onClick} className="flex items-center gap-2.5 px-5 py-2.5 rounded-2xl text-gray-500 hover:bg-gray-50 hover:text-primary transition-all font-black text-xs uppercase tracking-widest group">
    <div className="transition-transform group-hover:scale-125 duration-300">{icon}</div>
    <span>{label}</span>
  </button>
)
