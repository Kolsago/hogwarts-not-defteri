'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { db, auth } from '@/lib/firebase'
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  onSnapshot,
  query,
  orderBy
} from 'firebase/firestore'
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  onAuthStateChanged,
  User
} from 'firebase/auth'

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
  { name: 'Gryffindor', animal: '🦁', color: '#d4af37', textColor: '#ffffff', gradient: 'linear-gradient(135deg, #740001 0%, #d4af37 100%)', bgGradient: 'linear-gradient(135deg, #1a0a0a 0%, #2a1a0a 30%, #740001 60%, #d4af37 100%)', borderColor: '#d4af37', description: 'Cesaret ve yüreklilik', doorColor: '#740001', doorHighlight: '#d4af37', particleColor: '#d4af37', effectIcon: '🔥', doorPattern: 'repeating-linear-gradient(45deg, #740001 0px, #740001 10px, #8a0a0a 10px, #8a0a0a 20px)' },
  { name: 'Slytherin', animal: '🐍', color: '#2e8b57', textColor: '#ffffff', gradient: 'linear-gradient(135deg, #1a472a 0%, #2e8b57 100%)', bgGradient: 'linear-gradient(135deg, #0a1a0a 0%, #0a2a1a 30%, #1a472a 60%, #2e8b57 100%)', borderColor: '#2e8b57', description: 'Kurnazlık ve hırs', doorColor: '#1a472a', doorHighlight: '#2e8b57', particleColor: '#2e8b57', effectIcon: '🌊', doorPattern: 'repeating-linear-gradient(45deg, #1a472a 0px, #1a472a 10px, #2a5a3a 10px, #2a5a3a 20px)' },
  { name: 'Hufflepuff', animal: '🦡', color: '#ffd700', textColor: '#ffffff', gradient: 'linear-gradient(135deg, #ecb939 0%, #ffd700 100%)', bgGradient: 'linear-gradient(135deg, #2a2a1a 0%, #3a3a2a 30%, #ecb939 60%, #ffd700 100%)', borderColor: '#ffd700', description: 'Sadakat ve çalışkanlık', doorColor: '#ecb939', doorHighlight: '#ffd700', particleColor: '#ffd700', effectIcon: '🌿', doorPattern: 'repeating-linear-gradient(45deg, #ecb939 0px, #ecb939 10px, #ffd700 10px, #ffd700 20px)' },
  { name: 'Ravenclaw', animal: '🦅', color: '#4169e1', textColor: '#ffffff', gradient: 'linear-gradient(135deg, #0e1a40 0%, #4169e1 100%)', bgGradient: 'linear-gradient(135deg, #0a0a1a 0%, #0a1a2a 30%, #0e1a40 60%, #4169e1 100%)', borderColor: '#4169e1', description: 'Bilgelik ve zeka', doorColor: '#0e1a40', doorHighlight: '#4169e1', particleColor: '#4169e1', effectIcon: '✨', doorPattern: 'repeating-linear-gradient(45deg, #0e1a40 0px, #0e1a40 10px, #1e2a60 10px, #1e2a60 20px)' },
]

