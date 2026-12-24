import { useEffect, useRef } from 'react';
import './AudioPlayer.css';

const AudioPlayer = ({ musicPath, shouldPlay, volume = 0.3 }) => {
  const audioRef = useRef(null);

  useEffect(() => {
    const audioElement = audioRef.current;
    if (!audioElement || !musicPath) {
      return;
    }

    audioElement.volume = volume;

    // In pausa anche quando la scheda/app passa in background (cambio tab su
    // desktop, uscita dalla scheda Safari o dalla web app su mobile), non solo
    // in base a shouldPlay: riprende da sola al ritorno in primo piano, se
    // shouldPlay è ancora vero.
    const sync = () => {
      if (shouldPlay && !document.hidden) {
        audioElement.play().catch((error) => {
          console.log('Autoplay prevented for audio:', error);
        });
      } else {
        audioElement.pause();
      }
    };

    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, [musicPath, shouldPlay, volume]);

  if (!musicPath) return null;

  return (
    <div className="audio-player">
      <audio
        ref={audioRef}
        preload="auto"
        loop
      >
        <source src={musicPath} type="audio/mpeg" />
        <source src={musicPath} type="audio/wav" />
        Il tuo browser non supporta l'elemento audio.
      </audio>
    </div>
  );
};

export default AudioPlayer;
