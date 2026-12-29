import { motion } from "framer-motion";

interface AnimatedCardProps {
  cardName: string;
  from?: { x: number; y: number }; // where the card flies in from, relative to its place
}

export default function AnimatedCard({ cardName, from }: AnimatedCardProps) {
  const imageName = cardName === "BACK"? "back": cardName;

  // Base card styles
  const cardStyle = {
    height: '140px',
    width: '100px',
    overflow: 'hidden',
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8, ...from }}
      animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ duration: 0.2 }}
      className="bg-white rounded-md shadow-md"
      style={{ ...cardStyle, position: 'relative' }}
    >
      <img
        src={`${process.env.PUBLIC_URL}/cards/${imageName}.svg`}
        alt={imageName}
        onError={(e) => {
            console.warn(`Missing image for card: ${cardName}`);
            (e.target as HTMLImageElement).src = `${process.env.PUBLIC_URL}/cards/back.svg`; // fallback
          }}
        draggable={false}
        className="h-full w-full object-cover"
      />
    </motion.div>
  );
}