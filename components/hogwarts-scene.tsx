'use client'

import { Card } from "@/components/ui/card"
import { motion } from 'framer-motion'
import { Wand2, BookOpen, Scroll, Star, Castle, Sparkles } from 'lucide-react'

export function HogwartsScene() {
  return (
    <Card className="w-full h-[400px] bg-[#2a2a4a]/80 relative overflow-hidden border-2 border-amber-500/30">
      <div className="flex h-full">
        {/* Sol içerik */}
        <div className="flex-1 p-8 relative z-10 flex flex-col justify-center">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="flex items-center gap-3 mb-4">
              <Wand2 className="w-8 h-8 text-amber-300" />
              <h1 className="text-3xl md:text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-b from-amber-200 to-amber-500 font-cinzel">
                Büyülü Not Defteri
              </h1>
            </div>
            
            <p className="mt-4 text-amber-100/90 max-w-lg text-lg leading-relaxed">
              Hogwarts&apos;ın büyülü dünyasında notlarınızı tutun.
            </p>
            
            <div className="mt-6 space-y-3">
              <div className="flex items-center gap-2 text-amber-100/90">
                <BookOpen className="w-5 h-5 text-amber-300" />
                <span>Obsidian tarzı bağlantılı notlar</span>
              </div>
              <div className="flex items-center gap-2 text-amber-100/90">
                <Scroll className="w-5 h-5 text-amber-300" />
                <span>Grafik görünümü ile büyülü bağlantılar</span>
              </div>
              <div className="flex items-center gap-2 text-amber-100/90">
                <Star className="w-5 h-5 text-amber-300" />
                <span>Hogwarts evleri ile organizasyon</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Sağ taraf - Hogwarts Kalesi görseli */}
        <div className="flex-1 relative flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.3 }}
            className="text-center"
          >
            <motion.div
              animate={{ y: [0, -20, 0] }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              <Castle className="w-32 h-32 text-amber-300 mx-auto" strokeWidth={1.5} />
            </motion.div>
            
            <h2 className="text-2xl font-cinzel text-amber-200 mt-4">Hogwarts</h2>
            <p className="text-amber-100/70 text-sm">Bilgi ve Büyü Okulu</p>
            
            <div className="flex justify-center gap-4 mt-6">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
              >
                <Sparkles className="w-8 h-8 text-amber-400" />
              </motion.div>
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
              >
                <Star className="w-8 h-8 text-amber-300" />
              </motion.div>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
              >
                <Wand2 className="w-8 h-8 text-amber-200" />
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>
    </Card>
  )
}