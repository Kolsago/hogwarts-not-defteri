'use client'

import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { db, auth } from '@/lib/firebase'
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, query, orderBy } from 'firebase/firestore'
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, User } from 'firebase/auth'

interface Note {
  id: string
  title: string
  content: string
  house: string | null
  role: string | null
  createdAt: number
  updatedAt: number
}

const HOUSES = [
  { name: 'Gryffindor', animal: '🦁', color: '#d4af37', gradient: 'linear-gradient(135deg, #740001 0%, #d4af37 100%)', bgGradient: 'linear-gradient(135deg, #1a0a0a 0%, #2a1a0a 30%, #740001 60%, #d4af37 100%)', doorColor: '#740001', doorHighlight: '#d4af37', particleColor: '#d4af37', effectIcon: '🔥', doorPattern: 'repeating-linear-gradient(45deg, #740001 0px, #740001 10px, #8a0a0a 10px, #8a0a0a 20px)' },
  { name: 'Slytherin', animal: '🐍', color: '#2e8b57', gradient: 'linear-gradient(135deg, #1a472a 0%, #2e8b57 100%)', bgGradient: 'linear-gradient(135deg, #0a1a0a 0%, #0a2a1a 30%, #1a472a 60%, #2e8b57 100%)', doorColor: '#1a472a', doorHighlight: '#2e8b57', particleColor: '#2e8b57', effectIcon: '🌊', doorPattern: 'repeating-linear-gradient(45deg, #1a472a 0px, #1a472a 10px, #2a5a3a 10px, #2a5a3a 20px)' },
  { name: 'Hufflepuff', animal: '🦡', color: '#ffd700', gradient: 'linear-gradient(135deg, #ecb939 0%, #ffd700 100%)', bgGradient: 'linear-gradient(135deg, #2a2a1a 0%, #3a3a2a 30%, #ecb939 60%, #ffd700 100%)', doorColor: '#ecb939', doorHighlight: '#ffd700', particleColor: '#ffd700', effectIcon: '🌿', doorPattern: 'repeating-linear-gradient(45deg, #ecb939 0px, #ecb939 10px, #ffd700 10px, #ffd700 20px)' },
  { name: 'Ravenclaw', animal: '🦅', color: '#4169e1', gradient: 'linear-gradient(135deg, #0e1a40 0%, #4169e1 100%)', bgGradient: 'linear-gradient(135deg, #0a0a1a 0%, #0a1a2a 30%, #0e1a40 60%, #4169e1 100%)', doorColor: '#0e1a40', doorHighlight: '#4169e1', particleColor: '#4169e1', effectIcon: '✨', doorPattern: 'repeating-linear-gradient(45deg, #0e1a40 0px, #0e1a40 10px, #1e2a60 10px, #1e2a60 20px)' },
]

const ROLES = [
  { 
    name: 'Öğrenci', 
    icon: '📚', 
    color: '#2e8b57', 
    gradient: 'linear-gradient(135deg, #1a472a 0%, #2e8b57 100%)', 
    bgGradient: 'linear-gradient(135deg, #0a1a0a 0%, #1a2a1a 30%, #2a4a2a 60%, #3a5a3a 100%)',
    doorColor: '#1a472a',
    doorHighlight: '#2e8b57',
    particleColor: '#2e8b57',
    effectIcon: '📖',
    doorPattern: 'repeating-linear-gradient(45deg, #1a472a 0px, #1a472a 10px, #2e8b57 10px, #2e8b57 20px)'
  },
  { 
    name: 'Profesör', 
    icon: '🎓', 
    color: '#8B4513', 
    gradient: 'linear-gradient(135deg, #2c1810 0%, #8B4513 100%)', 
    bgGradient: 'linear-gradient(135deg, #1a0f0a 0%, #2a1a10 30%, #8B4513 60%, #d4a574 100%)',
    doorColor: '#2c1810',
    doorHighlight: '#8B4513',
    particleColor: '#8B4513',
    effectIcon: '🪄',
    doorPattern: 'repeating-linear-gradient(45deg, #2c1810 0px, #2c1810 10px, #8B4513 10px, #8B4513 20px)'
  },
  { 
    name: 'Bakanlık Çalışanı', 
    icon: '🏛️', 
    color: '#4a4a8a', 
    gradient: 'linear-gradient(135deg, #1a1a3a 0%, #4a4a8a 100%)', 
    bgGradient: 'linear-gradient(135deg, #0a0a1a 0%, #1a1a2a 30%, #2a2a4a 60%, #4a4a8a 100%)',
    doorColor: '#1a1a3a',
    doorHighlight: '#4a4a8a',
    particleColor: '#4a4a8a',
    effectIcon: '📜',
    doorPattern: 'repeating-linear-gradient(45deg, #1a1a3a 0px, #1a1a3a 10px, #4a4a8a 10px, #4a4a8a 20px)'
  },
]

function extractWikiLinks(content: string): string[] {
  const links: string[] = []
  const regex = /\[\[(.*?)\]\]/g
  let match
  while ((match = regex.exec(content)) !== null) links.push(match[1])
  return links
}

