import { PauseIcon, PlayIcon } from 'lucide-react';
import { cn } from '@/shared/lib/utils';

const iconWrapperClass =
  'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white/90 transition-[scale,rotate,opacity] duration-300 ease-out group-hover:text-black';

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  isPlaying: boolean;
};

const MusicPlayToggleButton = ({ isPlaying, className, ...props }: Props) => {
  return (
    <button
      aria-label={isPlaying ? 'Pause' : 'Play'}
      className={cn(
        'group relative z-50 h-9 w-9 cursor-pointer rounded-full text-white hover:bg-white/50 disabled:pointer-events-none disabled:opacity-50',
        className
      )}
      {...props}
    >
      <span
        aria-hidden={!isPlaying}
        className={cn(iconWrapperClass, isPlaying ? 'scale-100 rotate-0 opacity-100' : 'scale-0 -rotate-180 opacity-0')}
      >
        <PauseIcon className="h-5 w-5" />
      </span>
      <span
        aria-hidden={isPlaying}
        className={cn(iconWrapperClass, isPlaying ? 'scale-0 rotate-180 opacity-0' : 'scale-100 rotate-0 opacity-100')}
      >
        <PlayIcon className="h-5 w-5" />
      </span>
    </button>
  );
};

export default MusicPlayToggleButton;
