import { motion } from 'motion/react';
import type { ExploreCardId } from '@/pages/home/constants';
import { exploreWorlds } from '@/pages/home/constants';
import { staggerContainer } from '@/pages/home/utils/motion';
import { TitleText, TypingText } from '@/pages/home/components/CustomTexts';
import ExploreCard from '@/pages/home/components/sections/ExploreCard';
import { useState } from 'react';

const Explore = () => {
  const [selected, setSelected] = useState<ExploreCardId>('instrument-2');

  const selectCard = (card: ExploreCardId) => {
    setSelected(card);
  };

  return (
    <section className={`paddings`} id="explore">
      <motion.div
        variants={staggerContainer(0, 1)}
        initial="hidden"
        whileInView="show"
        viewport={{ once: false, amount: 0.25 }}
        className={`mx-auto flex inner-width flex-col`}
      >
        <TypingText title="| The Visualizer" textStyles="text-center" />
        <TitleText
          title={
            <>
              Choose the music you want <br className="hidden md:block" /> to visualize
            </>
          }
          textStyles="text-center"
        />
        <div className="mt-[50px] flex min-h-[70vh] flex-col gap-5 lg:flex-row">
          {exploreWorlds.map((world, index) => (
            <ExploreCard key={world.id} {...world} index={index} active={selected} selectCard={selectCard} />
          ))}
        </div>
      </motion.div>
    </section>
  );
};

export default Explore;
