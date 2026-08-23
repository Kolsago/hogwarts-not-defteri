'use client'

import { useEffect, useRef } from 'react'

interface SplineSceneProps {
  scene?: string
  className?: string
}

export function SplineScene({ className }: SplineSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationId: number
    let particles: Array<{
      x: number
      y: number
      radius: number
      speedX: number
      speedY: number
      color: string
      alpha: number
    }> = []

    const createParticles = () => {
      particles = []
      const count = 100
      
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          radius: Math.random() * 3 + 1,
          speedX: (Math.random() - 0.5) * 0.5,
          speedY: (Math.random() - 0.5) * 0.5,
          color: Math.random() > 0.5 ? '#D3A625' : '#FFD700',
          alpha: Math.random() * 0.5 + 0.3,
        })
      }
    }

    const drawMagicWand = (time: number) => {
      const centerX = canvas.width / 2
      const centerY = canvas.height / 2
      
      ctx.save()
      ctx.translate(centerX, centerY)
      ctx.rotate(Math.sin(time * 0.001) * 0.3)
      
      // Değnek gövdesi
      ctx.beginPath()
      ctx.moveTo(-150, 0)
      ctx.lineTo(150, 0)
      ctx.strokeStyle = '#8B4513'
      ctx.lineWidth = 8
      ctx.stroke()
      
      // Değnek ucu
      ctx.beginPath()
      ctx.moveTo(150, 0)
      ctx.lineTo(170, -10)
      ctx.strokeStyle = '#D3A625'
      ctx.lineWidth = 4
      ctx.stroke()
      
      ctx.restore()
    }

    const drawMagicGlow = (time: number) => {
      const centerX = canvas.width / 2
      const centerY = canvas.height / 2
      
      const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 200)
      gradient.addColorStop(0, 'rgba(211, 166, 37, 0.3)')
      gradient.addColorStop(0.5, 'rgba(211, 166, 37, 0.1)')
      gradient.addColorStop(1, 'transparent')
      
      ctx.fillStyle = gradient
      ctx.beginPath()
      ctx.arc(centerX, centerY, 200, 0, Math.PI * 2)
      ctx.fill()
    }

    const animate = (time: number) => {
      if (!ctx || !canvas) return
      
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      
      // Arkaplan
      const bgGradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
      bgGradient.addColorStop(0, '#0a0a1a')
      bgGradient.addColorStop(0.5, '#1a1a3a')
      bgGradient.addColorStop(1, '#0a0a1a')
      ctx.fillStyle = bgGradient
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      
      // Parçacıkları çiz
      particles.forEach((particle) => {
        particle.x += particle.speedX
        particle.y += particle.speedY
        
        if (particle.x < 0 || particle.x > canvas.width) particle.speedX *= -1
        if (particle.y < 0 || particle.y > canvas.height) particle.speedY *= -1
        
        ctx.beginPath()
        ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2)
        ctx.fillStyle = particle.color
        ctx.globalAlpha = particle.alpha
        ctx.fill()
        ctx.globalAlpha = 1
      })
      
      drawMagicGlow(time)
      drawMagicWand(time)
      
      animationId = requestAnimationFrame(animate)
    }

    const resizeCanvas = () => {
      canvas.width = canvas.clientWidth
      canvas.height = canvas.clientHeight
      createParticles()
    }

    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)
    animate(0)

    return () => {
      window.removeEventListener('resize', resizeCanvas)
      cancelAnimationFrame(animationId)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ width: '100%', height: '100%' }}
    />
  )
}