const ROLES = [
  { name: 'Öğrenci', icon: '📚', color: '#2e8b57', textColor: '#ffffff', gradient: 'linear-gradient(135deg, #1a472a 0%, #2e8b57 100%)', bgGradient: 'linear-gradient(135deg, #0a1a0a 0%, #1a2a1a 30%, #2a4a2a 60%, #3a5a3a 100%)', borderColor: '#2e8b57', description: 'Hogwarts öğrencisi', effectIcon: '📖', doorColor: '#1a472a', doorHighlight: '#2e8b57', particleColor: '#2e8b57' },
  { name: 'Profesör', icon: '🎓', color: '#8B4513', textColor: '#ffffff', gradient: 'linear-gradient(135deg, #2c1810 0%, #8B4513 100%)', bgGradient: 'linear-gradient(135deg, #1a0f0a 0%, #2a1a10 30%, #8B4513 60%, #d4a574 100%)', borderColor: '#8B4513', description: 'Hogwarts öğretmeni', effectIcon: '🪄', doorColor: '#2c1810', doorHighlight: '#8B4513', particleColor: '#8B4513' },
  { name: 'Bakanlık Çalışanı', icon: '🏛️', color: '#4a4a8a', textColor: '#ffffff', gradient: 'linear-gradient(135deg, #1a1a3a 0%, #4a4a8a 100%)', bgGradient: 'linear-gradient(135deg, #0a0a1a 0%, #1a1a2a 30%, #2a2a4a 60%, #4a4a8a 100%)', borderColor: '#4a4a8a', description: 'Sihir Bakanlığı çalışanı', effectIcon: '📜', doorColor: '#1a1a3a', doorHighlight: '#4a4a8a', particleColor: '#4a4a8a' },
]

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
  const graphCanvasRef = useRef<HTMLCanvasElement>(null)
  let unsubscribeNotes: (() => void) | null = null

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const welcomeParticles = useMemo(() => {
    return Array.from({ length: 30 }, (_, i) => ({
      width: ((i * 0.7) % 3) + 1,
      height: ((i * 0.5) % 3) + 1,
      left: (i * 13.7) % 100,
      top: (i * 17.3) % 100,
      duration: 3 + (i % 3),
      delay: i % 4
    }))
  }, [])

  const doorParticles = useMemo(() => {
    return Array.from({ length: 30 }, (_, i) => ({
      x: ((i * 37) % 600) - 300,
      y: ((i * 53) % 600) - 300,
      delay: (i % 10) * 0.15
    }))
  }, [])

  const currentHouseData = HOUSES.find(h => h.name === selectedHouse)
  const currentRoleData = ROLES.find(r => r.name === selectedRole)
  const transitionHouseData = HOUSES.find(h => h.name === transitionHouse)
  const transitionRoleData = ROLES.find(r => r.name === transitionRole)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser)
        loadNotesFromFirebase(currentUser.uid)
        setShowLogin(false)
        const savedHouse = localStorage.getItem('hogwarts_house')
        const savedRole = localStorage.getItem('hogwarts_role')
        if (!savedHouse || !savedRole) {
          setShowWelcome(true)
        } else {
          setSelectedHouse(savedHouse)
          setSelectedRole(savedRole)
          setShowWelcome(false)
        }
      } else {
        setUser(null)
        setNotes([])
        setShowLogin(true)
        setShowWelcome(false)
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
      snapshot.forEach((doc) => {
        loadedNotes.push({ id: doc.id, ...doc.data() } as Note)
      })
      setNotes(loadedNotes)
      if (loadedNotes.length > 0 && !currentNoteId) {
        setCurrentNoteId(loadedNotes[0].id)
        setTitle(loadedNotes[0].title)
        setContent(loadedNotes[0].content)
      }
    })
  }

  useEffect(() => {
    if (selectedHouse) localStorage.setItem('hogwarts_house', selectedHouse)
    if (selectedRole) localStorage.setItem('hogwarts_role', selectedRole)
  }, [selectedHouse, selectedRole])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 2500)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleLogin = async () => {
    try {
      await signInWithEmailAndPassword(auth, email, password)
      setShowLogin(false)
      setToast('✅ Giriş başarılı!')
    } catch (error: any) {
      setToast('❌ Giriş hatası: ' + error.message)
    }
  }

  const handleRegister = async () => {
    try {
      await createUserWithEmailAndPassword(auth, email, password)
      setShowLogin(false)
      setToast('✅ Kayıt başarılı!')
    } catch (error: any) {
      setToast('❌ Kayıt hatası: ' + error.message)
    }
  }

  const handleLogout = async () => {
    try {
      await signOut(auth)
      setToast('🚪 Çıkış yapıldı')
    } catch (error) {
      setToast('❌ Çıkış hatası')
    }
  }

  const handleHouseSelectWithAnimation = (houseName: string) => {
    setTransitionHouse(houseName)
    setTransitionRole(null)
    setDoorAnimation(true)
    setTimeout(() => {
      setSelectedHouse(houseName)
      setSetupStep('role')
      setDoorAnimation(false)
      setTimeout(() => setTransitionHouse(null), 1500)
    }, 1200)
  }

  const handleRoleSelectWithAnimation = (roleName: string) => {
    setTransitionRole(roleName)
    setTransitionHouse(null)
    setDoorAnimation(true)
    setTimeout(() => {
      setSelectedRole(roleName)
      setShowWelcome(false)
      setDoorAnimation(false)
      setToast(`✨ ${roleName} olarak Hogwarts'a hoş geldiniz!`)
      setTimeout(() => setTransitionRole(null), 1500)
    }, 1200)
  }

  const getBackground = () => {
    if (currentRoleData && currentHouseData) {
      if (currentRoleData.name === 'Öğrenci') return currentHouseData.bgGradient
      const c1 = currentHouseData.doorColor
      const c2 = currentHouseData.doorHighlight
      const r = currentRoleData.color
      return `linear-gradient(135deg, ${c1} 0%, ${c2} 25%, ${r} 50%, ${c2} 75%, ${c1} 100%)`
    }
    if (currentRoleData) return currentRoleData.bgGradient
    if (currentHouseData) return currentHouseData.bgGradient
    return 'linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 50%, #0f0f1a 100%)'
  }

  const getAccentColor = () => {
    if (currentHouseData) return currentHouseData.color
    if (currentRoleData) return currentRoleData.color
    return '#d4af37'
  }

  useEffect(() => {
    if (!showGraph || !graphCanvasRef.current) return
    const canvas = graphCanvasRef.current
    const container = canvas.parentElement
    if (!container) return
    canvas.width = container.clientWidth || 800
    canvas.height = container.clientHeight || 400
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const accentColor = getAccentColor()
    ctx.fillStyle = '#1a1a2e'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const positions: Record<string, {x: number, y: number}> = {}
    notes.forEach((note, index) => {
      const angle = (index / Math.max(notes.length, 1)) * Math.PI * 2
      positions[note.id] = {
        x: canvas.width / 2 + Math.cos(angle) * Math.min(canvas.width, canvas.height) * 0.35,
        y: canvas.height / 2 + Math.sin(angle) * Math.min(canvas.width, canvas.height) * 0.35
      }
    })
    notes.forEach(note => {
      const links = note.content.match(/\[\[(.*?)\]\]/g) || []
      links.forEach(link => {
        const linkText = link.replace(/\[\[|\]\]/g, '')
        const target = notes.find(n => n.title.toLowerCase() === linkText.toLowerCase())
        if (target && positions[note.id] && positions[target.id]) {
          ctx.beginPath()
          ctx.moveTo(positions[note.id].x, positions[note.id].y)
          ctx.lineTo(positions[target.id].x, positions[target.id].y)
          ctx.strokeStyle = accentColor
          ctx.lineWidth = 2
          ctx.globalAlpha = 0.6
          ctx.stroke()
          ctx.globalAlpha = 1
        }
      })
    })
    notes.forEach(note => {
      const pos = positions[note.id]
      if (!pos) return
      const linkCount = (note.content.match(/\[\[/g) || []).length
      let color = '#71717a'
      if (linkCount >= 3) color = '#10b981'
      else if (linkCount >= 2) color = '#6366f1'
      else if (linkCount >= 1) color = '#f59e0b'
      ctx.beginPath()
      ctx.arc(pos.x + 3, pos.y + 3, 20, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(0,0,0,0.3)'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(pos.x, pos.y, 18, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
      ctx.strokeStyle = accentColor
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 13px Cinzel, serif'
      ctx.textAlign = 'center'
      ctx.fillText(note.title || 'Başlıksız', pos.x, pos.y - 25)
    })
    if (currentHouseData) {
      ctx.font = '80px Arial'
      ctx.textAlign = 'center'
      ctx.globalAlpha = 0.3
      ctx.fillText(currentHouseData.animal, canvas.width / 2, canvas.height / 2)
      ctx.globalAlpha = 1
    }
    if (currentRoleData) {
      ctx.font = '60px Arial'
      ctx.textAlign = 'center'
      ctx.globalAlpha = 0.3
      ctx.fillText(currentRoleData.icon, canvas.width / 2 + 60, canvas.height / 2 + 60)
      ctx.globalAlpha = 1
    }
  }, [showGraph, notes, selectedHouse, selectedRole])

  const createNote = async () => {
    if (!user) { setShowLogin(true); return }
    try {
      const newNote = { title: 'Başlıksız Not', content: '', house: selectedHouse, role: selectedRole, createdAt: Date.now(), updatedAt: Date.now() }
      const docRef = await addDoc(collection(db, 'users', user.uid, 'notes'), newNote)
      setCurrentNoteId(docRef.id)
      setTitle(newNote.title)
      setContent('')
      setToast('✨ Yeni not oluşturuldu!')
    } catch (error) { setToast('❌ Not oluşturulamadı') }
  }

  const saveNote = async () => {
    if (!currentNoteId || !user) return
    try {
      const noteRef = doc(db, 'users', user.uid, 'notes', currentNoteId)
      await updateDoc(noteRef, { title: title || 'Başlıksız Not', content, updatedAt: Date.now() })
      setToast('💾 Not kaydedildi!')
    } catch (error) { setToast('❌ Kaydetme hatası') }
  }

  const deleteNote = async () => {
    if (!currentNoteId || !user) return
    if (!confirm('Bu notu silmek istediğinizden emin misiniz?')) return
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'notes', currentNoteId))
      setCurrentNoteId(null)
      setTitle('')
      setContent('')
      setToast('🗑️ Not silindi!')
    } catch (error) { setToast('❌ Silme hatası') }
  }

  const openNote = (id: string) => {
    const note = notes.find(n => n.id === id)
    if (!note) return
    setCurrentNoteId(id)
    setTitle(note.title)
    setContent(note.content)
  }

  const handleWikiLink = (linkText: string) => {
    const existing = notes.find(n => n.title.toLowerCase() === linkText.toLowerCase())
    if (existing) { openNote(existing.id); return }
    if (!user) { setShowLogin(true); return }
    const newNote = { title: linkText, content: `# ${linkText}\n\n`, house: selectedHouse, role: selectedRole, createdAt: Date.now(), updatedAt: Date.now() }
    addDoc(collection(db, 'users', user.uid, 'notes'), newNote).then((docRef) => {
      setCurrentNoteId(docRef.id)
      setTitle(newNote.title)
      setContent(newNote.content)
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
    html = html.replace(/\n\n/g, '<br><br>')
    return html
  }

  useEffect(() => {
    (window as any).__wikiLink = handleWikiLink
    return () => { delete (window as any).__wikiLink }
  }, [notes, selectedHouse, selectedRole, user])

  const filteredNotes = notes.filter(note => {
    const ms = note.title.toLowerCase().includes(searchTerm.toLowerCase()) || note.content.toLowerCase().includes(searchTerm.toLowerCase())
    const mh = selectedHouse ? note.house === selectedHouse : true
    const mr = selectedRole ? note.role === selectedRole : true
    return ms && mh && mr
  })

  const accentColor = getAccentColor()

  const DoorAnimation = () => {
    if (!doorAnimation) return null
    const d = transitionHouseData || transitionRoleData
    const dc = d?.doorColor || '#1a1a2e'
    const dh = d?.doorHighlight || '#d4af37'
    const pc = d?.particleColor || '#d4af37'
    const ei = d?.effectIcon || '✨'
    const dp = transitionHouseData?.doorPattern || `repeating-linear-gradient(45deg, ${dc} 0px, ${dc} 15px, ${dh} 15px, ${dh} 30px)`
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 5000, pointerEvents: 'none', perspective: '1000px' }}>
        <motion.div initial={{ x: 0, rotateY: 0 }} animate={{ x: '-55%', rotateY: -80 }} transition={{ duration: 1.2, ease: [0.4, 0, 0.2, 1] }} style={{ position: 'absolute', top: 0, left: 0, width: '50%', height: '100%', background: dp, borderRight: `6px solid ${dh}`, boxShadow: 'inset -10px 0 30px rgba(0,0,0,0.5)', transformOrigin: 'left center', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: '30px' }}>
          <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 0.5, repeat: Infinity }} style={{ width: '20px', height: '20px', borderRadius: '50%', background: dh, boxShadow: `0 0 20px ${dh}`, position: 'absolute', right: '40px', top: '50%' }} />
          <div style={{ width: '60%', height: '70%', border: `3px solid ${dh}`, borderRadius: '10px', opacity: 0.5 }} />
        </motion.div>
        <motion.div initial={{ x: 0, rotateY: 0 }} animate={{ x: '55%', rotateY: 80 }} transition={{ duration: 1.2, ease: [0.4, 0, 0.2, 1] }} style={{ position: 'absolute', top: 0, right: 0, width: '50%', height: '100%', background: dp, borderLeft: `6px solid ${dh}`, boxShadow: 'inset 10px 0 30px rgba(0,0,0,0.5)', transformOrigin: 'right center', display: 'flex', alignItems: 'center', justifyContent: 'flex-start', paddingLeft: '30px' }}>
          <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 0.5, repeat: Infinity }} style={{ width: '20px', height: '20px', borderRadius: '50%', background: dh, boxShadow: `0 0 20px ${dh}`, position: 'absolute', left: '40px', top: '50%' }} />
          <div style={{ width: '60%', height: '70%', border: `3px solid ${dh}`, borderRadius: '10px', opacity: 0.5 }} />
        </motion.div>
        <motion.div initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, delay: 0.4 }} style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 5001, textAlign: 'center' }}>
          <motion.div animate={{ scale: [1, 1.5, 1], rotate: [0, 10, -10, 0] }} transition={{ duration: 1, repeat: Infinity }} style={{ fontSize: '100px' }}>{ei}</motion.div>
          <motion.div style={{ fontFamily: 'Cinzel, serif', color: dh, fontSize: '24px', fontWeight: 'bold', textShadow: `0 0 20px ${dh}` }}>{d?.name || ''}</motion.div>
        </motion.div>
        {doorParticles.map((p, i) => (
          <motion.div key={i} initial={{ opacity: 1, scale: 0 }} animate={{ opacity: 0, scale: 2, x: p.x, y: p.y }} transition={{ duration: 1.5, delay: p.delay }} style={{ position: 'absolute', top: '50%', left: '50%', width: '8px', height: '8px', borderRadius: '50%', background: pc, boxShadow: `0 0 10px ${pc}` }} />
        ))}
        <motion.div animate={{ opacity: [0, 0.5, 0] }} transition={{ duration: 1.5, repeat: Infinity }} style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '200px', height: '200px', borderRadius: '50%', background: `radial-gradient(circle, ${dh} 0%, transparent 70%)`, filter: 'blur(20px)' }} />
      </motion.div>
    )
  }

  if (showLogin && !user) {
    return (
      <div style={{ height: '100vh', background: 'linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 50%, #0f0f1a 100%)', display: 'flex', justifyContent: 'center', alignItems: 'center', fontFamily: 'Crimson Text, serif', padding: isMobile ? '20px' : '0' }}>
        <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} style={{ background: 'rgba(26,26,46,0.9)', border: '2px solid #d4af37', borderRadius: '20px', padding: isMobile ? '25px' : '40px', width: isMobile ? '100%' : '400px', maxWidth: '400px', textAlign: 'center' }}>
          <div style={{ fontSize: '60px', marginBottom: '20px' }}>⚡</div>
          <h1 style={{ fontFamily: 'Cinzel, serif', color: '#d4af37', fontSize: '24px', marginBottom: '10px' }}>Hogwarts Not Defteri</h1>
          <p style={{ color: '#c0b090', marginBottom: '20px' }}>Giriş yapın veya kayıt olun</p>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email adresi" style={{ width: '100%', padding: '12px', marginBottom: '10px', background: '#2a2a4a', border: '1px solid #d4af37', borderRadius: '8px', color: '#fff', fontFamily: 'Crimson Text, serif', fontSize: '16px', outline: 'none' }} />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Şifre" style={{ width: '100%', padding: '12px', marginBottom: '15px', background: '#2a2a4a', border: '1px solid #d4af37', borderRadius: '8px', color: '#fff', fontFamily: 'Crimson Text, serif', fontSize: '16px', outline: 'none' }} />
          <button onClick={handleLogin} style={{ width: '100%', padding: '14px', background: 'linear-gradient(135deg, #d4af37, #ffd700)', border: 'none', borderRadius: '8px', cursor: 'pointer', fontFamily: 'Cinzel, serif', fontWeight: 'bold', fontSize: '16px', color: '#0f0f1a', marginBottom: '10px' }}>Giriş Yap</button>
          <button onClick={handleRegister} style={{ width: '100%', padding: '14px', background: '#2a2a4a', border: '1px solid #d4af37', borderRadius: '8px', cursor: 'pointer', fontFamily: 'Cinzel, serif', fontWeight: 'bold', fontSize: '16px', color: '#d4af37' }}>Kayıt Ol</button>
        </motion.div>
      </div>
    )
  }

  if (showWelcome) {
    return (
      <div style={{ height: '100vh', background: 'linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 50%, #0f0f1a 100%)', display: 'flex', justifyContent: 'center', alignItems: 'center', fontFamily: 'Crimson Text, serif', position: 'relative', overflow: 'hidden', padding: isMobile ? '10px' : '0' }}>
        {welcomeParticles.map((p, i) => (
          <motion.div key={i} style={{ position: 'absolute', width: p.width + 'px', height: p.height + 'px', left: p.left + '%', top: p.top + '%', background: '#d4af37', borderRadius: '50%' }} animate={{ y: [0, -40, 0], opacity: [0.2, 0.8, 0.2] }} transition={{ duration: p.duration, repeat: Infinity, delay: p.delay }} />
        ))}
        <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} style={{ background: 'rgba(26,26,46,0.9)', border: '2px solid #d4af37', borderRadius: '20px', padding: isMobile ? '20px' : '40px', maxWidth: '600px', width: '90%', textAlign: 'center', position: 'relative', zIndex: 10 }}>
          <div style={{ fontSize: '50px', marginBottom: '15px' }}>⚡</div>
          <h1 style={{ fontFamily: 'Cinzel, serif', color: '#d4af37', fontSize: isMobile ? '24px' : '32px', marginBottom: '10px' }}>Hogwarts Not Defteri</h1>
          <p style={{ color: '#c0b090', marginBottom: '20px' }}>{setupStep === 'house' ? 'Önce evini seç:' : 'Şimdi rolünü seç:'}</p>
          {setupStep === 'house' ? (
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : '1fr 1fr', gap: '10px' }}>
              {HOUSES.map(house => (
                <motion.button key={house.name} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => handleHouseSelectWithAnimation(house.name)} style={{ padding: isMobile ? '15px' : '25px', borderRadius: '15px', background: house.gradient, cursor: 'pointer', color: '#fff', fontFamily: 'Cinzel, serif', fontSize: isMobile ? '13px' : '16px', fontWeight: 'bold', border: 'none' }}>
                  <div style={{ fontSize: isMobile ? '30px' : '50px', marginBottom: '8px' }}>{house.animal}</div>
                  <div>{house.name}</div>
                  <div style={{ fontSize: '11px', fontWeight: 'normal', color: 'rgba(255,255,255,0.8)' }}>{house.description}</div>
                </motion.button>
              ))}
            </div>
          ) : (
            <div>
              {ROLES.map(role => (
                <motion.button key={role.name} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={() => handleRoleSelectWithAnimation(role.name)} style={{ padding: '15px', borderRadius: '15px', background: role.gradient, cursor: 'pointer', color: '#fff', fontFamily: 'Cinzel, serif', fontSize: '16px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '10px', width: '100%', marginBottom: '10px', border: 'none' }}>
                <span style={{ fontSize: '30px' }}>{role.icon}</span>
                <div style={{ textAlign: 'left' }}>
                  <div>{role.name}</div>
                  <div style={{ fontSize: '12px', fontWeight: 'normal', color: 'rgba(255,255,255,0.8)' }}>{role.description}</div>
                </div>
              </motion.button>
              ))}
              <button onClick={() => setSetupStep('house')} style={{ marginTop: '15px', background: 'transparent', border: '1px solid #d4af37', color: '#d4af37', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontFamily: 'Cinzel, serif' }}>← Geri Dön</button>
            </div>
          )}
        </motion.div>
        <DoorAnimation />
      </div>
    )
  }

  return (
    <div style={{ height: '100vh', background: getBackground(), color: '#fff', display: 'flex', flexDirection: isMobile ? 'column' : 'row', overflow: isMobile ? 'auto' : 'hidden', fontFamily: 'Crimson Text, serif', transition: 'background 1s ease' }}>
      {(currentHouseData || currentRoleData) && (
        <motion.div initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 0.1, scale: 1 }} transition={{ duration: 1.5 }} style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', fontSize: isMobile ? '150px' : '400px', pointerEvents: 'none', zIndex: 0 }}>
          {currentHouseData ? currentHouseData.animal : currentRoleData?.icon}
        </motion.div>
      )}

      <div style={{ width: isMobile ? '100%' : '300px', minWidth: isMobile ? '100%' : '300px', height: isMobile ? 'auto' : '100vh', maxHeight: isMobile ? '40vh' : '100vh', background: 'rgba(26,26,46,0.85)', backdropFilter: 'blur(12px)', borderRight: isMobile ? 'none' : `2px solid ${accentColor}`, borderBottom: isMobile ? `2px solid ${accentColor}` : 'none', display: 'flex', flexDirection: 'column', position: 'relative', zIndex: 10, overflow: 'hidden' }}>
        <div style={{ padding: isMobile ? '10px' : '20px', borderBottom: `1px solid ${accentColor}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ fontFamily: 'Cinzel, serif', color: accentColor, fontSize: isMobile ? '14px' : '18px' }}>
            {currentRoleData ? currentRoleData.icon : '⚡'} {currentRoleData ? currentRoleData.name : currentHouseData ? currentHouseData.name : 'Hogwarts'}
          </h1>
          <div style={{ display: 'flex', gap: '5px' }}>
            <button onClick={() => setShowSettings(true)} style={{ background: 'transparent', border: `1px solid ${accentColor}`, color: accentColor, padding: '5px 8px', borderRadius: '5px', cursor: 'pointer', fontSize: '14px' }}>⚙️</button>
            {user && <button onClick={handleLogout} style={{ background: 'transparent', border: `1px solid ${accentColor}`, color: accentColor, padding: '5px 8px', borderRadius: '5px', cursor: 'pointer', fontSize: '12px' }}>🚪</button>}
            <button onClick={createNote} style={{ background: currentRoleData ? currentRoleData.gradient : currentHouseData ? currentHouseData.gradient : 'linear-gradient(135deg, #d4af37, #ffd700)', border: 'none', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', fontFamily: 'Cinzel, serif', fontWeight: 'bold', color: '#0f0f1a', fontSize: '12px' }}>+ Yeni</button>
          </div>
        </div>
        <div style={{ padding: '10px', borderBottom: `1px solid ${accentColor}` }}>
          <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="🔍 Not ara..." style={{ width: '100%', padding: '8px', borderRadius: '8px', border: `2px solid ${accentColor}`, background: '#2a2a4a', color: '#fff', fontFamily: 'Crimson Text, serif', fontSize: '14px', outline: 'none' }} />
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '10px' }}>
          {filteredNotes.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#c0b090', padding: '20px' }}>Not bulunamadı</p>
          ) : (
            filteredNotes.map(note => (
              <motion.div key={note.id} whileHover={{ scale: 1.03 }} onClick={() => openNote(note.id)} style={{ padding: '12px', marginBottom: '8px', borderRadius: '12px', cursor: 'pointer', background: note.id === currentNoteId ? `${accentColor}22` : 'rgba(42,42,74,0.8)', border: note.id === currentNoteId ? `2px solid ${accentColor}` : '1px solid rgba(212,175,55,0.2)' }}>
                <div style={{ fontWeight: 'bold', color: '#ffd700', fontSize: '13px' }}>{note.house ? HOUSES.find(h => h.name === note.house)?.animal + ' ' : ''}{note.role ? ROLES.find(r => r.name === note.role)?.icon + ' ' : ''}{note.title}</div>
                <div style={{ fontSize: '12px', color: '#c0b090', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{note.content.substring(0, 50)}</div>
              </motion.div>
            ))
          )}
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', zIndex: 10, minHeight: isMobile ? '60vh' : 'auto' }}>
        <div style={{ padding: isMobile ? '10px' : '20px', background: 'rgba(26,26,46,0.85)', backdropFilter: 'blur(12px)', borderBottom: `2px solid ${accentColor}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: isMobile ? '20px' : '30px' }}>{currentRoleData ? currentRoleData.icon : currentHouseData ? currentHouseData.animal : '🪄'}</span>
            <h1 style={{ fontFamily: 'Cinzel, serif', color: accentColor, fontSize: isMobile ? '16px' : '24px' }}>{currentRoleData ? currentRoleData.name : currentHouseData ? currentHouseData.name : 'NoteFlow'}</h1>
          </div>
          <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
            <button onClick={saveNote} style={{ background: currentRoleData ? currentRoleData.gradient : currentHouseData ? currentHouseData.gradient : 'linear-gradient(135deg, #d4af37, #ffd700)', border: 'none', padding: isMobile ? '8px 10px' : '12px 24px', borderRadius: '8px', cursor: 'pointer', fontFamily: 'Cinzel, serif', fontWeight: 'bold', color: '#0f0f1a', fontSize: isMobile ? '11px' : '14px' }}>💾 Kaydet</button>
            <button onClick={deleteNote} style={{ padding: isMobile ? '8px 10px' : '12px 24px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontFamily: 'Cinzel, serif', fontWeight: 'bold', background: 'linear-gradient(135deg, #c0392b, #e74c3c)', color: 'white', fontSize: isMobile ? '11px' : '14px' }}>🗑️ Sil</button>
            <button onClick={() => setShowGraph(!showGraph)} style={{ padding: isMobile ? '8px 10px' : '12px 24px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontFamily: 'Cinzel, serif', fontWeight: 'bold', background: currentRoleData ? currentRoleData.gradient : currentHouseData ? currentHouseData.gradient : 'linear-gradient(135deg, #d4af37, #ffd700)', color: '#0f0f1a', fontSize: isMobile ? '11px' : '14px' }}>📊 Grafik</button>
          </div>
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: isMobile ? 'column' : 'row', overflow: 'hidden' }}>
          <div style={{ flex: isMobile ? 'none' : 1, height: isMobile ? '50%' : 'auto', display: 'flex', flexDirection: 'column' }}>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Başlıksız Not" style={{ padding: isMobile ? '10px' : '20px', background: 'transparent', border: 'none', borderBottom: `1px solid ${accentColor}`, color: '#fff', fontFamily: 'Cinzel, serif', fontSize: isMobile ? '18px' : '24px', fontWeight: 'bold', outline: 'none' }} />
            <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Notunuzu yazın... [[WikiLink]] #etiket" style={{ flex: 1, padding: isMobile ? '10px' : '20px', background: 'transparent', border: 'none', color: '#fff', fontFamily: 'Crimson Text, serif', fontSize: isMobile ? '14px' : '18px', lineHeight: '1.6', resize: 'none', outline: 'none' }} />
          </div>
          <div style={{ flex: isMobile ? 'none' : 1, height: isMobile ? '50%' : 'auto', overflowY: 'auto', padding: isMobile ? '10px' : '20px', background: 'rgba(26,26,46,0.5)', borderLeft: isMobile ? 'none' : `1px solid ${accentColor}`, borderTop: isMobile ? `1px solid ${accentColor}` : 'none' }}>
            <div dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }} style={{ color: '#c0b090', lineHeight: '1.8', fontSize: isMobile ? '14px' : '16px' }} />
          </div>
        </div>

        {showGraph && (
          <div style={{ height: '250px', borderTop: `2px solid ${accentColor}`, position: 'relative' }}>
            <canvas ref={graphCanvasRef} style={{ width: '100%', height: '100%' }} />
          </div>
        )}
      </div>

      <AnimatePresence>
        {showSettings && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center' }} onClick={() => setShowSettings(false)}>
            <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} exit={{ scale: 0.8 }} style={{ background: '#1a1a2e', border: '2px solid #d4af37', borderRadius: '20px', padding: isMobile ? '20px' : '30px', maxWidth: '500px', width: '90%', maxHeight: '80vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
              <h2 style={{ fontFamily: 'Cinzel, serif', color: '#d4af37', fontSize: '20px', textAlign: 'center', marginBottom: '15px' }}>⚙️ Ayarlar</h2>
              <div style={{ marginBottom: '20px' }}>
                <h3 style={{ fontFamily: 'Cinzel, serif', color: '#d4af37', fontSize: '14px', marginBottom: '8px' }}>🏰 Ev Seçimi</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {HOUSES.map(house => (
                    <button key={house.name} onClick={() => { setTransitionHouse(house.name); setTransitionRole(null); setDoorAnimation(true); setTimeout(() => { setSelectedHouse(house.name); setDoorAnimation(false); setTimeout(() => setTransitionHouse(null), 1500) }, 1200) }} style={{ padding: '8px 12px', borderRadius: '20px', border: selectedHouse === house.name ? `2px solid ${house.color}` : '2px solid transparent', background: selectedHouse === house.name ? house.gradient : '#2a2a4a', color: '#fff', cursor: 'pointer', fontSize: '12px', fontFamily: 'Cinzel, serif', fontWeight: selectedHouse === house.name ? 'bold' : 'normal' }}>{house.animal} {house.name}</button>
                  ))}
                </div>
              </div>
              <div style={{ marginBottom: '20px' }}>
                <h3 style={{ fontFamily: 'Cinzel, serif', color: '#d4af37', fontSize: '14px', marginBottom: '8px' }}>🎭 Rol Seçimi</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {ROLES.map(role => (
                    <button key={role.name} onClick={() => { setTransitionRole(role.name); setTransitionHouse(null); setDoorAnimation(true); setTimeout(() => { setSelectedRole(role.name); setDoorAnimation(false); setTimeout(() => setTransitionRole(null), 1500) }, 1200) }} style={{ padding: '8px 12px', borderRadius: '20px', border: selectedRole === role.name ? `2px solid ${role.color}` : '2px solid transparent', background: selectedRole === role.name ? role.gradient : '#2a2a4a', color: '#fff', cursor: 'pointer', fontSize: '12px', fontFamily: 'Cinzel, serif', fontWeight: selectedRole === role.name ? 'bold' : 'normal' }}>{role.icon} {role.name}</button>
                  ))}
                </div>
              </div>
              <button onClick={() => setShowSettings(false)} style={{ width: '100%', padding: '12px', background: 'linear-gradient(135deg, #d4af37, #ffd700)', border: 'none', borderRadius: '10px', cursor: 'pointer', fontFamily: 'Cinzel, serif', fontWeight: 'bold', fontSize: '14px', color: '#0f0f1a' }}>Kapat</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <DoorAnimation />

      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: -50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -50 }} style={{ position: 'fixed', top: '15px', right: '15px', background: currentRoleData ? currentRoleData.gradient : currentHouseData ? currentHouseData.gradient : 'linear-gradient(135deg, #d4af37, #ffd700)', color: '#0f0f1a', padding: '12px 20px', borderRadius: '12px', fontFamily: 'Cinzel, serif', fontWeight: 'bold', zIndex: 2000, boxShadow: '0 0 20px rgba(0,0,0,0.5)', fontSize: isMobile ? '12px' : '14px' }}>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}