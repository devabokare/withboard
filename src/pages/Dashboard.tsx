import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { getBoardsAsync, createBoardAsync, deleteBoardAsync } from '../store/slices/boardSlice'
import { logout } from '../store/slices/authSlice'
import { RootState } from '../store'
import { LoadingSpinner } from '../components/LoadingSpinner'
import { 
  Plus, 
  Users, 
  Layout, 
  Clock, 
  Star, 
  Search, 
  MoreVertical, 
  Trash2, 
  Copy, 
  ExternalLink,
  LogOut,
  User,
  Grid,
  List as ListIcon
} from 'lucide-react'

export const Dashboard: React.FC = () => {
  const dispatch = useDispatch() as any
  const navigate = useNavigate()
  const { boards, isLoading } = useSelector((state: RootState) => state.board)
  const { user } = useSelector((state: RootState) => state.auth)

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newBoardTitle, setNewBoardTitle] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  useEffect(() => {
    dispatch(getBoardsAsync())
  }, [dispatch])

  const handleCreateBoard = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newBoardTitle.trim()) return

    try {
      await dispatch(createBoardAsync({ title: newBoardTitle })).unwrap()
      setNewBoardTitle('')
      setShowCreateModal(false)
      toast.success('Board created!')
    } catch (error: any) {
      toast.error(error || 'Failed to create board')
    }
  }

  const handleDeleteBoard = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this board?')) {
      try {
        await dispatch(deleteBoardAsync(id)).unwrap()
        toast.success('Board deleted')
      } catch (error) {
        toast.error('Failed to delete board')
      }
    }
  }

  const filteredBoards = boards.filter(b => 
    b.title.toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (isLoading && boards.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#fafafa] flex font-sans">
      {/* Sidebar */}
      <aside className="w-72 bg-white border-r border-gray-100 flex flex-col p-8 z-20">
        <div className="flex items-center gap-3 mb-12">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white font-black text-xs shadow-lg shadow-primary/20 rotate-3">
            LU
          </div>
          <span className="text-xl font-black tracking-tight text-gray-900">Withboard</span>
        </div>

        <nav className="space-y-2 flex-1">
          <SidebarItem icon={<Layout size={20} />} label="All Boards" active />
          <SidebarItem icon={<Clock size={20} />} label="Recent" />
          <SidebarItem icon={<Star size={20} />} label="Starred" />
          <SidebarItem icon={<Users size={20} />} label="Shared with me" />
        </nav>

        <div className="mt-auto pt-8 border-t border-gray-50">
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl mb-4">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-black">
              {user?.name[0]}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-black text-gray-900 truncate">{user?.name}</p>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest truncate">{user?.email}</p>
            </div>
          </div>
          <button 
            onClick={() => {
              dispatch(logout());
              navigate('/login');
            }}
            className="w-full flex items-center gap-3 p-3 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-2xl transition-all font-bold text-sm"
          >
            <LogOut size={20} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        <header className="h-24 bg-white/80 backdrop-blur-md border-b border-gray-100 flex items-center justify-between px-10 z-10">
          <div className="relative w-96 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-primary transition-colors" size={20} />
            <input 
              type="text" 
              placeholder="Search your boards..." 
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-primary focus:ring-0 transition-all text-sm font-medium"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center bg-gray-50 rounded-xl p-1 border border-gray-100 mr-4">
              <button onClick={() => setViewMode('grid')} className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-white text-primary shadow-sm' : 'text-gray-400'}`}><Grid size={18} /></button>
              <button onClick={() => setViewMode('list')} className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white text-primary shadow-sm' : 'text-gray-400'}`}><ListIcon size={18} /></button>
            </div>
            <button 
              onClick={() => setShowCreateModal(true)}
              className="bg-primary hover:bg-primary/90 text-white px-6 py-3 rounded-2xl font-black text-sm transition-all shadow-xl shadow-primary/20 flex items-center gap-2 active:scale-95"
            >
              <Plus size={20} />
              <span>Create Board</span>
            </button>
          </div>
        </header>

        <div className="flex-1 p-10 overflow-y-auto">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h2 className="text-3xl font-black text-gray-900 tracking-tight">Your Boards</h2>
              <p className="text-gray-400 font-bold uppercase tracking-[0.2em] text-[11px] mt-2">Manage your creative spaces</p>
            </div>
          </div>

          {filteredBoards.length === 0 ? (
            <div className="h-[50vh] flex flex-col items-center justify-center text-center">
              <div className="w-32 h-32 bg-gray-100 rounded-[2.5rem] flex items-center justify-center text-gray-300 mb-6">
                <Layout size={48} />
              </div>
              <h3 className="text-xl font-black text-gray-900">No boards found</h3>
              <p className="text-gray-400 font-medium mt-2">Start by creating your first collaborative whiteboard</p>
            </div>
          ) : (
            <div className={viewMode === 'grid' ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8" : "space-y-4"}>
              <AnimatePresence mode="popLayout">
                {filteredBoards.map((board) => (
                  <BoardCard 
                    key={board.id} 
                    board={board} 
                    viewMode={viewMode}
                    onDelete={() => handleDeleteBoard(board.id)} 
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </main>

      {/* Create Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCreateModal(false)}
              className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-[2.5rem] p-10 w-full max-w-lg relative shadow-2xl border border-gray-100"
            >
              <h3 className="text-2xl font-black text-gray-900 mb-8 tracking-tight">Create New Board</h3>
              <form onSubmit={handleCreateBoard} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Board Title</label>
                  <input
                    type="text"
                    required
                    autoFocus
                    className="block w-full px-6 py-4 bg-gray-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-primary focus:ring-0 transition-all text-gray-900 font-bold"
                    placeholder="E.g. Team Brainstorming"
                    value={newBoardTitle}
                    onChange={(e) => setNewBoardTitle(e.target.value)}
                  />
                </div>
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 px-6 py-4 rounded-2xl font-black text-gray-400 hover:bg-gray-50 transition-all uppercase tracking-widest text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-primary hover:bg-primary/90 text-white py-4 rounded-2xl font-black tracking-tight text-lg transition-all shadow-xl shadow-primary/20 active:scale-95"
                  >
                    Create
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

const BoardCard = ({ board, viewMode, onDelete }: any) => {
  const navigate = useNavigate();
  
  if (viewMode === 'list') {
    return (
      <motion.div 
        layout
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="bg-white border border-gray-100 rounded-2xl p-4 flex items-center justify-between hover:shadow-lg hover:shadow-gray-200/50 transition-all cursor-pointer group"
        onClick={() => navigate(`/board/${board.id}`)}
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
            <Layout size={24} />
          </div>
          <div>
            <h4 className="font-black text-gray-900 leading-tight">{board.title}</h4>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">
              Modified {new Date(board.updatedAt).toLocaleDateString()}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2">
            {[1, 2].map(i => (
              <div key={i} className="w-8 h-8 rounded-full border-2 border-white bg-gray-100 flex items-center justify-center text-[10px] font-black text-gray-400">
                U
              </div>
            ))}
          </div>
          <button 
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="p-2 text-gray-300 hover:text-red-500 transition-colors"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="group relative bg-white rounded-[2.5rem] border border-gray-100 shadow-sm hover:shadow-2xl hover:shadow-gray-200/50 transition-all duration-500 overflow-hidden cursor-pointer"
      onClick={() => navigate(`/board/${board.id}`)}
    >
      <div className="aspect-[4/3] bg-gray-50 relative overflow-hidden flex items-center justify-center group-hover:bg-primary/5 transition-colors duration-500">
        {board.thumbnail ? (
          <img src={board.thumbnail} alt={board.title} className="w-full h-full object-cover" />
        ) : (
          <Layout size={48} className="text-gray-200 group-hover:scale-110 group-hover:text-primary/20 transition-all duration-500" />
        )}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors duration-500" />
        
        {/* Hover Actions */}
        <div className="absolute top-6 right-6 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
          <div className="flex flex-col gap-2">
            <button className="p-3 bg-white/90 backdrop-blur shadow-xl rounded-2xl text-gray-400 hover:text-primary transition-all">
              <Star size={18} />
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              className="p-3 bg-white/90 backdrop-blur shadow-xl rounded-2xl text-gray-400 hover:text-red-500 transition-all"
            >
              <Trash2 size={18} />
            </button>
          </div>
        </div>
      </div>
      
      <div className="p-8">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h4 className="text-lg font-black text-gray-900 group-hover:text-primary transition-colors truncate max-w-[180px]">{board.title}</h4>
            <div className="flex items-center gap-2 mt-2">
              <Clock size={12} className="text-gray-300" />
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                {new Date(board.updatedAt).toLocaleDateString()}
              </p>
            </div>
          </div>
          <div className="flex -space-x-3">
             <div className="w-10 h-10 rounded-full border-4 border-white bg-primary/10 flex items-center justify-center text-primary text-xs font-black">
               {board.owner?.name?.[0] || 'O'}
             </div>
             {board.collaborators?.length > 0 && (
               <div className="w-10 h-10 rounded-full border-4 border-white bg-gray-100 flex items-center justify-center text-gray-400 text-[10px] font-black">
                 +{board.collaborators.length}
               </div>
             )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}

const SidebarItem = ({ icon, label, active = false }: any) => (
  <button className={`w-full flex items-center gap-4 p-4 rounded-[1.25rem] transition-all font-black text-sm uppercase tracking-widest ${
    active ? 'bg-primary text-white shadow-xl shadow-primary/20 scale-105' : 'text-gray-400 hover:bg-gray-50 hover:text-primary'
  }`}>
    {icon}
    <span>{label}</span>
  </button>
)