function extractTags(content: string): string[] {
  const tags: string[] = []
  const regex = /#(\w+)/g
  let match
  while ((match = regex.exec(content)) !== null) tags.push(match[1])
  return tags
}

export default function Home() {
  const [isMobile, setIsMobile] = useState(false)
  const [notes, setNotes] = useState<Note[]>([])
  const [currentNoteId, setCurrentNoteId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedHouse, setSelectedHouse] = useState<string | null>(null)
  const [selectedRole, setSelectedRole] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showGraph, setShowGraph] = useState(false)
  const [showWelcome, setShowWelcome] = useState(false)
  const [showLogin, setShowLogin] = useState(true)
  const [showSettings, setShowSettings] = useState(false)
  const [setupStep, setSetupStep] = useState<'house' | 'role'>('house')
  const [doorAnimation, setDoorAnimation] = useState(false)
  const [transitionHouse, setTransitionHouse] = useState<string | null>(null)
  const [transitionRole, setTransitionRole] = useState<string | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showCommandPalette, setShowCommandPalette] = useState(false)
  const [commandSearch, setCommandSearch] = useState('')
  const [showBacklinks, setShowBacklinks] = useState(false)
  const [activeTag, setActiveTag] = useState<string | null>(null)
  const [noteStats, setNoteStats] = useState({ total: 0, links: 0, tags: 0 })
  const graphCanvasRef = useRef<HTMLCanvasElement>(null)
  let unsubscribeNotes: (() => void) | null = null

  const welcomeParticles = useMemo(() => Array.from({ length: 30 }, (_, i) => ({
    width: ((i * 0.7) % 3) + 1, height: ((i * 0.5) % 3) + 1,
    left: (i * 13.7) % 100, top: (i * 17.3) % 100,
    duration: 3 + (i % 3), delay: i % 4
  })), [])

  const doorParticles = useMemo(() => Array.from({ length: 30 }, (_, i) => ({
    x: ((i * 37) % 600) - 300, y: ((i * 53) % 600) - 300, delay: (i % 10) * 0.15
  })), [])

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768)
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser)
        loadNotesFromFirebase(currentUser.uid)
        setShowLogin(false)
        const savedHouse = localStorage.getItem('hogwarts_house')
        const savedRole = localStorage.getItem('hogwarts_role')
        if (!savedHouse || !savedRole) setShowWelcome(true)
        else { setSelectedHouse(savedHouse); setSelectedRole(savedRole); setShowWelcome(false) }
      } else {
        setUser(null); setNotes([]); setShowLogin(true); setShowWelcome(false)
      }
    })
    return () => unsubscribe()
  }, [])

  const loadNotesFromFirebase = (userId: string) => {
    if (unsubscribeNotes) unsubscribeNotes()
    const notesRef = collection(db, 'users', userId, 'notes')
    const q = query(notesRef, orderBy('updatedAt', 'desc'))
    unsubscribeNotes = onSnapshot(q, (snapshot) => {
      const loadedNotes: Note[] = []
      snapshot.forEach((doc) => loadedNotes.push({ id: doc.id, ...doc.data() } as Note))
      setNotes(loadedNotes)
      if (loadedNotes.length > 0 && !currentNoteId) {
        setCurrentNoteId(loadedNotes[0].id)
        setTitle(loadedNotes[0].title)
        setContent(loadedNotes[0].content)
      }
      const totalLinks = loadedNotes.reduce((sum, n) => sum + extractWikiLinks(n.content).length, 0)
      const allTags = new Set(loadedNotes.flatMap(n => extractTags(n.content)))
      setNoteStats({ total: loadedNotes.length, links: totalLinks, tags: allTags.size })
    })
  }

  const getBacklinks = useCallback((noteId: string): Note[] => {
    const note = notes.find(n => n.id === noteId)
    if (!note) return []
    return notes.filter(other => other.id !== noteId && extractWikiLinks(other.content).includes(note.title))
  }, [notes])

  const allTags = useMemo(() => Array.from(new Set(notes.flatMap(n => extractTags(n.content)))), [notes])

  const openCommandPalette = () => { setShowCommandPalette(true); setCommandSearch('') }

  const createNote = async () => {
    if (!user) { setShowLogin(true); return }
    try {
      const newNote = { title: 'Başlıksız Not', content: '', house: selectedHouse, role: selectedRole, createdAt: Date.now(), updatedAt: Date.now() }
      const docRef = await addDoc(collection(db, 'users', user.uid, 'notes'), newNote)
      setCurrentNoteId(docRef.id); setTitle(newNote.title); setContent('')
      setToast('✨ Yeni not oluşturuldu!')
    } catch { setToast('❌ Not oluşturulamadı') }
  }

  const saveNote = async () => {
    if (!currentNoteId || !user) return
    try {
      await updateDoc(doc(db, 'users', user.uid, 'notes', currentNoteId), { title: title || 'Başlıksız Not', content, updatedAt: Date.now() })
      setToast('💾 Not kaydedildi!')
    } catch { setToast('❌ Kaydetme hatası') }
  }

  const deleteNote = async () => {
    if (!currentNoteId || !user) return
    if (!confirm('Bu notu silmek istediğinizden emin misiniz?')) return
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'notes', currentNoteId))
      setCurrentNoteId(null); setTitle(''); setContent('')
      setToast('🗑️ Not silindi!')
    } catch { setToast('❌ Silme hatası') }
  }

  const openNote = (id: string) => {
    const note = notes.find(n => n.id === id)
    if (!note) return
    setCurrentNoteId(id); setTitle(note.title); setContent(note.content)
  }

  const handleWikiLink = (linkText: string) => {
    const existing = notes.find(n => n.title.toLowerCase() === linkText.toLowerCase())
    if (existing) { openNote(existing.id); return }
    if (!user) { setShowLogin(true); return }
    const newNote = { title: linkText, content: `# ${linkText}\n\n`, house: selectedHouse, role: selectedRole, createdAt: Date.now(), updatedAt: Date.now() }
    addDoc(collection(db, 'users', user.uid, 'notes'), newNote).then((docRef) => {
      setCurrentNoteId(docRef.id); setTitle(newNote.title); setContent(newNote.content)
      setToast(`"${linkText}" notu oluşturuldu!`)
    })
  }

  const renderMarkdown = (text: string): string => {
    let html = text
    html = html.replace(/\[\[(.*?)\]\]/g, (match, linkText) => {
      const target = notes.find(n => n.title.toLowerCase() === linkText.toLowerCase())
      const color = target ? '#ffd700' : '#ff9800'
      return `<a href="#" onclick="event.preventDefault(); window.__wikiLink && window.__wikiLink('${linkText}')" style="color:${color}; cursor:pointer; text-decoration:underline; font-weight:bold;">${linkText}</a>`
    })
    html = html.replace(/^### (.*$)/gim, '<h3 style="color:#d4af37; margin:16px 0; font-size:20px;">$1</h3>')
    html = html.replace(/^## (.*$)/gim, '<h2 style="color:#ffd700; margin:20px 0; font-size:24px;">$1</h2>')
    html = html.replace(/^# (.*$)/gim, '<h1 style="color:#ffd700; margin:24px 0; font-size:28px;">$1</h1>')
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong style="color:#ffffff;">$1</strong>')
    html = html.replace(/^- (.*$)/gim, '<li style="margin-left:20px; color:#c0b090;">$1</li>')
    html = html.replace(/^> (.*$)/gim, '<blockquote style="border-left:3px solid #d4af37; padding-left:15px; color:#c0b090; font-style:italic;">$1</blockquote>')
    html = html.replace(/\n\n/g, '<br><br>')
    return html
  }

  useEffect(() => {
    (window as any).__wikiLink = handleWikiLink
    return () => { delete (window as any).__wikiLink }
  }, [notes, selectedHouse, selectedRole, user])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); openCommandPalette() }
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') { e.preventDefault(); createNote() }
      if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); saveNote() }
      if (e.key === 'Escape') { setShowCommandPalette(false); setShowSettings(false); setShowBacklinks(false) }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [notes, title, content, currentNoteId, user])

  useEffect(() => {
    if (!showGraph || !graphCanvasRef.current) return
    const canvas = graphCanvasRef.current
    const container = canvas.parentElement
    if (!container) return
    canvas.width = container.clientWidth || 800
    canvas.height = container.clientHeight || 400
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const accentColor = currentHouseData?.color || '#d4af37'
    ctx.fillStyle = '#1a1a2e'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = 'rgba(255,255,255,0.03)'
    for (let x = 0; x < canvas.width; x += 50) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke() }
    for (let y = 0; y < canvas.height; y += 50) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke() }
    const positions: Record<string, {x: number, y: number}> = {}
    notes.forEach((note, index) => {
      const angle = (index / Math.max(notes.length, 1)) * Math.PI * 2
      positions[note.id] = { x: canvas.width/2 + Math.cos(angle) * Math.min(canvas.width, canvas.height) * 0.38, y: canvas.height/2 + Math.sin(angle) * Math.min(canvas.width, canvas.height) * 0.38 }
    })
    notes.forEach(note => {
      extractWikiLinks(note.content).forEach(link => {
        const target = notes.find(n => n.title.toLowerCase() === link.toLowerCase())
        if (target && positions[note.id] && positions[target.id]) {
          ctx.beginPath(); ctx.moveTo(positions[note.id].x, positions[note.id].y); ctx.lineTo(positions[target.id].x, positions[target.id].y)
          ctx.strokeStyle = accentColor; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.5; ctx.stroke(); ctx.globalAlpha = 1
        }
      })
    })
    notes.forEach(note => {
      const pos = positions[note.id]
      if (!pos) return
      const linkCount = extractWikiLinks(note.content).length + getBacklinks(note.id).length
      let color = '#71717a'
      if (linkCount >= 3) color = '#10b981'
      else if (linkCount >= 2) color = '#6366f1'
      else if (linkCount >= 1) color = '#f59e0b'
      ctx.beginPath(); ctx.arc(pos.x+2, pos.y+2, 16, 0, Math.PI*2); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fill()
      ctx.beginPath(); ctx.arc(pos.x, pos.y, 14, 0, Math.PI*2); ctx.fillStyle = color; ctx.fill()
      ctx.strokeStyle = accentColor; ctx.lineWidth = 2; ctx.stroke()
      ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center'
      ctx.fillText(note.title.substring(0,15), pos.x, pos.y-20)
    })
  }, [showGraph, notes, selectedHouse])

  const currentHouseData = HOUSES.find(h => h.name === selectedHouse)
  const currentRoleData = ROLES.find(r => r.name === selectedRole)
  const transitionHouseData = HOUSES.find(h => h.name === transitionHouse)
  const transitionRoleData = ROLES.find(r => r.name === transitionRole)
  const accentColor = currentHouseData?.color || currentRoleData?.color || '#d4af37'
  const backlinks = currentNoteId ? getBacklinks(currentNoteId) : []

  const getBackground = () => {
    if (currentRoleData && currentHouseData) {
      if (currentRoleData.name === 'Öğrenci') return currentHouseData.bgGradient
      return `linear-gradient(135deg, ${currentHouseData.doorColor} 0%, ${currentHouseData.doorHighlight} 25%, ${currentRoleData.color} 50%, ${currentHouseData.doorHighlight} 75%, ${currentHouseData.doorColor} 100%)`
    }
    if (currentRoleData) return currentRoleData.bgGradient
    if (currentHouseData) return currentHouseData.bgGradient
    return 'linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 50%, #0f0f1a 100%)'
  }

