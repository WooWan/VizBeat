import { motion } from 'motion/react';
import { fadeIn, planetVariants, staggerContainer } from '@/pages/home/utils/motion';
import { TitleText, TypingText } from '@/pages/home/components/CustomTexts';
import NewFeatures from '@/pages/home/components/NewFeatures';
import { newFeatures } from '@/pages/home/constants';

const WhatsNew = () => (
  <section className={`relative z-10 paddings`}>
    <motion.div
      variants={staggerContainer(1, 1)}
      initial="hidden"
      whileInView="show"
      viewport={{ once: false, amount: 0.25 }}
      className={`mx-auto flex inner-width flex-col gap-8 lg:flex-row`}
    >
      <motion.div variants={fadeIn('right', 'tween', 0.2, 1)} className="flex flex-[0.95] flex-col justify-center">
        <TypingText title="| Whats new?" />
        <TitleText title={<>{"What's new about VizBeats?"}</>} />
        <div className="mt-[48px] flex flex-wrap justify-between gap-[24px]">
          {newFeatures.map((feature) => (
            <NewFeatures key={feature.title} {...feature} />
          ))}
        </div>
      </motion.div>
      <motion.div variants={planetVariants('right')} className={`flex-center flex-1`}>
        <img src={'/images/musical_note.webp'} alt={'musical_note'} width={500} height={500} loading="lazy" />
      </motion.div>
    </motion.div>
  </section>
);

export default WhatsNew;
