import React from 'react';
import { motion } from 'motion/react';
import { VfxEffectType } from '../types/game';

interface VfxBurstOverlayProps {
  vfx: VfxEffectType;
  seqKey: number;
}

const RADIAL_ANGLES_6 = [0, 60, 120, 180, 240, 300];
const RADIAL_ANGLES_8 = [0, 45, 90, 135, 180, 225, 270, 315];

export const VfxBurstOverlay: React.FC<VfxBurstOverlayProps> = ({ vfx, seqKey }) => {
  return (
    <div
      key={`vfx_${vfx}_${seqKey}`}
      className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center overflow-visible"
    >
      {/* 1. Standard Chips Pulse: expanding electric blue ring + upward sparks */}
      {vfx === 'chips_pulse' && (
        <>
          <motion.div
            initial={{ scale: 0.65, opacity: 0.95 }}
            animate={{ scale: 1.65, opacity: 0 }}
            transition={{ duration: 0.34, ease: 'easeOut' }}
            className="absolute inset-0 rounded-xl border-2 border-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.85)]"
          />
          {RADIAL_ANGLES_6.map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <motion.div
                key={deg}
                initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                animate={{
                  x: Math.cos(rad) * 46,
                  y: Math.sin(rad) * 46 - 12,
                  scale: 0.2,
                  opacity: 0,
                }}
                transition={{ duration: 0.32, ease: 'easeOut' }}
                className="absolute w-2 h-2 rounded-full bg-sky-300 shadow-[0_0_8px_#38bdf8]"
              />
            );
          })}
        </>
      )}

      {/* 2. Bonus Enhancement: double cyan-gold prism wave */}
      {vfx === 'bonus_prism' && (
        <>
          <motion.div
            initial={{ scale: 0.55, rotate: 0, opacity: 1 }}
            animate={{ scale: 1.75, rotate: 24, opacity: 0 }}
            transition={{ duration: 0.38, ease: 'easeOut' }}
            className="absolute inset-0 rounded-xl border-2 border-cyan-300 shadow-[0_0_26px_rgba(34,211,238,0.9)]"
          />
          <motion.div
            initial={{ scale: 0.7, rotate: 45, opacity: 0.95 }}
            animate={{ scale: 1.5, rotate: 90, opacity: 0 }}
            transition={{ duration: 0.36, ease: 'easeOut' }}
            className="absolute w-16 h-16 border-2 border-amber-300"
          />
        </>
      )}

      {/* 3. Mult Flame: blazing crimson ring + rising fire embers */}
      {vfx === 'mult_flame' && (
        <>
          <motion.div
            initial={{ scale: 0.7, opacity: 1 }}
            animate={{ scale: 1.75, opacity: 0 }}
            transition={{ duration: 0.36, ease: 'easeOut' }}
            className="absolute inset-0 rounded-xl border-3 border-rose-500 shadow-[0_0_28px_rgba(244,63,94,0.95)]"
          />
          {RADIAL_ANGLES_8.map((deg, idx) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <motion.div
                key={deg}
                initial={{ x: 0, y: 8, scale: 1.2, opacity: 1 }}
                animate={{
                  x: Math.cos(rad) * 52,
                  y: Math.sin(rad) * 42 - 28,
                  scale: 0.15,
                  opacity: 0,
                }}
                transition={{ duration: 0.36, ease: 'easeOut' }}
                className={`absolute w-2.5 h-2.5 rounded-full ${
                  idx % 2 === 0 ? 'bg-rose-400' : 'bg-amber-400'
                }`}
              />
            );
          })}
        </>
      )}

      {/* 4. Glass Crystal: laser diagonal flash + diamond star flare */}
      {vfx === 'glass_crystal' && (
        <>
          <motion.div
            initial={{ scale: 0.5, opacity: 1 }}
            animate={{ scale: 1.9, opacity: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className="absolute inset-0 rounded-xl border-2 border-cyan-100 shadow-[0_0_32px_rgba(224,242,254,0.95)]"
          />
          <motion.div
            initial={{ scaleX: 0.2, scaleY: 1, opacity: 1 }}
            animate={{ scaleX: 2.2, scaleY: 0.3, opacity: 0 }}
            transition={{ duration: 0.34 }}
            className="absolute w-28 h-1 bg-gradient-to-r from-transparent via-white to-transparent"
          />
          <motion.div
            initial={{ scaleY: 0.2, scaleX: 1, opacity: 1 }}
            animate={{ scaleY: 2.2, scaleX: 0.3, opacity: 0 }}
            transition={{ duration: 0.34 }}
            className="absolute w-1 h-28 bg-gradient-to-b from-transparent via-cyan-200 to-transparent"
          />
        </>
      )}

      {/* 5. Steel Clang: silver-crimson shockwave ring */}
      {vfx === 'steel_clang' && (
        <>
          <motion.div
            initial={{ scale: 0.7, opacity: 1 }}
            animate={{ scale: 1.85, opacity: 0 }}
            transition={{ duration: 0.38, ease: 'easeOut' }}
            className="absolute inset-0 rounded-xl border-4 border-slate-200 shadow-[0_0_26px_rgba(244,63,94,0.85)]"
          />
          {RADIAL_ANGLES_6.map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <motion.div
                key={deg}
                initial={{ x: 0, y: 0, opacity: 1 }}
                animate={{ x: Math.cos(rad) * 58, y: Math.sin(rad) * 58, opacity: 0 }}
                transition={{ duration: 0.34 }}
                className="absolute w-3 h-1 rounded-full bg-rose-400"
                style={{ rotate: `${deg}deg` }}
              />
            );
          })}
        </>
      )}

      {/* 6. Lucky Jackpot: emerald-gold starburst confetti */}
      {vfx === 'lucky_jackpot' && (
        <>
          <motion.div
            initial={{ scale: 0.4, rotate: 0, opacity: 1 }}
            animate={{ scale: 2.1, rotate: 135, opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="absolute w-24 h-24 rounded-full border-4 border-dashed border-amber-300 shadow-[0_0_32px_rgba(52,211,153,0.95)]"
          />
          {RADIAL_ANGLES_8.map((deg, idx) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <motion.div
                key={deg}
                initial={{ x: 0, y: 0, scale: 1.3, rotate: 0, opacity: 1 }}
                animate={{
                  x: Math.cos(rad) * 66,
                  y: Math.sin(rad) * 66,
                  scale: 0.2,
                  rotate: 180,
                  opacity: 0,
                }}
                transition={{ duration: 0.44, ease: 'easeOut' }}
                className={`absolute w-3 h-3 rotate-45 ${
                  idx % 2 === 0 ? 'bg-emerald-400' : 'bg-amber-300'
                }`}
              />
            );
          })}
        </>
      )}

      {/* 7. Stone Slam: heavy seismic shock ring */}
      {vfx === 'stone_slam' && (
        <motion.div
          initial={{ scale: 0.85, opacity: 1 }}
          animate={{ scale: 1.75, opacity: 0 }}
          transition={{ duration: 0.32, ease: 'easeOut' }}
          className="absolute inset-0 rounded-xl border-4 border-stone-300 shadow-[0_0_24px_rgba(214,211,209,0.7)]"
        />
      )}

      {/* 8. Edition Flares: Foil / Holo / Poly */}
      {(vfx === 'foil_flash' || vfx === 'holo_rainbow' || vfx === 'poly_prism') && (
        <>
          <motion.div
            initial={{ scale: 0.65, opacity: 1 }}
            animate={{ scale: 1.9, opacity: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className={`absolute inset-0 rounded-xl border-3 ${
              vfx === 'foil_flash'
                ? 'border-sky-200 shadow-[0_0_30px_rgba(186,230,253,0.95)]'
                : vfx === 'holo_rainbow'
                  ? 'border-fuchsia-400 shadow-[0_0_30px_rgba(232,121,249,0.95)]'
                  : 'border-amber-300 shadow-[0_0_36px_rgba(251,191,36,0.95)]'
            }`}
          />
          <motion.div
            initial={{ x: -50, opacity: 0.9 }}
            animate={{ x: 60, opacity: 0 }}
            transition={{ duration: 0.34 }}
            className="absolute inset-y-0 w-10 bg-white/55 skew-x-[-20deg] blur-[2px]"
          />
        </>
      )}

      {/* 9. Gold Shower: upward spinning golden coins */}
      {vfx === 'gold_shower' && (
        <>
          <motion.div
            initial={{ scale: 0.7, opacity: 1 }}
            animate={{ scale: 1.65, opacity: 0 }}
            transition={{ duration: 0.36 }}
            className="absolute inset-0 rounded-xl border-2 border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.9)]"
          />
          {[-28, -12, 0, 14, 28].map((offsetX, i) => (
            <motion.div
              key={i}
              initial={{ x: offsetX, y: 10, scale: 1, opacity: 1 }}
              animate={{ x: offsetX * 1.4, y: -62 - (i % 2) * 14, scale: 0.5, opacity: 0 }}
              transition={{ duration: 0.42, ease: 'easeOut' }}
              className="absolute w-3.5 h-3.5 rounded-full bg-amber-300 border border-amber-100 shadow"
            />
          ))}
        </>
      )}

      {/* 10. Retrigger Echo: ghost double outline */}
      {vfx === 'retrigger_echo' && (
        <>
          <motion.div
            initial={{ x: -12, opacity: 0.85, scale: 1.02 }}
            animate={{ x: 14, opacity: 0, scale: 1.15 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 rounded-xl border-2 border-cyan-300 bg-cyan-400/15"
          />
          <motion.div
            initial={{ x: 12, opacity: 0.85, scale: 1.02 }}
            animate={{ x: -14, opacity: 0, scale: 1.15 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 rounded-xl border-2 border-white/80"
          />
        </>
      )}

      {/* 11. ×Mult Slam: supreme double shockwave + star burst */}
      {vfx === 'xmult_slam' && (
        <>
          <motion.div
            initial={{ scale: 0.55, opacity: 1 }}
            animate={{ scale: 2.15, opacity: 0 }}
            transition={{ duration: 0.42, ease: 'easeOut' }}
            className="absolute inset-0 rounded-xl border-4 border-rose-500 shadow-[0_0_40px_rgba(244,63,94,1)]"
          />
          <motion.div
            initial={{ scale: 0.7, rotate: 0, opacity: 1 }}
            animate={{ scale: 1.8, rotate: 45, opacity: 0 }}
            transition={{ duration: 0.38, ease: 'easeOut' }}
            className="absolute w-24 h-24 border-2 border-amber-300"
          />
          {RADIAL_ANGLES_8.map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <motion.div
                key={deg}
                initial={{ x: 0, y: 0, opacity: 1 }}
                animate={{ x: Math.cos(rad) * 70, y: Math.sin(rad) * 70, opacity: 0 }}
                transition={{ duration: 0.38, ease: 'easeOut' }}
                className="absolute w-4 h-1 rounded-full bg-amber-300 shadow-[0_0_8px_#fbbf24]"
                style={{ rotate: `${deg}deg` }}
              />
            );
          })}
        </>
      )}

      {/* 12. Growth Level Up: rising emerald-gold pillar */}
      {vfx === 'growth_level' && (
        <>
          <motion.div
            initial={{ scaleY: 0.3, opacity: 0.95 }}
            animate={{ scaleY: 1.5, opacity: 0 }}
            transition={{ duration: 0.38 }}
            className="absolute inset-x-2 inset-y-0 rounded-xl bg-gradient-to-t from-emerald-400/50 via-amber-300/40 to-transparent"
          />
          <motion.div
            initial={{ scale: 0.75, opacity: 1 }}
            animate={{ scale: 1.55, opacity: 0 }}
            transition={{ duration: 0.34 }}
            className="absolute inset-0 rounded-xl border-2 border-emerald-400"
          />
        </>
      )}

      {/* 13. Debuff Glitch */}
      {vfx === 'debuff_glitch' && (
        <motion.div
          initial={{ opacity: 0.9, scale: 1 }}
          animate={{ opacity: 0, scale: 1.25 }}
          transition={{ duration: 0.28 }}
          className="absolute inset-0 rounded-xl border-2 border-red-600 bg-red-600/25"
        />
      )}
    </div>
  );
};