const filteredNotes = notes.filter(note => {
  const ms = note.title.toLowerCase().includes(searchTerm.toLowerCase()) || note.content.toLowerCase().includes(searchTerm.toLowerCase())
  const mt = activeTag ? extractTags(note.content).includes(activeTag) : true
  return ms && mt
})

  const handleLogin = async () => {
    try { await signInWithEmailAndPassword(auth, email, password); setShowLogin(false); setToast('✅ Giriş başarılı!') } catch (error: any) { setToast('❌ ' + error.message) }
  }

  const handleRegister = async () => {
    try { await createUserWithEmailAndPassword(auth, email, password); setShowLogin(false); setToast('✅ Kayıt başarılı!') } catch (error: any) { setToast('❌ ' + error.message) }
  }

  const handleLogout = async () => {
    try { await signOut(auth); setToast('🚪 Çıkış yapıldı') } catch { setToast('❌ Çıkış hatası') }
  }

  const handleHouseSelectWithAnimation = (houseName: string) => {
    setTransitionHouse(houseName); setTransitionRole(null); setDoorAnimation(true)
    setTimeout(() => { setSelectedHouse(houseName); setSetupStep('role'); setDoorAnimation(false); setTimeout(() => setTransitionHouse(null), 1500) }, 1200)
  }

  const handleRoleSelectWithAnimation = (roleName: string) => {
    setTransitionRole(roleName); setTransitionHouse(null); setDoorAnimation(true)
    setTimeout(() => { setSelectedRole(roleName); setShowWelcome(false); setDoorAnimation(false); setToast(`✨ ${roleName} olarak hoş geldiniz!`); setTimeout(() => setTransitionRole(null), 1500) }, 1200)
  }

  const commandList = useMemo(() => {
    const commands = [
      { name: 'Yeni Not Oluştur', icon: '➕', action: () => { createNote(); setShowCommandPalette(false) } },
      { name: 'Grafik Görünümü', icon: '📊', action: () => { setShowGraph(!showGraph); setShowCommandPalette(false) } },
      { name: 'Ayarları Aç', icon: '⚙️', action: () => { setShowSettings(true); setShowCommandPalette(false) } },
    ]
    const noteCommands = notes.filter(n => n.title.toLowerCase().includes(commandSearch.toLowerCase())).map(n => ({ name: `Not: ${n.title}`, icon: '📝', action: () => { openNote(n.id); setShowCommandPalette(false) } }))
    const tagCommands = allTags.filter(t => t.toLowerCase().includes(commandSearch.toLowerCase())).map(t => ({ name: `#${t}`, icon: '🏷️', action: () => { setActiveTag(t); setShowCommandPalette(false) } }))
    return [...commands, ...noteCommands, ...tagCommands]
  }, [commandSearch, notes, allTags, showGraph])

  function DoorAnimationComponent() {
    const d = transitionHouseData || transitionRoleData
    if (!doorAnimation || !d) return null
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 5000, pointerEvents: 'none', perspective: '1000px' }}>
        <motion.div initial={{ x: 0, rotateY: 0 }} animate={{ x: '-55%', rotateY: -80 }} transition={{ duration: 1.2, ease: [0.4, 0, 0.2, 1] }} style={{ position: 'absolute', top: 0, left: 0, width: '50%', height: '100%', background: d.doorPattern || `repeating-linear-gradient(45deg, ${d.doorColor || '#1a1a2e'} 0px, ${d.doorColor || '#1a1a2e'} 15px, ${d.doorHighlight || '#d4af37'} 15px, ${d.doorHighlight || '#d4af37'} 30px)`, borderRight: `6px solid ${d.doorHighlight || '#d4af37'}`, boxShadow: 'inset -10px 0 30px rgba(0,0,0,0.5)', transformOrigin: 'left center' }} />
        <motion.div initial={{ x: 0, rotateY: 0 }} animate={{ x: '55%', rotateY: 80 }} transition={{ duration: 1.2, ease: [0.4, 0, 0.2, 1] }} style={{ position: 'absolute', top: 0, right: 0, width: '50%', height: '100%', background: d.doorPattern || `repeating-linear-gradient(45deg, ${d.doorColor || '#1a1a2e'} 0px, ${d.doorColor || '#1a1a2e'} 15px, ${d.doorHighlight || '#d4af37'} 15px, ${d.doorHighlight || '#d4af37'} 30px)`, borderLeft: `6px solid ${d.doorHighlight || '#d4af37'}`, boxShadow: 'inset 10px 0 30px rgba(0,0,0,0.5)', transformOrigin: 'right center' }} />
        <motion.div initial={{ scale: 0 }} animate={{ scale: 2 }} transition={{ duration: 0.8, delay: 0.3 }} style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', fontSize: '100px', zIndex: 5001 }}>{d.effectIcon || '✨'}</motion.div>
        {doorParticles.map((p, i) => (
          <motion.div key={i} initial={{ opacity: 1, scale: 0 }} animate={{ opacity: 0, scale: 2, x: p.x, y: p.y }} transition={{ duration: 1.5, delay: p.delay }} style={{ position: 'absolute', top: '50%', left: '50%', width: '8px', height: '8px', borderRadius: '50%', background: d.particleColor || '#d4af37', boxShadow: `0 0 10px ${d.particleColor || '#d4af37'}` }} />
        ))}
      </motion.div>
    )
  }

  // TOAST otomatik kapanma
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 2500)
      return () => clearTimeout(timer)
    }
  }, [toast])

  // ============ GİRİŞ EKRANI ============
  if (showLogin && !user) {
    return (
      <div style={{ height: '100vh', background: 'linear-gradient(135deg, #0f0f1a, #1a1a2e)', display: 'flex', justifyContent: 'center', alignItems: 'center', fontFamily: 'Crimson Text, serif', padding: '20px', position: 'relative', overflow: 'hidden' }}>
        {welcomeParticles.map((p, i) => (
          <motion.div key={i} style={{ position: 'absolute', width: p.width+'px', height: p.height+'px', left: p.left+'%', top: p.top+'%', background: '#d4af37', borderRadius: '50%' }} animate={{ y: [0, -40, 0], opacity: [0.2, 0.8, 0.2] }} transition={{ duration: p.duration, repeat: Infinity, delay: p.delay }} />
        ))}
        <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} style={{ background: 'rgba(26,26,46,0.9)', border: '2px solid #d4af37', borderRadius: '20px', padding: '35px', width: '100%', maxWidth: '400px', textAlign: 'center', position: 'relative', zIndex: 10 }}>
          <motion.div animate={{ rotate: [0, 10, -10, 0] }} transition={{ duration: 2, repeat: Infinity }} style={{ fontSize: '60px', marginBottom: '15px' }}>⚡</motion.div>
          <h1 style={{ fontFamily: 'Cinzel, serif', color: '#d4af37', fontSize: '24px', marginBottom: '10px' }}>Hogwarts Not Defteri</h1>
          <p style={{ color: '#c0b090', marginBottom: '20px' }}>Obsidian tarzı büyülü notlar</p>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" style={{ width: '100%', padding: '12px', marginBottom: '10px', background: '#2a2a4a', border: '1px solid #d4af37', borderRadius: '8px', color: '#fff', fontSize: '16px', outline: 'none' }} />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Şifre" style={{ width: '100%', padding: '12px', marginBottom: '15px', background: '#2a2a4a', border: '1px solid #d4af37', borderRadius: '8px', color: '#fff', fontSize: '16px', outline: 'none' }} />
          <button onClick={handleLogin} style={{ width: '100%', padding: '14px', background: 'linear-gradient(135deg, #d4af37, #ffd700)', border: 'none', borderRadius: '8px', cursor: 'pointer', fontFamily: 'Cinzel, serif', fontWeight: 'bold', fontSize: '16px', color: '#0f0f1a', marginBottom: '10px' }}>Giriş Yap</button>
          <button onClick={handleRegister} style={{ width: '100%', padding: '14px', background: '#2a2a4a', border: '1px solid #d4af37', borderRadius: '8px', cursor: 'pointer', fontFamily: 'Cinzel, serif', fontWeight: 'bold', fontSize: '16px', color: '#d4af37' }}>Kayıt Ol</button>
        </motion.div>
      </div>
    )
  }

  // ============ EV SEÇİM EKRANI ============
  if (showWelcome) {
    return (
      <div style={{ height: '100vh', background: 'linear-gradient(135deg, #0f0f1a, #1a1a2e)', display: 'flex', justifyContent: 'center', alignItems: 'center', fontFamily: 'Crimson Text, serif', padding: '15px', position: 'relative', overflow: 'hidden' }}>
        {welcomeParticles.map((p, i) => (
          <motion.div key={i} style={{ position: 'absolute', width: p.width+'px', height: p.height+'px', left: p.left+'%', top: p.top+'%', background: '#d4af37', borderRadius: '50%' }} animate={{ y: [0, -40, 0], opacity: [0.2, 0.8, 0.2] }} transition={{ duration: p.duration, repeat: Infinity, delay: p.delay }} />
        ))}
        <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} style={{ background: 'rgba(26,26,46,0.9)', border: '2px solid #d4af37', borderRadius: '20px', padding: '25px', maxWidth: '500px', width: '100%', textAlign: 'center', position: 'relative', zIndex: 10 }}>
          <h1 style={{ fontFamily: 'Cinzel, serif', color: '#d4af37', fontSize: '24px', marginBottom: '15px' }}>{setupStep === 'house' ? 'Evini Seç' : 'Rolünü Seç'}</h1>
          {setupStep === 'house' ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              {HOUSES.map(house => (
                <motion.button key={house.name} whileHover={{ scale: 1.05, rotate: -2 }} whileTap={{ scale: 0.95 }} onClick={() => handleHouseSelectWithAnimation(house.name)} style={{ padding: '20px', borderRadius: '15px', background: house.gradient, border: 'none', cursor: 'pointer', color: '#fff', fontFamily: 'Cinzel, serif', fontWeight: 'bold' }}>
                  <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 2, repeat: Infinity }} style={{ fontSize: '40px', marginBottom: '8px' }}>{house.animal}</motion.div>
                  <div>{house.name}</div>
                </motion.button>
              ))}
            </div>
          ) : (
            <div>
              {ROLES.map(role => (
                <motion.button key={role.name} whileHover={{ scale: 1.03, x: 10 }} whileTap={{ scale: 0.97 }} onClick={() => handleRoleSelectWithAnimation(role.name)} style={{ padding: '15px', borderRadius: '15px', background: role.gradient, border: 'none', cursor: 'pointer', color: '#fff', fontFamily: 'Cinzel, serif', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '10px', width: '100%', marginBottom: '10px' }}>
                  <motion.span animate={{ rotate: [0, 10, -10, 0] }} transition={{ duration: 2, repeat: Infinity }} style={{ fontSize: '30px' }}>{role.icon}</motion.span>
                  <div style={{ textAlign: 'left' }}><div>{role.name}</div></div>
                </motion.button>
              ))}
              <button onClick={() => setSetupStep('house')} style={{ marginTop: '10px', background: 'transparent', border: '1px solid #d4af37', color: '#d4af37', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontFamily: 'Cinzel, serif' }}>← Geri</button>
            </div>
          )}
        </motion.div>
        <DoorAnimationComponent />
      </div>
    )
  }

  // ============ ANA UYGULAMA ============
  return (
    <div style={{ height: '100vh', background: getBackground(), color: '#fff', display: 'flex', flexDirection: isMobile ? 'column' : 'row', overflow: isMobile ? 'auto' : 'hidden', fontFamily: 'Crimson Text, serif', transition: 'background 1s ease' }}>
      {currentHouseData && (
        <motion.div initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 0.08, scale: 1 }} transition={{ duration: 1.5 }} style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', fontSize: isMobile ? '150px' : '400px', pointerEvents: 'none', zIndex: 0 }}>{currentHouseData.animal}</motion.div>
      )}

      {/* SIDEBAR */}
      <div style={{ width: isMobile ? '100%' : '280px', minWidth: isMobile ? '100%' : '280px', height: isMobile ? 'auto' : '100vh', maxHeight: isMobile ? '35vh' : '100vh', background: 'rgba(26,26,46,0.9)', borderRight: isMobile ? 'none' : `1px solid ${accentColor}`, borderBottom: isMobile ? `1px solid ${accentColor}` : 'none', display: 'flex', flexDirection: 'column', zIndex: 10, overflow: 'hidden' }}>
        <div style={{ padding: '10px 12px', borderBottom: `1px solid ${accentColor}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ fontFamily: 'Cinzel, serif', color: accentColor, fontSize: '14px' }}>⚡ Hogwarts</h1>
          <div style={{ display: 'flex', gap: '4px' }}>
            <button onClick={openCommandPalette} title="Ctrl+K" style={{ background: 'transparent', border: `1px solid ${accentColor}`, color: accentColor, padding: '4px 8px', borderRadius: '5px', cursor: 'pointer', fontSize: '12px' }}>⌘</button>
            <button onClick={() => setShowSettings(true)} style={{ background: 'transparent', border: `1px solid ${accentColor}`, color: accentColor, padding: '4px 8px', borderRadius: '5px', cursor: 'pointer', fontSize: '12px' }}>⚙️</button>
            <button onClick={handleLogout} style={{ background: 'transparent', border: `1px solid ${accentColor}`, color: accentColor, padding: '4px 8px', borderRadius: '5px', cursor: 'pointer', fontSize: '12px' }}>🚪</button>
          </div>
        </div>

        <div style={{ padding: '8px 10px', borderBottom: `1px solid ${accentColor}`, display: 'flex', gap: '6px', fontSize: '10px', color: '#c0b090' }}>
          <span>📝 {noteStats.total}</span>
          <span>🔗 {noteStats.links}</span>
          <span>🏷️ {noteStats.tags}</span>
        </div>

        <div style={{ padding: '8px', borderBottom: `1px solid ${accentColor}` }}>
          <input id="searchInput" type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="🔍 Not ara..." style={{ width: '100%', padding: '7px', borderRadius: '6px', border: `1px solid ${accentColor}`, background: '#2a2a4a', color: '#fff', fontSize: '12px', outline: 'none' }} />
        </div>

        {allTags.length > 0 && (
          <div style={{ padding: '6px 8px', borderBottom: `1px solid ${accentColor}`, display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
            {allTags.slice(0, 8).map(tag => (
              <button key={tag} onClick={() => setActiveTag(activeTag === tag ? null : tag)} style={{ padding: '2px 6px', borderRadius: '10px', background: activeTag === tag ? accentColor : '#2a2a4a', color: activeTag === tag ? '#0f0f1a' : '#c0b090', border: 'none', cursor: 'pointer', fontSize: '9px' }}>#{tag}</button>
            ))}
          </div>
        )}

        <div style={{ flex: 1, overflowY: 'auto', padding: '6px' }}>
          {filteredNotes.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#71717a', padding: '15px', fontSize: '12px' }}>Not yok</p>
          ) : (
            filteredNotes.map(note => {
              const tags = extractTags(note.content)
              return (
                <motion.div key={note.id} whileHover={{ scale: 1.02 }} onClick={() => openNote(note.id)} style={{ padding: '8px', marginBottom: '5px', borderRadius: '8px', cursor: 'pointer', background: note.id === currentNoteId ? `${accentColor}22` : 'rgba(42,42,74,0.6)', border: note.id === currentNoteId ? `1px solid ${accentColor}` : '1px solid transparent' }}>
                  <div style={{ fontWeight: 'bold', color: '#ffd700', fontSize: '12px' }}>{note.title}</div>
                  <div style={{ fontSize: '10px', color: '#71717a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{note.content.substring(0, 50)}</div>
                </motion.div>
              )
            })
          )}
        </div>
      </div>

      {/* ANA İÇERİK */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: isMobile ? '65vh' : 'auto', zIndex: 5 }}>
        <div style={{ padding: '8px 12px', background: 'rgba(26,26,46,0.9)', borderBottom: `1px solid ${accentColor}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '18px' }}>{currentHouseData?.animal || currentRoleData?.icon || '🪄'}</span>
            <h2 style={{ fontFamily: 'Cinzel, serif', color: accentColor, fontSize: '14px' }}>{currentRoleData?.name || currentHouseData?.name || 'Notlar'}</h2>
          </div>
          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
            <button onClick={createNote} style={{ padding: '6px 10px', background: 'linear-gradient(135deg, #d4af37, #ffd700)', border: 'none', borderRadius: '5px', cursor: 'pointer', fontFamily: 'Cinzel, serif', fontWeight: 'bold', fontSize: '11px', color: '#0f0f1a' }}>➕ Yeni</button>
            <button onClick={saveNote} style={{ padding: '6px 10px', background: accentColor, border: 'none', borderRadius: '5px', cursor: 'pointer', fontFamily: 'Cinzel, serif', fontWeight: 'bold', fontSize: '11px', color: '#0f0f1a' }}>💾</button>
            <button onClick={deleteNote} style={{ padding: '6px 10px', background: '#c0392b', border: 'none', borderRadius: '5px', cursor: 'pointer', fontFamily: 'Cinzel, serif', fontWeight: 'bold', fontSize: '11px', color: '#fff' }}>🗑️</button>
            <button onClick={() => setShowGraph(!showGraph)} style={{ padding: '6px 10px', background: showGraph ? '#10b981' : '#2a2a4a', border: 'none', borderRadius: '5px', cursor: 'pointer', fontFamily: 'Cinzel, serif', fontWeight: 'bold', fontSize: '11px', color: '#fff' }}>📊</button>
            <button onClick={() => setShowBacklinks(!showBacklinks)} style={{ padding: '6px 10px', background: showBacklinks ? '#6366f1' : '#2a2a4a', border: 'none', borderRadius: '5px', cursor: 'pointer', fontFamily: 'Cinzel, serif', fontWeight: 'bold', fontSize: '11px', color: '#fff' }}>🔗</button>
          </div>
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: isMobile ? 'column' : 'row', overflow: 'hidden' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: isMobile ? '50%' : 'auto' }}>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Başlıksız Not" style={{ padding: '10px 12px', background: 'transparent', border: 'none', borderBottom: `1px solid ${accentColor}`, color: '#fff', fontFamily: 'Cinzel, serif', fontSize: '16px', fontWeight: 'bold', outline: 'none' }} />
            <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder={'Markdown yazın...\n# Başlık\n**Kalın**\n[[WikiLink]]\n#etiket\n> Alıntı'} style={{ flex: 1, padding: '10px 12px', background: 'transparent', border: 'none', color: '#fff', fontFamily: 'Crimson Text, serif', fontSize: '14px', lineHeight: '1.7', resize: 'none', outline: 'none' }} />
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '12px', background: 'rgba(26,26,46,0.5)', borderLeft: isMobile ? 'none' : `1px solid ${accentColor}`, borderTop: isMobile ? `1px solid ${accentColor}` : 'none', minHeight: isMobile ? '50%' : 'auto' }}>
            <div dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }} style={{ color: '#c0b090', lineHeight: '1.8', fontSize: '13px' }} />
            {showBacklinks && currentNoteId && backlinks.length > 0 && (
              <div style={{ marginTop: '15px', borderTop: `1px solid ${accentColor}`, paddingTop: '10px' }}>
                <h3 style={{ fontFamily: 'Cinzel, serif', color: accentColor, fontSize: '12px', marginBottom: '8px' }}>🔗 Bağlantılar ({backlinks.length})</h3>
                {backlinks.map(bl => (
                  <div key={bl.id} onClick={() => openNote(bl.id)} style={{ padding: '6px', marginBottom: '4px', borderRadius: '5px', cursor: 'pointer', background: 'rgba(42,42,74,0.6)', fontSize: '12px', color: '#ffd700' }}>📝 {bl.title}</div>
                ))}
              </div>
            )}
          </div>
        </div>

        {showGraph && (
          <div style={{ height: isMobile ? '200px' : '220px', borderTop: `1px solid ${accentColor}`, position: 'relative' }}>
            <canvas ref={graphCanvasRef} style={{ width: '100%', height: '100%' }} />
          </div>
        )}
      </div>

      {/* KOMUT PALETİ */}
      <AnimatePresence>
        {showCommandPalette && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 3000, display: 'flex', justifyContent: 'center', alignItems: 'flex-start', paddingTop: '60px' }} onClick={() => setShowCommandPalette(false)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} style={{ background: '#1a1a2e', border: '2px solid #d4af37', borderRadius: '12px', width: '90%', maxWidth: '450px', maxHeight: '350px', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
              <input autoFocus type="text" value={commandSearch} onChange={(e) => setCommandSearch(e.target.value)} placeholder="Komut girin..." style={{ width: '100%', padding: '12px', background: 'transparent', border: 'none', borderBottom: '1px solid #d4af37', color: '#fff', fontSize: '14px', outline: 'none' }} />
              {commandList.map((cmd, i) => (
                <div key={i} onClick={cmd.action} style={{ padding: '10px 12px', cursor: 'pointer', color: '#c0b090', fontSize: '13px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>{cmd.icon} {cmd.name}</div>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AYARLAR */}
      <AnimatePresence>
        {showSettings && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 2000, display: 'flex', justifyContent: 'center', alignItems: 'center' }} onClick={() => setShowSettings(false)}>
            <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} exit={{ scale: 0.8 }} style={{ background: '#1a1a2e', border: '2px solid #d4af37', borderRadius: '15px', padding: '18px', maxWidth: '400px', width: '90%', maxHeight: '70vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
              <h2 style={{ fontFamily: 'Cinzel, serif', color: '#d4af37', fontSize: '16px', textAlign: 'center', marginBottom: '12px' }}>⚙️ Ayarlar</h2>
              <h3 style={{ fontFamily: 'Cinzel, serif', color: '#d4af37', fontSize: '12px', marginBottom: '6px' }}>🏰 Ev</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '12px' }}>
                {HOUSES.map(house => (
                  <button key={house.name} onClick={() => { setTransitionHouse(house.name); setDoorAnimation(true); setTimeout(() => { setSelectedHouse(house.name); setDoorAnimation(false); setTimeout(() => setTransitionHouse(null), 1500) }, 1200) }} style={{ padding: '5px 8px', borderRadius: '12px', border: selectedHouse === house.name ? `2px solid ${house.color}` : '2px solid transparent', background: selectedHouse === house.name ? house.gradient : '#2a2a4a', color: '#fff', cursor: 'pointer', fontSize: '10px' }}>{house.animal} {house.name}</button>
                ))}
              </div>
              <h3 style={{ fontFamily: 'Cinzel, serif', color: '#d4af37', fontSize: '12px', marginBottom: '6px' }}>🎭 Rol</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '12px' }}>
                {ROLES.map(role => (
                  <button key={role.name} onClick={() => { setTransitionRole(role.name); setDoorAnimation(true); setTimeout(() => { setSelectedRole(role.name); setDoorAnimation(false); setTimeout(() => setTransitionRole(null), 1500) }, 1200) }} style={{ padding: '5px 8px', borderRadius: '12px', border: selectedRole === role.name ? `2px solid ${role.color}` : '2px solid transparent', background: selectedRole === role.name ? role.gradient : '#2a2a4a', color: '#fff', cursor: 'pointer', fontSize: '10px' }}>{role.icon} {role.name}</button>
                ))}
              </div>
              <button onClick={() => setShowSettings(false)} style={{ width: '100%', padding: '8px', background: 'linear-gradient(135deg, #d4af37, #ffd700)', border: 'none', borderRadius: '8px', cursor: 'pointer', fontFamily: 'Cinzel, serif', fontWeight: 'bold', color: '#0f0f1a' }}>Kapat</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <DoorAnimationComponent />

      {/* TOAST - OTOMATİK KAPANIR */}
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: -30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -30 }} transition={{ duration: 0.3 }} style={{ position: 'fixed', top: '12px', right: '12px', background: 'linear-gradient(135deg, #d4af37, #ffd700)', color: '#0f0f1a', padding: '10px 16px', borderRadius: '8px', fontFamily: 'Cinzel, serif', fontWeight: 'bold', zIndex: 4000, fontSize: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.4)' }}>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}