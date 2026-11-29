import { AnimatePresence, motion } from 'framer-motion';
import { PauseIcon, PlayIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useMusicStore } from '@/store/music';

const MusicPlayToggleButton = ({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => {
  const isMusicPlay = useMusicStore((state) => state.isAudioPlaying);

  return (
    <button
      className={cn('group z-50 h-9 w-9 cursor-pointer rounded-full text-white hover:bg-white/50', className)}
      {...props}
    >
      <AnimatePresence initial={false}>
        <motion.span
          key={isMusicPlay ? 'pause' : 'play'}
          initial={{ scale: 0, rotate: -180, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          exit={{ scale: 0, rotate: 180, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 170, damping: 26 }}
          className="absolute inset-0 flex items-center justify-center text-white/90 group-hover:text-black"
        >
          {isMusicPlay ? <PauseIcon className="h-5 w-5" /> : <PlayIcon className="h-5 w-5" />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
};

export default MusicPlayToggleButton;
