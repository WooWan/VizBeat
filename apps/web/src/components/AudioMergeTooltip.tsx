import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { InfoIcon } from 'lucide-react';

function AudioMergeTooltip() {
  return (
    <TooltipProvider delay={300}>
      <Tooltip>
        <TooltipTrigger onClick={(e) => e.stopPropagation()}>
          <InfoIcon className="h-3.5 w-3.5 text-zinc-500" />
        </TooltipTrigger>
        <TooltipContent>
          <p>Except for muted tracks, merge tracks into one</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export default AudioMergeTooltip;
